const { _electron: electron } = require('playwright');
const { mkdtemp, rm } = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const tmp = await mkdtemp(path.join(os.tmpdir(), 'jdi-package-'));
  const binary = process.platform === 'darwin' ? `release/mac${process.arch === 'arm64' ? '-arm64' : ''}/Just Direct it.app/Contents/MacOS/Just Direct it` : process.platform === 'win32' ? 'release/win-unpacked/Just Direct it.exe' : 'release/linux-unpacked/just-direct-it';
  let app;
  try {
    app = await electron.launch({ executablePath: path.resolve(binary), args: process.platform === 'linux' ? ['--no-sandbox'] : [], env: { ...process.env, JDI_DATA_DIR: tmp, JDI_DISABLE_UPDATES: '1' }, timeout: 60000 });
    const page = await app.firstWindow();
    await page.getByRole('heading', { name: 'Your movie, made simple.', exact: true }).waitFor();
    const r = await page.evaluate(async () => await window.studio.call('bootstrap'));
    assert.equal(r.ok, true); assert.equal(r.data.captionsReady, true); assert.equal(r.data.catalog, undefined); assert.equal(r.data.recommendations, undefined);
    const u = await page.evaluate(async () => await window.studio.call('updateStatus'));
    assert.equal(u.data.creator, 'Stefano Roman Gunness'); assert.equal(u.data.version, require('../package.json').version);
    for(const action of ['models','onlineModels','generate','routeModels','download','searchHuggingFace','setupCaptions']) { const blocked=await page.evaluate(async a=>window.studio.call(a,{}),action);assert.equal(blocked.ok,false); }
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('heading', { name: 'Application updates', exact: true }).waitFor();
    console.log(`PASS: packaged video editor ${process.platform}/${process.arch}, built-in captions, no model/generation IPC, creator credit and update controls.`);
  } finally { if (app) await app.close().catch(() => {}); await rm(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
