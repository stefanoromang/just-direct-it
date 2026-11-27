const {test}=require('node:test');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const path=require('node:path');const os=require('node:os');
const {captionExecutable,captionDirectory,BUNDLED_SPEECH,transcribe,ready}=require('../desktop/captions.cjs');const{executable,run}=require('../desktop/process.cjs');
test('built-in offline captions recognize real timed speech without setup/download APIs',{skip:!ready()||!executable('ffmpeg'),timeout:120000},async()=>{
  const dir=await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR||os.tmpdir(),'jdi-caption-'));
  try{
    const response=await fetch('https://raw.githubusercontent.com/ggml-org/whisper.cpp/v1.8.4/samples/jfk.wav',{signal:AbortSignal.timeout(30000)});if(!response.ok)throw new Error('Public speech fixture could not be fetched.');const file=path.join(dir,'speech.wav');await fs.writeFile(file,Buffer.from(await response.arrayBuffer()));
    const out=await transcribe({file,scratchDir:dir,language:'en'});assert.ok(out.some(c=>/country/i.test(c.text)));assert.ok(out.every(c=>Number.isFinite(c.start)&&c.end>c.start));assert.equal((await fs.readdir(dir)).length,1);assert.ok(captionExecutable());assert.ok(captionDirectory());assert.equal(BUNDLED_SPEECH.size,59707625);
  }finally{await fs.rm(dir,{recursive:true,force:true});}
});
test('project subtitle format uses output ratio and treats template-looking text as literal',()=>{
  const core=require('../desktop/core.cjs'),{assDocument}=require('../desktop/media.cjs');const p=core.validateProject({name:'Titles',clips:[],captions:[{start:0,end:1,text:'{\\pos(0,0)}\nLiteral'}],titles:[{start:0,end:1,text:'Name',position:'bottom'}],ratio:'9:16',look:'natural',transition:'cut'},[]);const ass=assDocument(p);assert.match(ass,/PlayResX: 202/);assert.doesNotMatch(ass,/\{\\pos/);assert.match(ass,/Literal/);assert.match(ass,/Title_bottom/);
});
