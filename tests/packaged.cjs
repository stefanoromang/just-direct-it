const { _electron: electron } = require('playwright');
const fs = require('node:fs/promises');
const path = require('node:path');
const assert = require('node:assert/strict');
(async () => {
  const temp = await fs.mkdtemp('/private/var/folders/sc/gbz1866d7b30rzfgf283fcj00000gn/T/opencode/jdi-package-');
  const binary = path.join(__dirname, '../release/mac-arm64/Just Direct it.app/Contents/MacOS/Just Direct it');
  let app;
  try {
    app = await electron.launch({ executablePath: binary, env: { ...process.env, JDI_DATA_DIR: temp, JDI_DISABLE_UPDATES: '1' }, timeout: 30000 });
    const page = await app.firstWindow();
    await page.getByRole('heading', { name: 'Film preview', exact: true }).waitFor();
    const r = await page.evaluate(async () => await window.studio.call('bootstrap'));
    assert.equal(r.ok, true); assert.equal(r.data.project.clips.length, 0); assert.ok(r.data.catalog.count >= 789);
    await page.getByRole('button', { name: 'Generate', exact: true }).click();
    await page.getByRole('heading', { name: 'Give your imagination a frame.', exact: true }).waitFor();
    assert.ok(await page.getByRole('button', { name: 'Suggest three models for this prompt', exact: true }).count());
    await page.getByRole('button', { name: 'Engine settings', exact: true }).click();
    await page.getByRole('heading', { name: 'Local AI director', exact: true }).waitFor();
    console.log('PASS: packaged Apple Silicon app launched, preload IPC, bundled catalog, model scan, generation UI and engine settings.');
  } finally { if (app) await app.close().catch(() => {}); await fs.rm(temp, { recursive: true, force: true }); }
})().catch(e => { console.error(e); process.exitCode = 1; });
