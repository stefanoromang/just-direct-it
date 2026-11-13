const { app, BrowserWindow, ipcMain, dialog, protocol, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');
const { createReadStream } = require('node:fs');
const { Readable } = require('node:stream');
const core = require('./core.cjs');
const models = require('./models.cjs');
const media = require('./media.cjs');
const engines = require('./engines.cjs');
const { executable, run } = require('./process.cjs');
const { Updater } = require('./updater.cjs');

protocol.registerSchemesAsPrivileged([{ scheme: 'jdi', privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true, corsEnabled: true } }]);
app.setName('Just Direct it');
if (!app.requestSingleInstanceLock()) app.quit();
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
let win, root, state, catalog, inventory, updater, graphics = [], writeQueue = Promise.resolve(), requestQueue = Promise.resolve(), closing = false, installingUpdate = false, lastInteraction = Date.now(), activeRequests = 0;
const jobs = new Map();
const defaultProject = () => ({ name: 'Untitled film', clips: [], captions: [], transition: 'cut', look: 'natural', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true });
async function atomic(file, value) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try { await fs.writeFile(temp, JSON.stringify(value), { flag: 'wx', mode: 0o600 }); await fs.rename(temp, file); }
  finally { await fs.rm(temp, { force: true }); }
}
function save() {
  const snapshot = structuredClone(state);
  const operation = writeQueue.then(() => atomic(path.join(root, 'studio.json'), snapshot));
  writeQueue = operation.catch(() => {});
  return operation;
}
async function scan() { inventory = await models.inventory(catalog, state.settings.modelFolders, core.hardware()); return inventory; }
const publicAsset = a => ({ ...a, url: `jdi://media/${a.id}` });
function job(type, work) {
  if ([...jobs.values()].some(j => j.status === 'running')) throw new Error('Another operation is running. Wait or cancel it before starting a new one.');
  const id = randomUUID(), controller = new AbortController();
  const j = { id, type, status: 'running', message: 'Starting…', percent: 0, controller };
  jobs.set(id, j);
  const progress = p => Object.assign(j, p);
  j.promise = Promise.resolve().then(() => work(controller.signal, progress)).then(result => { j.result = result; j.status = 'complete'; j.percent = 100; j.message = 'Complete'; }).catch(e => { j.status = controller.signal.aborted ? 'cancelled' : 'error'; j.message = controller.signal.aborted ? 'Cancelled. An external engine may still be finishing its current request.' : e.message; });
  if (jobs.size > 40) { const oldest = [...jobs.values()].find(j => j.status !== 'running'); if (oldest) jobs.delete(oldest.id); }
  return { jobId: id };
}
async function choose(properties, filters) {
  const result = await dialog.showOpenDialog(win, { properties, filters });
  return result.canceled ? [] : result.filePaths;
}
async function bootstrap() {
  await scan();
  let engine; try { engine = await engines.drawStatus(state.settings.drawEndpoint); } catch (e) { engine = { connected: false, error: e.message }; }
  const disk = await fs.statfs(root);
  return { project: state.project, assets: state.assets.map(publicAsset), hardware: { ...core.hardware(), graphics, diskFreeGB: Math.floor(disk.bavail * disk.bsize / 1024 ** 3) }, settings: state.settings, engine, tools: Object.fromEntries(['ffmpeg', 'ffprobe', 'draw-things-cli', 'whisper-cli', 'opencode'].map(n => [n, Boolean(executable(n))])), catalog: { count: catalog.models.length, updated: catalog.updated }, recommendations: ['image', 'video', 'enhance'].flatMap(kind => core.recommend(inventory.models, core.hardware(), inventory.sizes, kind)), installedCount: inventory.models.filter(m => m.installed).length };
}
async function invoke(action, data = {}) {
  switch (action) {
    case 'bootstrap': return bootstrap();
    case 'heartbeat': lastInteraction = Date.now(); return true;
    case 'updateStatus': return updater ? { ...updater.state, creator: 'Stefano Roman' } : { status: 'starting', version: app.getVersion(), creator: 'Stefano Roman' };
    case 'checkUpdate': return updater.check();
    case 'installUpdate': await finishClose(true); return true;
    case 'jobs': return [...jobs.values()].map(({ controller, promise, ...j }) => j);
    case 'cancel': { const j = jobs.get(data.id); if (j?.status === 'running') j.controller.abort(); return true; }
    case 'saveProject': { const p = core.validateProject(data, state.assets); state.project = p; await save(); return p; }
    case 'newProject': { state.project = defaultProject(); await save(); return state.project; }
    case 'saveCopy': {
      const p = core.validateProject(data, state.assets);
      const file = path.join(root, 'projects', `${Date.now()}-${randomUUID()}.json`);
      await fs.writeFile(file, JSON.stringify(p, null, 2), { flag: 'wx' }); return { path: file };
    }
    case 'listProjects': {
      const files = await fs.readdir(path.join(root, 'projects'));
      return Promise.all(files.filter(f => f.endsWith('.json')).sort().reverse().map(async f => ({ id: f, name: JSON.parse(await fs.readFile(path.join(root, 'projects', f), 'utf8')).name })));
    }
    case 'loadProject': { const p = JSON.parse(await fs.readFile(path.join(root, 'projects', core.filename(data.id)), 'utf8')); state.project = core.validateProject(p, state.assets); await save(); return state.project; }
    case 'import': {
      const paths = await choose(['openFile', 'multiSelections'], [{ name: 'Media', extensions: ['mp4', 'mov', 'mkv', 'webm', 'm4v', 'png', 'jpg', 'jpeg', 'webp', 'bmp', 'wav', 'mp3', 'm4a', 'aac', 'flac', 'ogg'] }]);
      if (!paths.length) return { cancelled: true };
      return job('Import media', async (signal, progress) => {
        const imported = [];
        for (const [i, file] of paths.entries()) { signal.throwIfAborted(); progress({ message: `Importing ${path.basename(file)}`, percent: i / paths.length * 100 }); const a = await media.importAsset(file, path.join(root, 'media')); state.assets.push(a); imported.push(a); await save(); }
        return imported.map(publicAsset);
      });
    }
    case 'models': { await scan(); return { ...inventory, updated: catalog.updated }; }
    case 'routeModels': {
      await scan();
      const prompt = core.text(data.prompt), intent = ['image', 'video', 'enhance'].includes(data.kind) ? data.kind : /video|film|walking|camera move|animate/i.test(prompt) ? 'video' : 'image';
      let candidates = core.recommend(inventory.models, core.hardware(), inventory.sizes, intent);
      if (intent === 'image' && /text|poster|letter|typography/i.test(prompt)) {
        const textModels = inventory.models.filter(m => m.kind === 'image' && /qwen.?image/i.test(m.name));
        candidates = [...core.recommend(textModels, core.hardware(), inventory.sizes, 'image'), ...candidates].filter((m, i, a) => a.findIndex(x => x.file === m.file) === i).slice(0, 3);
      }
      return { intent, candidates, reason: intent === 'video' ? 'Video family selected; this alpha executes LTX-2.3 distilled through the official CLI only.' : 'Prioritizes complete local weights and estimated memory fit; typography requests prefer Qwen Image. This is a rules-based route, not a benchmark.' };
    }
    case 'refreshCatalog': return job('Refresh model catalog', async (_signal, progress) => { progress({ message: 'Fetching official model metadata; no weights are downloaded', percent: 10 }); const next = await models.refreshCatalog(); await atomic(path.join(root, 'catalog.json'), next); catalog = next; await scan(); return { count: catalog.models.length, updated: catalog.updated }; });
    case 'addModelFolder': {
      const [folder] = await choose(['openDirectory']);
      if (folder && !state.settings.modelFolders.includes(folder)) { state.settings.modelFolders.push(folder); await save(); }
      return state.settings;
    }
    case 'chooseDownloadFolder': {
      const [folder] = await choose(['openDirectory', 'createDirectory']);
      if (folder) { state.settings.downloadFolder = folder; if (!state.settings.modelFolders.includes(folder)) state.settings.modelFolders.push(folder); await save(); }
      return state.settings;
    }
    case 'prepareDownload': {
      const m = catalog.models.find(m => m.file === data.file); if (!m) throw new Error('Model is not in the current catalog.');
      await scan();
      const files = core.dependencies(m).filter(f => !inventory.files.some(x => x.file === f && x.bytes > 0));
      const missingHash = files.filter(f => !/^[a-f0-9]{64}$/.test(catalog.hashes[f] || ''));
      if (missingHash.length) throw new Error(`No published checksum for ${missingHash.join(', ')}. Download through the original engine or use a verified Hugging Face file instead.`);
      const sizes = {};
      await Promise.all(files.map(async file => {
        if (catalog.sizes[file]) sizes[file] = catalog.sizes[file];
        else { const r = await fetch(`https://static.libnnc.org/${encodeURIComponent(file)}`, { method: 'HEAD', signal: AbortSignal.timeout(10000) }); const n = Number(r.headers.get('content-length')); if (!r.ok || !Number.isSafeInteger(n) || n <= 0) throw new Error(`Cannot verify download size for ${file}.`); sizes[file] = n; }
      }));
      return { name: m.name, files, sizes, bytes: Object.values(sizes).reduce((a, b) => a + b, 0), unknownSize: false, folder: state.settings.downloadFolder, note: m.note || 'Review the model author’s license before use.' };
    }
    case 'download': {
      if (data.confirm !== true) throw new Error('Confirm download size, destination and model license first.');
      const plan = await invoke('prepareDownload', { file: data.file });
      const folder = state.settings.downloadFolder;
      await fs.mkdir(folder, { recursive: true });
      const disk = await fs.statfs(folder);
      if (plan.bytes && disk.bavail * disk.bsize < plan.bytes + 2 * 1024 ** 3) throw new Error('Not enough free disk space (including a 2 GB reserve).');
      return job('Download model', async (signal, progress) => {
        for (const [i, file] of plan.files.entries()) {
          await models.downloadFile({ url: `https://static.libnnc.org/${encodeURIComponent(file)}`, destination: path.join(folder, file), sha256: catalog.hashes[file], size: plan.sizes[file], signal, progress: (bytes, total) => progress({ message: `${file} · ${i + 1}/${plan.files.length}`, percent: (i + bytes / total) / plan.files.length * 100, bytes, total }) });
        }
        await scan(); return { files: plan.files, folder, note: 'Weights downloaded and SHA-256 verified. A compatible engine and model registration are still required.' };
      });
    }
    case 'searchHuggingFace': {
      const q = core.text(data.query, 120);
      const j = await models.json(`https://huggingface.co/api/models?search=${encodeURIComponent(q)}&limit=20&sort=downloads&direction=-1`);
      return j.map(m => ({ id: m.id, downloads: m.downloads, pipeline: m.pipeline_tag, gated: m.gated }));
    }
    case 'huggingFaceFiles': {
      const repo = core.text(data.repo, 200); if (!/^[\w.-]+\/[\w.-]+$/.test(repo)) throw new Error('Use an owner/repository model ID.');
      const j = await models.json(`https://huggingface.co/api/models/${repo}/tree/main?recursive=true&expand=false&limit=100`);
      return j.filter(f => /\.(safetensors|gguf)$/i.test(f.path) && /^[a-f0-9]{64}$/.test(f.lfs?.oid || '') && Number.isSafeInteger(f.size) && f.size > 0).map(f => ({ repo, file: f.path, size: f.size, sha256: f.lfs.oid, note: 'Storage only. File format does not establish engine compatibility; full pipelines may require more files.' }));
    }
    case 'downloadHuggingFace': {
      if (data.confirm !== true) throw new Error('Confirm the file download and license.');
      const files = await invoke('huggingFaceFiles', { repo: data.repo });
      const f = files.find(f => f.file === data.file); if (!f) throw new Error('Choose a published model weight with an LFS checksum.');
      const folder = state.settings.downloadFolder;
      await fs.mkdir(folder, { recursive: true });
      const disk = await fs.statfs(folder);
      if (disk.bavail * disk.bsize < f.size + 2 * 1024 ** 3) throw new Error('Not enough free disk space.');
      return job('Download Hugging Face weight', async (signal, progress) => {
        const dest = path.join(folder, core.filename(path.basename(f.file)));
        await models.downloadFile({ url: `https://huggingface.co/${f.repo}/resolve/main/${f.file.split('/').map(encodeURIComponent).join('/')}`, destination: dest, sha256: f.sha256, size: f.size, signal, progress: (bytes, total) => progress({ message: f.file, percent: bytes / total * 100, bytes, total }) });
        return { path: dest, note: f.note };
      });
    }
    case 'onlineModels': return engines.onlineModels();
    case 'localDirectors': return engines.localDirectors();
    case 'direct': {
      const project = core.validateProject(data.project, state.assets);
      return job('Director plan', async signal => engines.direct({ prompt: data.prompt, project, assets: state.assets, model: data.model, cloudConsent: data.cloudConsent, signal }));
    }
    case 'generate': {
      await scan(); const m = inventory.models.find(m => m.file === data.model); if (!m) throw new Error('Choose a known local model.');
      const folders = state.settings.modelFolders;
      const folder = folders.find(f => inventory.files.some(a => a.file === m.file && a.path === path.join(f, m.file)));
      if (m.kind === 'video' && !core.dependencies(m).every(file => inventory.files.some(a => a.file === file && a.path === path.join(folder, file)))) throw new Error('The CLI requires this model and all dependencies together in one selected model folder. No files were moved.');
      return job('Generate media', async (signal, progress) => {
        const outputs = await engines.generate({ ...data, model: m, endpoint: state.settings.drawEndpoint, mediaDir: path.join(root, 'media'), scratchDir: path.join(root, 'scratch'), signal, progress, cliModelsDir: folder });
        state.assets.push(...outputs); await save(); return outputs.map(publicAsset);
      });
    }
    case 'settings': {
      const endpoint = engines.localEndpoint(core.text(data.drawEndpoint, 100));
      state.settings.drawEndpoint = endpoint; await save(); return bootstrap();
    }
    case 'chooseWhisperModel': {
      const [file] = await choose(['openFile'], [{ name: 'Whisper model', extensions: ['bin'] }]);
      if (file) { state.settings.whisperModel = file; await save(); } return state.settings;
    }
    case 'importCaptions': {
      const [file] = await choose(['openFile'], [{ name: 'SubRip subtitles', extensions: ['srt'] }]);
      if (!file) return null;
      if ((await fs.stat(file)).size > 2 * 1024 ** 2) throw new Error('Subtitle file is too large.');
      return core.parseSrt(await fs.readFile(file, 'utf8'));
    }
    case 'transcribe': {
      const p = core.validateProject(data.project, state.assets);
      if (!p.clips.length) throw new Error('Add footage to the timeline first.');
      if (!executable('whisper-cli') || !state.settings.whisperModel) throw new Error('Offline auto captions need whisper-cli and a whisper.cpp model. Configure them in Engine settings.');
      return job('Auto captions', async (signal, progress) => {
        const staging = await fs.mkdtemp(path.join(root, 'scratch', 'transcribe-'));
        try {
          progress({ message: 'Building the edited speech track', percent: 5 });
          const render = await media.exportProject({ project: { ...p, captions: [], musicId: null }, assets: state.assets, mediaDir: path.join(root, 'media'), outputDir: staging, scratchDir: staging, resolution: 720, signal, progress });
          progress({ message: 'Recognizing speech locally; review the transcript', percent: 80 });
          return await engines.transcribe({ file: render.path, whisperModel: state.settings.whisperModel, scratchDir: staging, signal });
        } finally { await fs.rm(staging, { recursive: true, force: true }); }
      });
    }
    case 'export': {
      const p = core.validateProject(data.project, state.assets);
      if (!p.clips.length) throw new Error('Add media to the timeline first.');
      const [folder] = await choose(['openDirectory', 'createDirectory']); if (!folder) return { cancelled: true };
      return job('Export film', async (signal, progress) => media.exportProject({ project: p, assets: state.assets, mediaDir: path.join(root, 'media'), outputDir: folder, scratchDir: path.join(root, 'scratch'), resolution: data.resolution, burnCaptions: data.burnCaptions !== false, signal, progress }));
    }
    case 'quality': {
      const a = state.assets.find(a => a.id === data.id); if (!a) throw new Error('Choose an asset.');
      return job('Technical quality check', signal => media.qualityCheck(path.join(root, 'media', a.file), signal));
    }
    case 'reveal': { const a = state.assets.find(a => a.id === data.id); if (!a) throw new Error('Choose an asset.'); shell.showItemInFolder(path.join(root, 'media', a.file)); return true; }
    case 'revealExport': {
      const j = jobs.get(data.id); if (!j?.result?.path || j.type !== 'Export film') throw new Error('Export is not available.');
      shell.showItemInFolder(j.result.path); return true;
    }
    case 'openLink': {
      const u = new URL(data.url); if (u.protocol !== 'https:' || !['huggingface.co', 'github.com', 'drawthings.ai', 'opencode.ai'].includes(u.hostname) || u.username || u.password) throw new Error('This link is not allowed.');
      await shell.openExternal(u.href); return true;
    }
    default: throw new Error('Unknown operation.');
  }
}

