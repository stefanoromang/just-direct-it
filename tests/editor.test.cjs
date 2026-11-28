const {test}=require('node:test');const assert=require('node:assert/strict');
test('splits and pause removal keep fades valid for saving and export',async()=>{
  const {splitClip,keepSpeech}=await import('../src/editor.mjs');
  const {validateProject}=require('../desktop/core.cjs');
  const assets=[{id:'v',type:'video',duration:8}];
  const make=speed=>validateProject({name:'Fades',look:'natural',transition:'cut',clips:[{id:'one',assetId:'v',start:0,duration:4,speed,fadeIn:.8,fadeOut:1}],captions:[]},assets);
  for(const speed of [.25,1,2])for(const position of [.5,4/speed-.5]){
    const p=make(speed);splitClip(p,'one',position,assets,()=> 'two');
    assert.doesNotThrow(()=>validateProject(p,assets));
    for(const c of p.clips){assert.equal(c.fadeIn,Math.min(.8,c.duration/speed/2));assert.equal(c.fadeOut,Math.min(1,c.duration/speed/2));}
  }
  const p=make(1),source=p.clips[0],original=structuredClone(source);let i=0;
  p.clips=keepSpeech(source,[{start:1,end:3}],.35,()=>`part-${++i}`);
  assert.doesNotThrow(()=>validateProject(p,assets));assert.equal(p.clips.length,2);
  for(const c of p.clips){assert.ok(Math.abs(c.fadeIn-.56)<1e-12);assert.ok(Math.abs(c.fadeOut-.56)<1e-12);}
  assert.deepEqual(source,original);
});
test('bounded undo/redo restores deep project edits and clears redo after a new branch',async()=>{const{History}=await import('../src/editor.mjs');const h=new History({clips:[]},2);h.record({clips:[{id:'a'}]});h.record({clips:[{id:'a'},{id:'b'}]});assert.equal(h.undo().clips.length,1);assert.equal(h.redo().clips.length,2);h.undo();h.record({clips:[{id:'c'}]});assert.equal(h.redo(),null);assert.equal(h.past.length,2);});
test('speed-aware splitting, timeline duration, batch add limits and caption shifts',async()=>{const e=await import('../src/editor.mjs');const p={clips:[{id:'a',assetId:'v',duration:4,start:2,speed:2}],transition:'cut'};assert.equal(e.durationOf(p),2);e.splitClip(p,'a',1,[{id:'v',type:'video'}],()=> 'b');assert.deepEqual(p.clips.map(c=>[c.start,c.duration]),[[2,2],[4,2]]);assert.throws(()=>e.splitClip(p,'a',0,[{id:'v',type:'video'}],()=> 'c'));assert.throws(()=>e.shiftCaptions([{start:.1,end:1,text:'a'}],-.5));assert.equal(e.shiftCaptions([{start:.5,end:1,text:'a'}],.5)[0].start,1);const full={clips:Array.from({length:100},()=>({id:'x'}))};assert.throws(()=>e.addMedia(full,[{id:'new',type:'image'}],()=> 'new'));assert.equal(full.clips.length,100);});
test('pause removal preserves source range and refuses reverse/speed mismatch',async()=>{const{keepSpeech}=await import('../src/editor.mjs');let i=0;const out=keepSpeech({start:3,duration:6},[{start:5,end:7}],.35,()=>String(++i));assert.equal(out.length,2);assert.equal(out[0].start,3);assert.ok(out[1].start>6);assert.ok(out.every(c=>c.start+c.duration<=9));assert.throws(()=>keepSpeech({start:0,duration:3,speed:2},[]));});
test('120-feature inventory includes 20 additions and is explicit about planned systems',async()=>{const{features}=await import('../src/features.mjs');assert.equal(features.length,120);assert.equal(new Set(features.map(f=>f.name)).size,120);assert.equal(features.filter(f=>f.status==='Planned').length,10);assert.ok(features.filter(f=>f.status==='Planned').every(f=>f.action===null));});
test('new project controls validate hostile values, persist defaults and preserve old projects',()=>{const{validateProject}=require('../desktop/core.cjs');const a=[{id:'v',type:'video',duration:8}];const old={name:'Old',clips:[{id:'c',assetId:'v',start:0,duration:4}],look:'natural',transition:'cut',captions:[]};const p=validateProject(old,a);assert.equal(p.schemaVersion,2);assert.equal(p.clips[0].speed,1);assert.equal(p.captionStyle.visible,true);assert.deepEqual(p.titles,[]);for(const c of [{speed:0},{volume:Infinity},{brightness:4},{fadeIn:3}])assert.throws(()=>validateProject({...old,clips:[{...old.clips[0],...c}]},a));assert.throws(()=>validateProject({...old,schemaVersion:99},a));assert.throws(()=>validateProject({...old,titles:[{start:3,end:1,text:'x'}]},a));});
