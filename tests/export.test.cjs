const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { executable, run } = require('../desktop/process.cjs');
const { importAsset, exportProject } = require('../desktop/media.cjs');
const tempRoot = process.env.OPENCODE_TMP_DIR || require('node:os').tmpdir();
test('real FFmpeg export preserves audio, transitions and captions; cleans render scratch', { skip: !executable('ffmpeg') || !executable('ffprobe'), timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jdi-render-'));
  try {
    for (const name of ['media', 'scratch', 'out']) await fs.mkdir(path.join(dir, name));
    const source = path.join(dir, 'source.mp4');
    await run(executable('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', source]);
    const asset = await importAsset(source, path.join(dir, 'media'));
    const project = { name: 'Render check', clips: [{ id: 'one', assetId: asset.id, start: 0, duration: 1 }, { id: 'two', assetId: asset.id, start: 1, duration: 1 }], captions: [{ start: 0, end: 0.5, text: 'Caption integrity check' }], transition: 'fade', look: 'cinematic', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true };
    const result = await exportProject({ project, assets: [asset], mediaDir: path.join(dir, 'media'), scratchDir: path.join(dir, 'scratch'), outputDir: path.join(dir, 'out'), resolution: 720 });
    assert.equal(result.width, 1280); assert.equal(result.height, 720); assert.equal(result.hasAudio, true); assert.ok(Math.abs(result.duration - 1.6667) < 0.15); assert.equal(result.codec, 'h264');
    assert.deepEqual(await fs.readdir(path.join(dir, 'scratch')), []);
    assert.match(await fs.readFile(result.path.replace(/\.mp4$/, '.srt'), 'utf8'), /Caption integrity check/);
    const soft = await exportProject({ project: { ...project, transition: 'cut' }, assets: [asset], mediaDir: path.join(dir, 'media'), scratchDir: path.join(dir, 'scratch'), outputDir: path.join(dir, 'out'), resolution: 720, burnCaptions: false });
    const probe = JSON.parse((await run(executable('ffprobe'), ['-v', 'error', '-show_streams', '-of', 'json', soft.path])).stdout);
    assert.ok(probe.streams.some(s => s.codec_type === 'subtitle'));
    assert.notEqual(soft.path, result.path);
    const split = structuredClone(project); split.transition = 'cut'; split.clips[0].fadeIn = .2; split.clips[0].fadeOut = .2;
    (await import('../src/editor.mjs')).splitClip(split, 'one', .2, [asset], () => 'split');
    const splitResult = await exportProject({ project: split, assets: [asset], mediaDir: path.join(dir, 'media'), scratchDir: path.join(dir, 'scratch'), outputDir: path.join(dir, 'out'), resolution: 720, quality: 'draft' });
    assert.ok(Math.abs(splitResult.duration - 2) < .15); assert.equal(splitResult.hasAudio, true);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
test('scene speed, reverse, picture effects, music ducking, titles and audio-only speech timeline render', { skip: !executable('ffmpeg') || !executable('ffprobe'), timeout: 120000 }, async () => {
  const dir=await fs.mkdtemp(path.join(tempRoot,'jdi-tools-'));
  try {
    for(const name of ['media','scratch','out','speech'])await fs.mkdir(path.join(dir,name));
    const source=path.join(dir,'source.mp4'),music=path.join(dir,'music.wav');
    await run(executable('ffmpeg'),['-hide_banner','-loglevel','error','-nostdin','-n','-f','lavfi','-i','testsrc2=size=320x180:rate=30','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','3','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',source]);
    await run(executable('ffmpeg'),['-hide_banner','-loglevel','error','-nostdin','-n','-f','lavfi','-i','sine=frequency=220:sample_rate=48000','-t','3',music]);
    const a=await importAsset(source,path.join(dir,'media')),m=await importAsset(music,path.join(dir,'media'));
    const project={name:'Editing tools',clips:[{id:'one',assetId:a.id,start:0,duration:2,speed:2,rotate:90,flipH:true,framing:'fit',effect:'sharpen',fadeIn:.1,fadeOut:.1,volume:.5},{id:'two',assetId:a.id,start:1,duration:1,reverse:true,brightness:.1,contrast:1.1,saturation:.8,effect:'vignette'}],captions:[{start:0,end:1,text:'Caption {not an ASS directive}'}],captionStyle:{preset:'box',position:'top',size:28,visible:true},titles:[{start:.1,end:1.2,text:'Title \\ {safe}',position:'middle'}],transition:'fade',look:'warm',ratio:'4:5',musicId:m.id,musicStart:.2,musicVolume:.2,musicFade:.2,duckMusic:true,denoise:true,voiceEnhance:true,normalize:true};
    const result=await exportProject({project,assets:[a,m],mediaDir:path.join(dir,'media'),scratchDir:path.join(dir,'scratch'),outputDir:path.join(dir,'out'),resolution:720,fps:24,quality:'draft'});
    assert.equal(result.width,576);assert.equal(result.height,720);assert.ok(Math.abs(result.duration-1.6667)<.2);assert.equal(result.hasAudio,true);
    const info=JSON.parse((await run(executable('ffprobe'),['-v','error','-show_streams','-of','json',result.path])).stdout);assert.equal(info.streams.find(s=>s.codec_type==='video').r_frame_rate,'24/1');
    const speech=await require('../desktop/media.cjs').renderSpeech({project,assets:[a,m],mediaDir:path.join(dir,'media'),directory:path.join(dir,'speech')});
    const speechInfo=JSON.parse((await run(executable('ffprobe'),['-v','error','-show_streams','-show_format','-of','json',speech])).stdout);assert.equal(speechInfo.streams.length,1);assert.equal(speechInfo.streams[0].codec_type,'audio');assert.equal(speechInfo.streams[0].sample_rate,'16000');assert.ok(Math.abs(Number(speechInfo.format.duration)-1.6667)<.1);
    const frame=await require('../desktop/media.cjs').saveFrame({asset:a,clip:project.clips[0],offset:.3,mediaDir:path.join(dir,'media'),outputDir:path.join(dir,'out')});assert.equal((await require('../desktop/media.cjs').probe(frame.path)).type,'image');
    const audio=await require('../desktop/media.cjs').exportAudio({project,assets:[a,m],mediaDir:path.join(dir,'media'),outputDir:path.join(dir,'out'),scratchDir:path.join(dir,'scratch')});const audioInfo=JSON.parse((await run(executable('ffprobe'),['-v','error','-show_streams','-of','json',audio.path])).stdout);assert.equal(audioInfo.streams[0].codec_type,'audio');assert.equal(audioInfo.streams[0].sample_rate,'48000');assert.equal(audioInfo.streams[0].channels,2);
    assert.deepEqual(await fs.readdir(path.join(dir,'scratch')),[]);
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
