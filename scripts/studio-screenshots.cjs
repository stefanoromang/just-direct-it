const { _electron: electron } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
const { run, executable } = require('../desktop/process.cjs');

(async () => {
  const temp = await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || require('node:os').tmpdir(), 'jdi-studio-shots-'));
  const out = path.resolve(process.env.JDI_SCREENSHOT_DIR || 'docs/screenshots');
  let app;
  try {
    const names = ['studio-editor.png','studio-effects.png','studio-export.png','studio-guide.png','studio-mobile.png'];
    await fs.mkdir(out,{recursive:true});
    for (const name of names) await assert.rejects(fs.stat(path.join(out,name)), {code:'ENOENT'}, 'Choose a new screenshot folder rather than overwriting finished images.');
    const files=[];
    for (const [name,id] of [['Into the mountains','photo-1464822759023-fed622ff2c3b'],['The quiet coast','photo-1500534623283-312aade485b7']]) {
      const response=await fetch(`https://images.unsplash.com/${id}?auto=format&fit=crop&w=1280&q=85`,{signal:AbortSignal.timeout(30000)});
      if(!response.ok)throw new Error('Screenshot fixture unavailable.');
      const image=path.join(temp,name+'.jpg'),video=path.join(temp,name+'.mp4');
      await fs.writeFile(image,Buffer.from(await response.arrayBuffer()));
      await run(executable('ffmpeg'),['-hide_banner','-loglevel','error','-nostdin','-n','-loop','1','-i',image,'-f','lavfi','-i','anullsrc=r=48000:cl=stereo','-t','6','-vf','scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720','-c:v','libx264','-preset','ultrafast','-pix_fmt','yuv420p','-c:a','aac',video]);
      files.push(video);
    }
    app=await electron.launch({executablePath:require('electron'),args:[...(process.platform==='linux'?['--no-sandbox']:[]),path.resolve('.')],env:{...process.env,JDI_DATA_DIR:path.join(temp,'data'),JDI_DISABLE_UPDATES:'1'},timeout:30000});
    const page=await app.firstWindow({timeout:30000});page.setDefaultTimeout(20000);
    await page.getByRole('heading',{name:'Media library',exact:true}).waitFor();
    await page.setViewportSize({width:1600,height:1050});
    await app.evaluate(({dialog},filePaths)=>dialog.showOpenDialog=async()=>({canceled:false,filePaths}),files);
    await page.getByRole('button',{name:'Add videos or photos',exact:true}).click();await page.locator('.scene-card').nth(1).waitFor();
    await page.locator('.scene-card').first().click();await page.getByLabel('Project name').fill('A little room to explore');
    await page.getByRole('button',{name:'Captions',exact:true}).click();await page.getByRole('button',{name:'Type a caption',exact:true}).click();await page.getByLabel('Caption 1 text').fill('Take the scenic route.');await page.getByLabel('Caption 1 end seconds').focus();
    await page.getByRole('button',{name:'Media',exact:true}).click();await page.waitForFunction(()=>document.querySelector('video.preview-media')?.readyState>=2);await page.evaluate(()=>window.__jdiFlush());
    await page.waitForFunction(()=>[...document.querySelectorAll('.scene-thumb img,.asset-main img')].every(img=>img.complete&&img.naturalWidth>0));
    await page.screenshot({path:path.join(out,names[0]),fullPage:true});
    await page.getByRole('button',{name:'Effects',exact:true}).click();await page.screenshot({path:path.join(out,names[1]),fullPage:true});
    await page.getByRole('button',{name:'Export',exact:true}).click();await page.screenshot({path:path.join(out,names[2]),fullPage:true});await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'How to use',exact:true}).click();await page.screenshot({path:path.join(out,names[3]),fullPage:true});
    await page.getByRole('button',{name:'Editor',exact:true}).click();await page.setViewportSize({width:390,height:844});await page.waitForFunction(()=>document.querySelector('video.preview-media')?.readyState>=2);await page.screenshot({path:path.join(out,names[4]),fullPage:true});
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    console.log('Saved real studio screenshots:',out);
  } finally {
    if(app)await app.close().catch(()=>{});
    await fs.rm(temp,{recursive:true,force:true});
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
