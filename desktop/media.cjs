const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { executable, run } = require('./process.cjs');
const { LOOKS, srt, validateProject } = require('./core.cjs');

async function probe(file) {
  const { stdout } = await run(executable('ffprobe'), ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file]);
  const info = JSON.parse(stdout);
  const video = info.streams.find(s => s.codec_type === 'video');
  const audio = info.streams.find(s => s.codec_type === 'audio');
  const image = /\.(png|jpe?g|webp|bmp)$/i.test(file);
  if (!video && !audio) throw new Error('This file has no supported video or audio stream.');
  return { type: image ? 'image' : video ? 'video' : 'audio', duration: image ? 5 : Number(info.format.duration || video?.duration || audio?.duration), width: video?.width || 0, height: video?.height || 0, hasAudio: Boolean(audio), codec: video?.codec_name || audio?.codec_name };
}
async function importAsset(file, mediaDir) {
  if (!/\.(mp4|mov|mkv|webm|m4v|png|jpe?g|webp|bmp|wav|mp3|m4a|aac|flac|ogg)$/i.test(file)) throw new Error('Choose a supported video, image or audio file.');
  const info = await probe(file);
  if (!Number.isFinite(info.duration) || info.duration <= 0) throw new Error('Media duration could not be read.');
  const id = randomUUID();
  const dest = path.join(mediaDir, `${id}${path.extname(file).toLowerCase()}`);
  await fs.copyFile(file, dest, require('node:fs').constants.COPYFILE_EXCL);
  return { id, name: path.basename(file), file: path.basename(dest), ...info };
}
function dimensions(ratio, resolution = 1080) {
  if (ratio === '9:16') return [Math.round(resolution * 9 / 16 / 2) * 2, resolution];
  if (ratio === '1:1') return [resolution, resolution];
  return [Math.round(resolution * 16 / 9 / 2) * 2, resolution];
}
function overlapFor(project) { return project.transition === 'cut' || project.clips.length < 2 ? 0 : Math.min(0.4, ...project.clips.map(c => c.duration / 3)); }
function durationOf(project) { return project.clips.reduce((n, c) => n + c.duration, 0) - overlapFor(project) * Math.max(0, project.clips.length - 1); }
async function exportProject({ project: raw, assets, mediaDir, outputDir, scratchDir, resolution = 1080, burnCaptions = true, signal, progress = () => {} }) {
  const project = validateProject(raw, assets);
  if (!project.clips.length) throw new Error('Add at least one visual clip to the timeline.');
  if (![720, 1080, 2160].includes(resolution)) throw new Error('Choose 720p, 1080p or 2160p.');
  const ffmpeg = executable('ffmpeg');
  const [w, h] = dimensions(project.ratio, resolution);
  const temp = await fs.mkdtemp(path.join(scratchDir, 'render-'));
  const output = path.join(outputDir, `${project.name.replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 70) || 'Film'}-${Date.now()}-${randomUUID().slice(0, 6)}.mp4`);
  try {
    const parts = [];
    for (const [i, clip] of project.clips.entries()) {
      signal?.throwIfAborted();
      const a = assets.find(a => a.id === clip.assetId);
      const src = path.join(mediaDir, a.file);
      const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n'];
      if (a.type === 'image') args.push('-loop', '1', '-framerate', '30', '-i', src);
      else args.push('-ss', String(clip.start), '-i', src);
      if (!a.hasAudio || a.type === 'image') args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
      let vf = `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h},setsar=1,fps=30,format=yuv420p,${LOOKS[project.look]}`;
      if (a.type === 'image' && clip.motion) vf += `,zoompan=z='min(zoom+0.0005,1.1)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=${w}x${h}:fps=30`;
      const dest = path.join(temp, `part-${i}.mp4`);
      args.push('-t', String(clip.duration), '-map', '0:v:0', '-map', a.hasAudio && a.type !== 'image' ? '0:a:0' : '1:a:0', '-vf', vf, '-af', 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad', '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-pix_fmt', 'yuv420p', dest);
      progress({ message: `Rendering shot ${i + 1} of ${project.clips.length}`, percent: i / project.clips.length * 70 });
      await run(ffmpeg, args, { signal, timeout: 3600000, cwd: temp });
      parts.push(dest);
    }
    const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', '-filter_complex_threads', '1'];
    parts.forEach(p => args.push('-i', p));
    let filters = [], video = '0:v', audio = '0:a';
    const overlap = overlapFor(project);
    if (parts.length > 1 && overlap > 0) {
      let offset = project.clips[0].duration;
      for (let i = 1; i < parts.length; i++) {
        filters.push(`[${video}][${i}:v]xfade=transition=${project.transition}:duration=${overlap}:offset=${Math.max(0, offset - overlap)}[v${i}]`);
        filters.push(`[${audio}][${i}:a]acrossfade=d=${overlap}:c1=tri:c2=tri[a${i}]`);
        video = `v${i}`; audio = `a${i}`; offset += project.clips[i].duration - overlap;
      }
    } else if (parts.length > 1) {
      filters.push(`${parts.map((_, i) => `[${i}:v][${i}:a]`).join('')}concat=n=${parts.length}:v=1:a=1[joinv][joina]`);
      video = 'joinv'; audio = 'joina';
    }
    const soundtrack = assets.find(a => a.id === project.musicId);
    if (soundtrack) {
      args.push('-stream_loop', '-1', '-i', path.join(mediaDir, soundtrack.file));
      filters.push(`[${parts.length}:a]volume=${project.musicVolume},aresample=48000[music]`, `[${audio}][music]amix=inputs=2:duration=first:normalize=0[mixed]`);
      audio = 'mixed';
    }
    if (project.normalize) { filters.push(`[${audio}]loudnorm=I=-16:TP=-1.5:LRA=11[normalized]`); audio = 'normalized'; }
    if (project.captions.length) {
      await fs.writeFile(path.join(temp, 'captions.srt'), srt(project.captions), { flag: 'wx' });
      if (burnCaptions) { filters.push(`[${video}]subtitles=filename=captions.srt:force_style='FontName=Arial,FontSize=22,Outline=2,MarginV=30'[captioned]`); video = 'captioned'; }
      else args.push('-i', path.join(temp, 'captions.srt'));
    }
    if (filters.length) args.push('-filter_complex', filters.join(';'));
    args.push('-map', /^\d+:/.test(video) ? video : `[${video}]`, '-map', /^\d+:/.test(audio) ? audio : `[${audio}]`);
    if (project.captions.length && !burnCaptions) args.push('-map', `${parts.length + (soundtrack ? 1 : 0)}:s:0`, '-c:s', 'mov_text');
    const staged = path.join(temp, 'finished.mp4');
    args.push('-t', String(durationOf(project)), '-c:v', 'libx264', '-preset', 'fast', '-crf', '18', '-c:a', 'aac', '-b:a', '192k', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', staged);
    progress({ message: 'Finishing transitions, captions and audio', percent: 78 });
    await run(ffmpeg, args, { signal, timeout: 3600000, cwd: temp });
    const info = await probe(staged);
    if (info.duration < 0.1 || info.width !== w || info.height !== h) throw new Error('Export verification failed.');
    await fs.copyFile(staged, output, require('node:fs').constants.COPYFILE_EXCL);
    if (project.captions.length) await fs.writeFile(output.replace(/\.mp4$/, '.srt'), srt(project.captions), { flag: 'wx' });
    progress({ message: 'Export complete', percent: 100 });
    return { path: output, ...info, note: 'Single-pass -16 LUFS target; measure loudness for broadcast delivery. Review transitions, crops and captions before publishing.' };
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}
async function qualityCheck(file, signal) {
  const info = await probe(file);
  const warnings = [];
  if (info.width < 1280 && info.type === 'video') warnings.push('Source is below 1280 pixels wide; upscaling cannot recover missing detail.');
  if (info.type === 'video') {
    const { stderr } = await run(executable('ffmpeg'), ['-hide_banner', '-nostdin', '-i', file, '-t', '120', '-vf', 'blackdetect=d=0.3:pix_th=0.1,freezedetect=n=-50dB:d=1', '-an', '-f', 'null', '-'], { signal, timeout: 300000 });
    warnings.push(...stderr.split('\n').filter(l => /black_start:|freeze_start:/.test(l)).map(l => l.replace(/^.*?\] /, '')));
  }
  return { info, warnings, coverage: 'Technical checks only; video analysis covers the first 120 seconds. Faces, hands, motion realism, continuity, rights and factual accuracy require human review.' };
}
module.exports = { probe, importAsset, dimensions, overlapFor, durationOf, exportProject, qualityCheck };
