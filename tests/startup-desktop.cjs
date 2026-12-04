const { _electron: electron } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

(async () => {
  const temp = await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || os.tmpdir(), 'jdi-startup-'));
  let app;
  try {
    const hook = path.join(temp, 'reload-during-startup.cjs');
    await fs.writeFile(hook, `
      const { BrowserWindow, dialog } = require('electron');
      const trace = message => require('node:fs').appendFileSync(${JSON.stringify(path.join(temp,'startup.log'))}, message + '\\n');
      global.__startupErrors = [];
      global.__interruptedStartup = false;
      global.__abortedLoads = 0;
      dialog.showErrorBox = (title, message) => { global.__startupErrors.push({ title, message }); trace(title + ': ' + message); console.error(title, message); };
      const original = BrowserWindow.prototype.loadURL;
      BrowserWindow.prototype.loadURL = function (...args) {
        trace('Loading ' + args[0]);
        this.webContents.on('did-fail-load', (_event, code, description, url, main) => trace(JSON.stringify({code,description,url,main})));
        this.webContents.on('did-finish-load', () => trace('Finished ' + this.webContents.getURL()));
        let first = true;
        this.webContents.session.webRequest.onBeforeRequest({ urls: ['file:///*'] }, (request, callback) => {
          if (first && request.resourceType === 'mainFrame') {
            first = false;
            callback({ cancel: true });
            setImmediate(() => { global.__interruptedStartup = true; this.webContents.loadURL(args[0]); });
          } else callback({});
        });
        const result = original.apply(this, args);
        result.catch(error => { trace('Load rejected: ' + error.message); if (error.errno === -3 || error.code === 'ERR_ABORTED') global.__abortedLoads++; });
        return result;
      };
    `);
    app = await electron.launch({
      executablePath: require('electron'),
      args: [...(process.platform === 'linux' ? ['--no-sandbox'] : []), '-r', hook, path.resolve('.')],
      env: { ...process.env, JDI_DATA_DIR: path.join(temp, 'data'), JDI_DISABLE_UPDATES: '1' },
      timeout: 30000,
    });
    app.process().stderr.on('data', chunk => process.stderr.write(chunk));
    const page = await app.firstWindow({ timeout: 30000 });
    await page.getByRole('heading', { name: 'Media library', exact: true }).waitFor({ timeout: 30000 });
    assert.equal(await app.evaluate(() => global.__interruptedStartup), true);
    assert.ok(await app.evaluate(() => global.__abortedLoads > 0));
    assert.deepEqual(await app.evaluate(() => global.__startupErrors), []);
    assert.equal((await page.evaluate(() => window.studio.call('bootstrap'))).ok, true);
    await page.reload();
    await page.getByRole('heading', { name: 'Media library', exact: true }).waitFor();
    assert.deepEqual(await app.evaluate(() => global.__startupErrors), []);
    console.log('PASS: a reload during startup and a later reload preserve the editor without fatal ERR_ABORTED dialogs.');
  } finally {
    const trace = await fs.readFile(path.join(temp,'startup.log'),'utf8').catch(()=>'');
    if(trace)console.log('Startup navigation trace:\n' + trace);
    if (app) await app.close().catch(() => {});
    await fs.rm(temp, { recursive: true, force: true });
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
