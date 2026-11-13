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
    await page.getByRole('heading', { name: 'Film preview', exact: true }).waitFor();
    const r = await page.evaluate(async () => await window.studio.call('bootstrap'));
    assert.equal(r.ok, true); assert.ok(r.data.catalog.count >= 789);
    const u = await page.evaluate(async () => await window.studio.call('updateStatus'));
    assert.equal(u.data.creator, 'Stefano Roman'); assert.equal(u.data.version, require('../package.json').version);
    await page.getByRole('button', { name: 'Engine settings', exact: true }).click();
    await page.getByRole('heading', { name: 'Application updates', exact: true }).waitFor();
    console.log(`PASS: packaged ${process.platform}/${process.arch}, catalog, IPC, creator credit and update controls.`);
  } finally { if (app) await app.close().catch(() => {}); await rm(tmp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