app.whenReady().then(async () => {
  root = process.env.JDI_DATA_DIR || (app.isPackaged ? path.join(app.getPath('userData'), 'studio') : path.join(__dirname, '..', 'workspace'));
  for (const d of ['', 'media', 'models', 'scratch', 'projects']) await fs.mkdir(path.join(root, d), { recursive: true });
  if (process.platform === 'darwin') {
    try { const j = JSON.parse((await run('/usr/sbin/system_profiler', ['SPDisplaysDataType', '-json'], { timeout: 15000 })).stdout); graphics = (j.SPDisplaysDataType || []).map(g => ({ name: g.sppci_model, cores: g.sppci_cores || null, metal: g.spdisplays_metal || null })); } catch { /* GPU inventory is optional; CPU and physical RAM remain observable. */ }
  }
  try { state = JSON.parse(await fs.readFile(path.join(root, 'studio.json'), 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') throw new Error('Saved studio data could not be read. It has not been replaced.'); }
  if (!state) {
    const drawFolder = path.join(os.homedir(), 'Library/Containers/com.liuliu.draw-things/Data/Documents/Models');
    state = { assets: [], project: defaultProject(), settings: { drawEndpoint: 'http://127.0.0.1:7860', modelFolders: [path.join(root, 'models'), ...(process.platform === 'darwin' ? [drawFolder] : [])], downloadFolder: path.join(root, 'models'), whisperModel: null } };
  }
  try { catalog = JSON.parse(await fs.readFile(path.join(root, 'catalog.json'), 'utf8')); }
  catch (e) { if (e.code !== 'ENOENT') throw new Error('Saved model catalog is corrupt; it was not overwritten.'); catalog = require('../assets/catalog.json'); }
  await save();
  protocol.handle('jdi', async request => {
    const u = new URL(request.url);
    const a = state.assets.find(a => a.id === u.pathname.slice(1));
    if (u.hostname !== 'media' || !a) return new Response('Not found', { status: 404 });
    const file = path.join(root, 'media', core.filename(a.file));
    const stat = await fs.stat(file), range = request.headers.get('range');
    const mime = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.m4v': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac', '.ogg': 'audio/ogg' }[path.extname(file)] || 'application/octet-stream';
    const headers = { 'Access-Control-Allow-Origin': 'file://', 'Accept-Ranges': 'bytes', 'Content-Type': mime };
    let start = 0, end = stat.size - 1, status = 200;
    if (range) {
      const m = range.match(/^bytes=(\d*)-(\d*)$/);
      if (!m || (!m[1] && !m[2])) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${stat.size}` } });
      start = m[1] ? Number(m[1]) : Math.max(0, stat.size - Number(m[2])); end = m[1] && m[2] ? Math.min(Number(m[2]), end) : end;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= stat.size) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${stat.size}` } });
      status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`;
    }
    headers['Content-Length'] = String(end - start + 1);
    return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file, { start, end })), { status, headers });
  });
  const documentURL = pathToFileURL(path.join(__dirname, '..', 'dist/index.html')).href;
  ipcMain.handle('studio', async (event, action, data) => {
    try {
      if (event.sender !== win?.webContents || event.senderFrame !== win.webContents.mainFrame || event.senderFrame.url !== documentURL) throw new Error('Untrusted application frame.');
      if (typeof action !== 'string' || JSON.stringify(data || {}).length > 2 * 1024 ** 2) throw new Error('Invalid request.');
      // shortcut: serialize requests for this single-user JSON workspace; use a database for collaborative editing.
      if (['jobs', 'cancel', 'heartbeat', 'updateStatus', 'installUpdate'].includes(action)) return { ok: true, data: await invoke(action, data) };
      if (installingUpdate) throw new Error('An update is being installed. Your work is being saved first.');
      activeRequests++;
      const operation = requestQueue.then(() => invoke(action, data)).finally(() => { activeRequests--; });
      requestQueue = operation.catch(() => {});
      return { ok: true, data: await operation };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  win = new BrowserWindow({ width: 1512, height: 1000, minWidth: 390, minHeight: 640, title: 'Just Direct it', backgroundColor: '#141517', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => { if (url !== documentURL) e.preventDefault(); });
  win.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  win.on('close', e => {
    if (closing) return;
    e.preventDefault();
    if ([...jobs.values()].some(j => j.status === 'running')) {
      dialog.showMessageBox(win, { type: 'warning', buttons: ['Keep working', 'Cancel work & quit'], defaultId: 0, cancelId: 0, message: 'Work is still running', detail: 'Quitting cancels downloads and renders. A request already sent to Draw Things or a cloud provider may continue there.' }).then(async ({ response }) => { if (response === 1) { for (const j of jobs.values()) j.controller.abort(); await Promise.allSettled([...jobs.values()].map(j => j.promise)); await finishClose(); } });
    } else finishClose(Boolean(updater?.pending));
  });
  updater = new Updater(app, () => !closing && !installingUpdate && activeRequests === 0 && ![...jobs.values()].some(j => j.status === 'running') && Date.now() - lastInteraction >= 60000,
    () => finishClose(true));
  await updater.start();
  await win.loadURL(documentURL);
  if (Date.now() - new Date(catalog.updated).getTime() > 24 * 3600 * 1000) {
    job('Refresh model catalog', async (_signal, progress) => {
      progress({ message: 'Checking model metadata updates; no weights are downloaded', percent: 10 });
      const next = await models.refreshCatalog(); await atomic(path.join(root, 'catalog.json'), next); catalog = next; await scan();
      return { count: catalog.models.length, updated: catalog.updated };
    });
  }
}).catch(e => { dialog.showErrorBox('Just Direct it could not start', e.message); app.quit(); });
async function finishClose(update = false) {
  if (closing || installingUpdate) return;
  if (update && !updater?.pending) throw new Error('No verified application update is ready.');
  if ([...jobs.values()].some(j => j.status === 'running')) throw new Error('Finish or cancel active work before installing an update.');
  try {
    await win.webContents.executeJavaScript('document.querySelector("#app").inert = true; window.__jdiFlush?.()'); await requestQueue; await writeQueue;
    if (update && updater?.pending) { installingUpdate = true; await updater.prepareInstall(); }
    updater?.stop(); closing = true; win.destroy(); app.quit();
  } catch (e) { installingUpdate = false; await win.webContents.executeJavaScript('document.querySelector("#app").inert = false').catch(() => {}); if (updater) { updater.retryAfter = Date.now() + 3600000; updater.emit('error', e.message); } dialog.showErrorBox('Could not finish safely', `${e.message}\nThe app is staying open to protect your work.`); }
}
app.on('window-all-closed', () => app.quit());
