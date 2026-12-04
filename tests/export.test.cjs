const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { executable, run } = require('../desktop/process.cjs');
const { importAsset, exportProject } = require('../desktop/media.cjs');
const tempRoot = process.env.OPENCODE_TMP_DIR || require('node:os').tmpdir();
test('all export containers contain real video/audio and switchable subtitles; hostile formats are rejected', { skip: !executable('ffmpeg') || !executable('ffprobe'), timeout: 120000 }, async () => {
  const dir=await fs.mkdtemp(path.join(tempRoot,'jdi-formats-'));
  try {
    for(const name of ['media','scratch','out'])await fs.mkdir(path.join(dir,name));
    const source=path.join(dir,'source.mp4');
    await run(executable('ffmpeg'),['-hide_banner','-loglevel','error','-nostdin','-n','-f','lavfi','-i','testsrc2=size=160x90:rate=24','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','1','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',source]);
    const asset=await importAsset(source,path.join(dir,'media'));
    assert.ok(asset.thumbnail);assert.equal((await require('../desktop/media.cjs').probe(path.join(dir,'media',asset.thumbnail))).type,'image');
    const project={name:'Formats',clips:[{id:'one',assetId:asset.id,start:0,duration:1}],captions:[{start:0,end:.8,text:'A real subtitle'}],transition:'cut',look:'natural',normalize:false};
    const options={project,assets:[asset],mediaDir:path.join(dir,'media'),scratchDir:path.join(dir,'scratch'),outputDir:path.join(dir,'out'),resolution:720,fps:24,quality:'draft',burnCaptions:false};
    for(const format of ['mp4','mov','mkv','webm']){
      const result=await exportProject({...options,format});
      assert.equal(path.extname(result.path),'.'+format);
      const info=JSON.parse((await run(executable('ffprobe'),['-v','error','-show_format','-show_streams','-of','json',result.path])).stdout);
      assert.equal(info.streams.find(s=>s.codec_type==='video').codec_name,format==='webm'?'vp9':'h264');
      assert.equal(info.streams.find(s=>s.codec_type==='audio').codec_name,format==='webm'?'opus':'aac');
      assert.equal(info.streams.find(s=>s.codec_type==='subtitle').codec_name,format==='webm'?'webvtt':format==='mkv'?'subrip':'mov_text');
      assert.ok(Math.abs(Number(info.format.duration)-1)<.2);
      assert.match(await fs.readFile(result.path.replace(/\.[^.]+$/,'.srt'),'utf8'),/A real subtitle/);
      await run(executable('ffmpeg'),['-v','error','-i',result.path,'-map','0:v:0','-map','0:a:0','-f','null','-']);
      const burned=await exportProject({...options,format,burnCaptions:true});
      const burnedInfo=JSON.parse((await run(executable('ffprobe'),['-v','error','-show_streams','-of','json',burned.path])).stdout);
      assert.ok(!burnedInfo.streams.some(s=>s.codec_type==='subtitle'));assert.equal(burnedInfo.streams.find(s=>s.codec_type==='video').codec_name,format==='webm'?'vp9':'h264');
    }
    for(const format of ['../../bad',null,'avi'])await assert.rejects(exportProject({...options,format}),/format/i);
    assert.deepEqual(await fs.readdir(path.join(dir,'scratch')),[]);
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('every studio effect and transition renders with real FFmpeg', { skip: !executable('ffmpeg') || !executable('ffprobe'), timeout: 120000 }, async () => {
  const dir=await fs.mkdtemp(path.join(tempRoot,'jdi-palette-'));
  try {
    for(const name of ['media','scratch','out'])await fs.mkdir(path.join(dir,name));
    const file=path.join(dir,'source.mp4');
    await run(executable('ffmpeg'),['-v','error','-n','-f','lavfi','-i','testsrc2=size=160x90:rate=24','-t','2','-c:v','libx264','-pix_fmt','yuv420p',file]);
    const asset=await importAsset(file,path.join(dir,'media'));
    const {effects,transitions,looks}=await import('../src/studio.mjs');
    const base={name:'Palette',clips:[{id:'one',assetId:asset.id,start:0,duration:.8}],captions:[],transition:'cut',look:'natural',normalize:false};
    const options={assets:[asset],mediaDir:path.join(dir,'media'),scratchDir:path.join(dir,'scratch'),outputDir:path.join(dir,'out'),resolution:720,fps:24,quality:'draft'};
    for(const[type,items]of[['effect',effects],['transition',transitions],['look',looks]])for(const[value]of items){
      const project=structuredClone(base);
      if(type==='effect')project.clips[0].effect=value;
      else if(type==='look')project.look=value;
      else{project.transition=value;project.clips.push({...project.clips[0],id:'two',start:.8});}
      const result=await exportProject({...options,project});
      assert.ok(result.duration>.5,`${type} ${value}`);assert.equal(result.width,1280);
      await run(executable('ffmpeg'),['-v','error','-i',result.path,'-f','null','-']);
    }
    assert.deepEqual(await fs.readdir(path.join(dir,'scratch')),[]);
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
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
