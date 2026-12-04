const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { executable, run } = require('./process.cjs');
const { LOOKS, srt, validateProject } = require('./core.cjs');
const { outputDuration, overlapFor, durationOf, audioFilter } = require('./timing.cjs');

function assTime(t) { const cs = Math.round(t * 100); return `${Math.floor(cs / 360000)}:${String(Math.floor(cs / 6000) % 60).padStart(2, '0')}:${String(Math.floor(cs / 100) % 60).padStart(2, '0')}.${String(cs % 100).padStart(2, '0')}`; }
function assText(t) { return t.replace(/\\/g, '＼').replace(/\{/g, '｛').replace(/\}/g, '｝').replace(/\r/g, '').replace(/\n/g, '\\N'); }
function assDocument(project, includeCaptions = true) {
  const c = project.captionStyle;
  const [width, height] = dimensions(project.ratio, 360);
  const position = { bottom: 2, middle: 5, top: 8 };
  const color = c.preset === 'yellow' ? '&H0000FFFF' : '&H00FFFFFF';
  const style = (name, size, alignment, box = false, bold = false) => `Style: ${name},Arial,${size},${name === 'Caption' ? color : '&H00FFFFFF'},&H000000FF,&H00101010,&H80000000,${bold ? -1 : 0},0,0,0,100,100,0,0,${box ? 3 : 1},2,1,${alignment},30,30,30,1`;
  return `[Script Info]\nScriptType: v4.00+\nPlayResX: ${width}\nPlayResY: ${height}\nWrapStyle: 0\n[V4+ Styles]\nFormat: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding\n${style('Caption', c.size, position[c.position], c.preset === 'box', c.preset === 'bold')}\n${['bottom', 'middle', 'top'].map(p => style('Title_' + p, 32, position[p], false, true)).join('\n')}\n[Events]\nFormat: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text\n${[...(includeCaptions && c.visible ? project.captions.map(c => ({ ...c, style: 'Caption' })) : []), ...project.titles.map(t => ({ ...t, style: 'Title_' + t.position }))].map(t => `Dialogue: 0,${assTime(t.start)},${assTime(t.end)},${t.style},,0,0,0,,${assText(t.text)}`).join('\n')}\n`;
}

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
  let thumbnail;
  if (info.type === 'video') {
    const poster = path.join(mediaDir, `${id}-poster.jpg`);
    try {
      await run(executable('ffmpeg'), ['-hide_banner','-loglevel','error','-nostdin','-n','-i',dest,'-frames:v','1','-vf','scale=320:180:force_original_aspect_ratio=decrease','-q:v','4',poster], {timeout:15000});
      await fs.access(poster); thumbnail = path.basename(poster);
    } catch { await fs.rm(poster, {force:true}); }
  }
  return { id, name: path.basename(file), file: path.basename(dest), ...info, ...(thumbnail ? {thumbnail} : {}) };
}
function dimensions(ratio, resolution = 1080) {
  if (ratio === '9:16') return [Math.round(resolution * 9 / 16 / 2) * 2, resolution];
  if (ratio === '1:1') return [resolution, resolution];
  if (ratio === '4:5') return [Math.round(resolution * 4 / 5 / 2) * 2, resolution];
  if (ratio === '4:3') return [Math.round(resolution * 4 / 3 / 2) * 2, resolution];
  return [Math.round(resolution * 16 / 9 / 2) * 2, resolution];
}
async function exportProject({ project: raw, assets, mediaDir, outputDir, scratchDir, resolution = 1080, fps = 30, quality = 'balanced', format = 'mp4', burnCaptions = true, signal, progress = () => {} }) {
  const project = validateProject(raw, assets);
  if (!project.clips.length) throw new Error('Add at least one visual clip to the timeline.');
  if (![720, 1080, 2160].includes(resolution)) throw new Error('Choose 720p, 1080p or 2160p.');
  if (![24, 30, 60].includes(fps) || !['draft', 'balanced', 'high'].includes(quality)) throw new Error('Unsupported frame rate or quality.');
  if (!['mp4','mov','mkv','webm'].includes(format)) throw new Error('Choose MP4, MOV, MKV or WebM format.');
  const preset = quality === 'draft' ? 'ultrafast' : 'veryfast', crf = quality === 'high' ? '18' : quality === 'draft' ? '27' : '21';
  const ffmpeg = executable('ffmpeg');
  const [w, h] = dimensions(project.ratio, resolution);
  const temp = await fs.mkdtemp(path.join(scratchDir, 'render-'));
  const output = path.join(outputDir, `${project.name.replace(/[^a-zA-Z0-9 _-]/g, '').slice(0, 70) || 'Film'}-${Date.now()}-${randomUUID().slice(0, 6)}.${format}`);
  try {
    const parts = [];
    for (const [i, clip] of project.clips.entries()) {
      signal?.throwIfAborted();
      const a = assets.find(a => a.id === clip.assetId);
      const src = path.join(mediaDir, a.file);
      const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n'];
      if (a.type === 'image') args.push('-loop', '1', '-framerate', '30', '-i', src);
      else args.push('-ss', String(clip.start), '-t', String(clip.duration), '-i', src);
      if (!a.hasAudio || a.type === 'image') args.push('-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo');
      let vf = [clip.reverse && a.type !== 'image' ? 'reverse' : '', `setpts=(PTS-STARTPTS)/${clip.speed}`, clip.rotate === 90 ? 'transpose=1' : clip.rotate === 180 ? 'hflip,vflip' : clip.rotate === 270 ? 'transpose=2' : '', clip.flipH ? 'hflip' : '', clip.flipV ? 'vflip' : '', clip.framing === 'fit' ? `scale=${w}:${h}:force_original_aspect_ratio=decrease,pad=${w}:${h}:(ow-iw)/2:(oh-ih)/2:color=black` : `scale=${w}:${h}:force_original_aspect_ratio=increase,crop=${w}:${h}`, `setsar=1,fps=${fps},format=yuv420p,${LOOKS[project.look]},eq=brightness=${clip.brightness}:contrast=${clip.contrast}:saturation=${clip.saturation}`, { sharpen: 'unsharp=5:5:0.6', blur: 'gblur=sigma=3', vignette: 'vignette=PI/5', grain: 'noise=alls=8:allf=t', pixelate: `scale=iw/16:ih/16,scale=${w}:${h}:flags=neighbor`, stabilize: 'deshake=rx=16:ry=16' }[clip.effect] || '', clip.fadeIn ? `fade=t=in:d=${clip.fadeIn}` : '', clip.fadeOut ? `fade=t=out:st=${Math.max(0, outputDuration(clip) - clip.fadeOut)}:d=${clip.fadeOut}` : ''].filter(Boolean).join(',');
      if (a.type === 'image' && clip.motion) vf += `,zoompan=z='min(zoom+0.0005,1.1)':x='iw/2-iw/zoom/2':y='ih/2-ih/zoom/2':d=1:s=${w}x${h}:fps=${fps}`;
      const dest = path.join(temp, `part-${i}.mp4`);
      args.push('-t', String(outputDuration(clip)), '-map', '0:v:0', '-map', a.hasAudio && a.type !== 'image' ? '0:a:0' : '1:a:0', '-vf', vf, '-af', audioFilter(clip, project, !a.hasAudio || a.type === 'image'), '-c:v', 'libx264', '-preset', preset, '-crf', crf, '-c:a', 'aac', '-ar', '48000', '-ac', '2', '-pix_fmt', 'yuv420p', dest);
      progress({ message: `Rendering shot ${i + 1} of ${project.clips.length}`, percent: i / project.clips.length * 70 });
      await run(ffmpeg, args, { signal, timeout: 3600000, cwd: temp });
      parts.push(dest);
    }
    const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', '-filter_complex_threads', '1'];
    parts.forEach(p => args.push('-i', p));
    let filters = [], video = '0:v', audio = '0:a';
    const overlap = overlapFor(project);
    if (parts.length > 1 && overlap > 0) {
      let offset = outputDuration(project.clips[0]);
      for (let i = 1; i < parts.length; i++) {
        filters.push(`[${video}][${i}:v]xfade=transition=${project.transition}:duration=${overlap}:offset=${Math.max(0, offset - overlap)}[v${i}]`);
        filters.push(`[${audio}][${i}:a]acrossfade=d=${overlap}:c1=tri:c2=tri[a${i}]`);
        video = `v${i}`; audio = `a${i}`; offset += outputDuration(project.clips[i]) - overlap;
      }
    } else if (parts.length > 1) {
      filters.push(`${parts.map((_, i) => `[${i}:v][${i}:a]`).join('')}concat=n=${parts.length}:v=1:a=1[joinv][joina]`);
      video = 'joinv'; audio = 'joina';
    }
    const soundtrack = assets.find(a => a.id === project.musicId);
    if (soundtrack) {
      args.push('-stream_loop', '-1', '-ss', String(project.musicStart), '-i', path.join(mediaDir, soundtrack.file));
      const fade = Math.min(project.musicFade, durationOf(project) / 2);
      filters.push(`[${parts.length}:a]volume=${project.musicVolume},aresample=48000${fade ? `,afade=t=in:d=${fade},afade=t=out:st=${durationOf(project) - fade}:d=${fade}` : ''}[music]`);
      if (project.duckMusic) { filters.push(`[${audio}]asplit[voice][duckkey]`, '[music][duckkey]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[ducked]', '[voice][ducked]amix=inputs=2:duration=first:normalize=0[mixed]'); }
      else filters.push(`[${audio}][music]amix=inputs=2:duration=first:normalize=0[mixed]`);
      audio = 'mixed';
    }
    if (project.normalize) { filters.push(`[${audio}]loudnorm=I=-16:TP=-1.5:LRA=11[normalized]`); audio = 'normalized'; }
    if ((project.captions.length && project.captionStyle.visible && burnCaptions) || project.titles.length) {
      await fs.writeFile(path.join(temp, 'overlay.ass'), assDocument(project, burnCaptions), { flag: 'wx' });
      filters.push(`[${video}]ass=filename=overlay.ass[captioned]`); video = 'captioned';
    }
    if (project.captions.length && project.captionStyle.visible) {
      await fs.writeFile(path.join(temp, 'captions.srt'), srt(project.captions), { flag: 'wx' });
      if (!burnCaptions) args.push('-i', path.join(temp, 'captions.srt'));
    }
    if (filters.length) args.push('-filter_complex', filters.join(';'));
    args.push('-map', /^\d+:/.test(video) ? video : `[${video}]`, '-map', /^\d+:/.test(audio) ? audio : `[${audio}]`);
    if (project.captions.length && project.captionStyle.visible && !burnCaptions) args.push('-map', `${parts.length + (soundtrack ? 1 : 0)}:s:0`, '-c:s', format === 'webm' ? 'webvtt' : format === 'mkv' ? 'srt' : 'mov_text');
    const staged = path.join(temp, `finished.${format}`);
    args.push('-t', String(durationOf(project)), ...(format === 'webm' ? ['-c:v','libvpx-vp9','-deadline','realtime','-cpu-used','6','-crf',quality === 'high' ? '24' : quality === 'draft' ? '38' : '30','-b:v','0','-c:a','libopus','-b:a','160k'] : ['-c:v','libx264','-preset',preset,'-crf',crf,'-c:a','aac','-b:a','192k']), '-pix_fmt','yuv420p', ...(['mp4','mov'].includes(format) ? ['-movflags','+faststart'] : []), staged);
    progress({ message: 'Finishing transitions, captions and audio', percent: 78 });
    await run(ffmpeg, args, { signal, timeout: 3600000, cwd: temp });
    const info = await probe(staged);
    if (info.duration < 0.1 || info.width !== w || info.height !== h) throw new Error('Export verification failed.');
    await fs.copyFile(staged, output, require('node:fs').constants.COPYFILE_EXCL);
    if (project.captions.length) await fs.writeFile(output.replace(/\.[^.]+$/, '.srt'), srt(project.captions), { flag: 'wx' });
    progress({ message: 'Export complete', percent: 100 });
    return { path: output, format, ...info, note: 'Single-pass -16 LUFS target; measure loudness for broadcast delivery. Review transitions, crops and captions before publishing.' };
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
async function renderSpeech({ project: raw, assets, mediaDir, directory, signal, progress = () => {}, useSoundtrack = false, sampleRate = 16000, channels = 1 }) {
  const project = validateProject(raw, assets);
  if (!project.clips.length) throw new Error('Add scenes before generating captions.');
  const ffmpeg = executable('ffmpeg'), files = [];
  if (useSoundtrack) {
    const a = assets.find(a=>a.id===project.musicId);if(!a)throw new Error('Add a voiceover or soundtrack first.');
    const file=path.join(directory,'speech.wav');
    await run(ffmpeg,['-hide_banner','-loglevel','error','-nostdin','-n','-stream_loop','-1','-ss',String(project.musicStart),'-i',path.join(mediaDir,a.file),'-t',String(durationOf(project)),'-vn','-ar','16000','-ac','1','-c:a','pcm_s16le',file],{signal,timeout:3600000});return file;
  }
  for (const [i, clip] of project.clips.entries()) {
    signal?.throwIfAborted();
    const a = assets.find(a => a.id === clip.assetId), file = path.join(directory, `speech-${i}.wav`);
    const silent = !a.hasAudio || a.type === 'image' || clip.mute;
    const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', ...(silent ? ['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo'] : ['-ss', String(clip.start), '-t', String(clip.duration), '-i', path.join(mediaDir, a.file)]), '-vn', '-af', audioFilter(clip, project, silent), '-t', String(outputDuration(clip)), '-ar', '48000', '-ac', '2', '-c:a', 'pcm_s16le', file];
    progress({ message: `Preparing speech ${i + 1}/${project.clips.length} · no video rendering`, percent: 5 + i / project.clips.length * 25 });
    await run(ffmpeg, args, { signal, timeout: 3600000 }); files.push(file);
  }
  const args = ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n']; files.forEach(file => args.push('-i', file));
  let audio = '0:a'; const filters = [], overlap = overlapFor(project);
  if (files.length > 1 && overlap > 0) for (let i = 1; i < files.length; i++) { filters.push(`[${audio}][${i}:a]acrossfade=d=${overlap}:c1=tri:c2=tri[a${i}]`); audio = `a${i}`; }
  else if (files.length > 1) { filters.push(`${files.map((_, i) => `[${i}:a]`).join('')}concat=n=${files.length}:v=0:a=1[joined]`); audio = 'joined'; }
  if (filters.length) args.push('-filter_complex', filters.join(';'));
  const output = path.join(directory, 'speech.wav');
  args.push('-map', /^\d+:/.test(audio) ? audio : `[${audio}]`, '-t', String(durationOf(project)), '-ar', String(sampleRate), '-ac', String(channels), '-c:a', 'pcm_s16le', output);
  await run(ffmpeg, args, { signal, timeout: 3600000 }); return output;
}
async function detectSilences(file, clip, signal) {
  const { stderr } = await run(executable('ffmpeg'), ['-hide_banner', '-nostdin', '-ss', String(clip.start), '-t', String(clip.duration), '-i', file, '-vn', '-af', 'silencedetect=noise=-35dB:d=0.6', '-f', 'null', '-'], { signal, timeout: 3600000 });
  const events = [...stderr.matchAll(/silence_(start|end):\s*([\d.]+)/g)], out = []; let start;
  for (const e of events) { if (e[1] === 'start') start = Number(e[2]); else if (start !== undefined) { out.push({ start: clip.start + start, end: clip.start + Number(e[2]) }); start = undefined; } }
  if (start !== undefined) out.push({ start: clip.start + start, end: clip.start + clip.duration });
  return out;
}
async function saveFrame({asset,clip,offset,mediaDir,outputDir,signal}) {
  const position=asset.type==='image'?0:clip.start+(clip.reverse?clip.duration-offset*(clip.speed||1):offset*(clip.speed||1));
  const file=path.join(outputDir,`Still-${Date.now()}-${randomUUID().slice(0,6)}.png`);
  try { await run(executable('ffmpeg'),['-hide_banner','-loglevel','error','-nostdin','-n',...(asset.type==='image'?[]:['-ss',String(Math.max(clip.start,Math.min(clip.start+clip.duration-.001,position)))]),'-i',path.join(mediaDir,asset.file),'-frames:v','1',file],{signal});return {path:file,note:'Source frame only: movie titles, grades and transitions are not burned in.'}; }
  catch(e){await fs.rm(file,{force:true});throw e;}
}
async function exportAudio({project:raw,assets,mediaDir,outputDir,scratchDir,signal,progress=()=>{}}) {
  const project=validateProject(raw,assets);if(!project.clips.length)throw new Error('Add scenes first.');
  const temp=await fs.mkdtemp(path.join(scratchDir,'audio-export-'));
  try {
    const speech=await renderSpeech({project,assets,mediaDir,directory:temp,signal,progress,sampleRate:48000,channels:2});
    const args=['-hide_banner','-loglevel','error','-nostdin','-n','-i',speech],filters=[];let audio='0:a';
    const music=assets.find(a=>a.id===project.musicId),fade=Math.min(project.musicFade,durationOf(project)/2);
    if(music){args.push('-stream_loop','-1','-ss',String(project.musicStart),'-i',path.join(mediaDir,music.file));filters.push(`[1:a]volume=${project.musicVolume},aresample=48000${fade?`,afade=t=in:d=${fade},afade=t=out:st=${durationOf(project)-fade}:d=${fade}`:''}[music]`);if(project.duckMusic)filters.push('[0:a]asplit[voice][key]','[music][key]sidechaincompress=threshold=0.02:ratio=8:attack=20:release=400[ducked]','[voice][ducked]amix=inputs=2:duration=first:normalize=0[mix]');else filters.push('[0:a][music]amix=inputs=2:duration=first:normalize=0[mix]');audio='mix';}
    if(project.normalize){filters.push(`[${audio}]loudnorm=I=-16:TP=-1.5:LRA=11[normalized]`);audio='normalized';}
    if(filters.length)args.push('-filter_complex',filters.join(';'));
    const staged=path.join(temp,'mix.wav'),dest=path.join(outputDir,`Movie-audio-${Date.now()}-${randomUUID().slice(0,6)}.wav`);
    args.push('-map',/^\d+:/.test(audio)?audio:`[${audio}]`,'-t',String(durationOf(project)),'-ar','48000','-ac','2','-c:a','pcm_s16le',staged);
    await run(executable('ffmpeg'),args,{signal,timeout:3600000});await fs.copyFile(staged,dest,require('node:fs').constants.COPYFILE_EXCL);return{path:dest,note:'48 kHz stereo PCM WAV of the edited scene sound and soundtrack. Loudness normalization, when enabled, is a single-pass target.'};
  }finally{await fs.rm(temp,{recursive:true,force:true});}
}
module.exports = { probe, importAsset, dimensions, overlapFor, durationOf, outputDuration, exportProject, renderSpeech, detectSilences, qualityCheck, assDocument, saveFrame, exportAudio };
