const{_electron:electron}=require('playwright');const assert=require('node:assert/strict');const fs=require('node:fs/promises');const path=require('node:path');const{run,executable}=require('../desktop/process.cjs');
(async()=>{
  const temp=await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR||require('node:os').tmpdir(),'jdi-studio-'));let app;
  try{
    const fixture=path.join(temp,'holiday.mp4');
    await run(executable('ffmpeg'),['-hide_banner','-loglevel','error','-nostdin','-n','-f','lavfi','-i','testsrc2=size=320x180:rate=30','-f','lavfi','-i','sine=frequency=440:sample_rate=48000','-t','3','-c:v','libx264','-pix_fmt','yuv420p','-c:a','aac',fixture]);
    app=await electron.launch({executablePath:require('electron'),args:[...(process.platform==='linux'?['--no-sandbox']:[]),path.resolve('.')],env:{...process.env,JDI_DATA_DIR:path.join(temp,'data'),JDI_DISABLE_UPDATES:'1'},timeout:30000});
    const page=await app.firstWindow({timeout:30000});page.setDefaultTimeout(15000);const errors=[];page.on('pageerror',e=>errors.push(e.message));
    await page.getByRole('heading',{name:'Media library',exact:true}).waitFor();
    const checkAxe=async label=>{await page.evaluate(require('axe-core').source);const r=await page.evaluate(()=>window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}}));assert.deepEqual(r.violations.filter(v=>['critical','serious'].includes(v.impact)).map(v=>({id:v.id,nodes:v.nodes.map(n=>n.target)})),[],label);console.log('Axe pass:',label);};
    await checkAxe('empty studio');
    for(const action of ['models','generate','download','setupCaptions'])assert.equal((await page.evaluate(a=>window.studio.call(a,{}),action)).ok,false);
    await app.evaluate(({dialog},file)=>dialog.showOpenDialog=async()=>({canceled:false,filePaths:[file]}),fixture);
    await page.getByRole('button',{name:'Add videos or photos',exact:true}).click();await page.locator('.scene-card').waitFor();await page.locator('.scene-card').click();
    await page.waitForFunction(()=>{const image=document.querySelector('.asset-main img');return image?.complete&&image.naturalWidth>0;});
    await page.getByRole('button',{name:'Duplicate',exact:true}).click();assert.equal(await page.locator('.scene-card').count(),2);
    await page.getByRole('button',{name:'Undo',exact:true}).click();assert.equal(await page.locator('.scene-card').count(),1);await page.getByRole('button',{name:'Redo',exact:true}).click();assert.equal(await page.locator('.scene-card').count(),2);
    await page.locator('.scene-card').first().click();await page.getByLabel('Playback speed',{exact:true}).selectOption('2');await page.getByRole('button',{name:'Mirror',exact:true}).click();assert.equal(await page.getByRole('button',{name:'Mirror',exact:true}).getAttribute('aria-pressed'),'true');
    await page.getByRole('button',{name:'Text',exact:true}).click();await page.getByRole('button',{name:'Add title',exact:true}).click();await page.getByLabel('Title text 1',{exact:true}).fill('Our holiday');await page.getByLabel('Title start seconds 1',{exact:true}).focus();
    await page.getByRole('button',{name:'Canvas',exact:true}).click();await page.getByLabel('Movie shape').selectOption('9:16');
    await page.getByRole('button',{name:'Captions',exact:true}).click();await page.getByRole('button',{name:'Type a caption',exact:true}).click();await page.getByLabel('Caption 1 text').fill('A beautiful day.');await page.getByLabel('Caption 1 end seconds').focus();await checkAxe('caption editing');
    await page.getByRole('button',{name:'Accessibility',exact:true}).click();await page.getByLabel('Larger text and controls').check();await page.getByLabel('Extra contrast and clearer borders').check();await page.getByRole('button',{name:'Apply display settings'}).click();
    for(const[width,height]of[[1440,1000],[1024,768],[768,1024],[390,844],[320,720]]){await page.setViewportSize({width,height});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+width);}
    await checkAxe('large high contrast narrow studio');
    await page.getByRole('button',{name:'Export',exact:true}).click();await page.getByRole('heading',{name:'Save your movie'}).waitFor();assert.deepEqual(await page.locator('#export-format option').evaluateAll(options=>options.map(o=>o.value)),['mp4','mov','mkv','webm']);await checkAxe('export dialog');await page.keyboard.press('Escape');
    await page.evaluate(()=>window.__jdiFlush());const saved=(await page.evaluate(()=>window.studio.call('bootstrap'))).data.project;assert.equal(saved.clips[0].speed,2);assert.equal(saved.titles[0].text,'Our holiday');assert.equal(saved.captions[0].text,'A beautiful day.');
    await app.evaluate(({dialog},folder)=>dialog.showOpenDialog=async()=>({canceled:false,filePaths:[folder]}),temp);
    await page.getByRole('button',{name:'Export',exact:true}).click();await page.getByLabel('Picture quality').selectOption('720');await page.getByLabel('Video format').selectOption('webm');await page.getByRole('button',{name:'Choose folder & save movie'}).click();await page.getByRole('heading',{name:'Your movie is saved',exact:true}).waitFor({timeout:60000});
    const jobs=(await page.evaluate(()=>window.studio.call('jobs'))).data;const exported=jobs.find(j=>j.type==='Export film');assert.equal(exported.status,'complete');assert.equal(path.extname(exported.result.path),'.webm');assert.equal(exported.result.codec,'vp9');await page.keyboard.press('Escape');
    assert.ok(jobs.some(j=>j.type==='Export film'&&j.result.format==='webm'));
    await page.getByRole('button',{name:'Settings',exact:true}).click();await checkAxe('settings');await page.getByRole('button',{name:'Editor',exact:true}).click();await page.getByLabel('Project name').fill('Final safe-close movie');await page.getByRole('button',{name:'Media',exact:true}).click();
    const closed=page.waitForEvent('close');await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());await closed;
    assert.equal(JSON.parse(await fs.readFile(path.join(temp,'data/studio.json'),'utf8')).project.name,'Final safe-close movie');assert.deepEqual(errors,[]);
    console.log('PASS studio import/edit/undo/caption/title, real WebM export, responsive accessibility and safe close.');
  }finally{if(app)await app.close().catch(()=>{});await fs.rm(temp,{recursive:true,force:true});}
})().catch(e=>{console.error(e);process.exitCode=1;});
