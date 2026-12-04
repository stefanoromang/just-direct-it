const { app, BrowserWindow, ipcMain, dialog, protocol, shell } = require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { randomUUID } = require('node:crypto');
const { createReadStream } = require('node:fs');
const { Readable } = require('node:stream');
const core = require('./core.cjs');
const media = require('./media.cjs');
const captions = require('./captions.cjs');
const { executable } = require('./process.cjs');
const { Updater } = require('./updater.cjs');
const { loadEditor } = require('./window.cjs');

protocol.registerSchemesAsPrivileged([{ scheme: 'jdi', privileges: { standard: true, secure: true, stream: true, supportFetchAPI: true, corsEnabled: true } }]);
app.setName('Just Direct it');
if (!app.requestSingleInstanceLock()) app.quit();
let win, root, state, updater, writeQueue = Promise.resolve(), requestQueue = Promise.resolve(), closing = false, installingUpdate = false, lastInteraction = Date.now(), activeRequests = 0;
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } });
const jobs = new Map();
const defaultProject = () => core.validateProject({ name: 'Untitled film', clips: [], captions: [], transition: 'cut', look: 'natural', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true }, []);
async function atomic(file, value) {
  const temp = `${file}.${randomUUID()}.tmp`;
  try { await fs.writeFile(temp, JSON.stringify(value), { flag: 'wx', mode: 0o600 }); await fs.rename(temp, file); }
  finally { await fs.rm(temp, { force: true }); }
}
function save() {
  const snapshot = structuredClone(state), operation = writeQueue.then(() => atomic(path.join(root, 'studio.json'), snapshot));
  writeQueue = operation.catch(() => {}); return operation;
}
const publicAsset = a => { const { generation, ...asset } = a; return { ...asset, url: `jdi://media/${a.id}`, ...(a.thumbnail ? {thumbnailUrl:`jdi://thumbnail/${a.id}`} : {}) }; };
function job(type, work) {
  if ([...jobs.values()].some(j => j.status === 'running')) throw new Error('Another operation is running. Wait or cancel it before starting a new one.');
  const id = randomUUID(), controller = new AbortController(), j = { id, type, status: 'running', message: 'Starting…', percent: 0, controller };
  jobs.set(id, j);
  j.promise = Promise.resolve().then(() => work(controller.signal, p => Object.assign(j, p))).then(result => { Object.assign(j, { result, status: 'complete', percent: 100, message: 'Complete' }); }).catch(e => { j.status = controller.signal.aborted ? 'cancelled' : 'error'; j.message = controller.signal.aborted ? 'Cancelled. Your source files were not changed.' : e.message; });
  if (jobs.size > 40) { const oldest = [...jobs.values()].find(j => j.status !== 'running'); if (oldest) jobs.delete(oldest.id); }
  return { jobId: id };
}
async function choose(properties, filters) { const r = await dialog.showOpenDialog(win, { properties, filters }); return r.canceled ? [] : r.filePaths; }
async function bootstrap() {
  const disk = await fs.statfs(root);
  return { project: state.project, assets: state.assets.map(publicAsset), hardware: { ...core.hardware(), diskFreeGB: Math.floor(disk.bavail * disk.bsize / 1024 ** 3) }, captionsReady: captions.ready(), tools: Object.fromEntries(['ffmpeg', 'ffprobe'].map(n => [n, Boolean(executable(n))])), version: app.getVersion() };
}
async function invoke(action, data = {}) {
  switch (action) {
    case 'bootstrap': return bootstrap();
    case 'heartbeat': lastInteraction = Date.now(); return true;
    case 'updateStatus': return updater ? { ...updater.state, creator: 'Stefano Roman Gunness' } : { status: 'starting', version: app.getVersion(), creator: 'Stefano Roman Gunness' };
    case 'checkUpdate': return updater.check();
    case 'installUpdate': await finishClose(true); return true;
    case 'jobs': return [...jobs.values()].map(({ controller, promise, ...j }) => j);
    case 'cancel': { const j = jobs.get(data.id); if (j?.status === 'running') j.controller.abort(); return true; }
    case 'saveProject': { state.project = core.validateProject(data, state.assets); await save(); return state.project; }
    case 'newProject': state.project = defaultProject(); await save(); return state.project;
    case 'saveCopy': { const file = path.join(root, 'projects', `${Date.now()}-${randomUUID()}.json`); await fs.writeFile(file, JSON.stringify(core.validateProject(data, state.assets), null, 2), { flag: 'wx' }); return { path: file }; }
    case 'listProjects': { const files = await fs.readdir(path.join(root, 'projects')); return Promise.all(files.filter(f => f.endsWith('.json')).sort().reverse().map(async f => ({ id: f, name: JSON.parse(await fs.readFile(path.join(root, 'projects', f), 'utf8')).name }))); }
    case 'loadProject': { const p = JSON.parse(await fs.readFile(path.join(root, 'projects', core.filename(data.id)), 'utf8')); state.project = core.validateProject(p, state.assets); await save(); return state.project; }
    case 'import': {
      const paths = await choose(['openFile', 'multiSelections'], [{ name: 'Video, photo or audio', extensions: ['mp4', 'mov', 'mkv', 'webm', 'm4v', 'png', 'jpg', 'jpeg', 'webp', 'bmp', 'wav', 'mp3', 'm4a', 'aac', 'flac', 'ogg'] }]);
      if (!paths.length) return { cancelled: true };
      return job('Import media', async (signal, progress) => {
        const imported = [];
        for (const [i, file] of paths.entries()) { signal.throwIfAborted(); progress({ message: `Adding ${path.basename(file)}`, percent: i / paths.length * 100 }); const a = await media.importAsset(file, path.join(root, 'media')); state.assets.push(a); imported.push(a); await save(); }
        return imported.map(publicAsset);
      });
    }
    case 'importCaptions': {
      const [file] = await choose(['openFile'], [{ name: 'SubRip subtitles', extensions: ['srt'] }]); if (!file) return null;
      if ((await fs.stat(file)).size > 2 * 1024 ** 2) throw new Error('Subtitle file is too large.'); return core.parseSrt(await fs.readFile(file, 'utf8'));
    }
    case 'exportCaptions': {
      const p = core.validateProject(data.project, state.assets); if (!p.captions.length) throw new Error('Add captions first.');
      const [folder] = await choose(['openDirectory', 'createDirectory']); if (!folder) return null;
      const format = data.format === 'vtt' ? 'vtt' : data.format === 'txt' ? 'txt' : 'srt', file = path.join(folder, `Captions-${Date.now()}-${randomUUID().slice(0, 6)}.${format}`);
      const body = format === 'txt' ? p.captions.map(c => c.text).join('\n') : format === 'vtt' ? 'WEBVTT\n\n' + core.srt(p.captions).replace(/(\d\d:\d\d:\d\d),(\d{3})/g, '$1.$2') : core.srt(p.captions);
      await fs.writeFile(file, body, { flag: 'wx' }); return { path: file };
    }
    case 'silences': { const p = core.validateProject(data.project, state.assets), c = p.clips.find(c => c.id === data.id), a = state.assets.find(a => a.id === c?.assetId); if (!a?.hasAudio || c.mute) throw new Error('Choose a scene with audible speech.'); return job('Find long pauses', signal => media.detectSilences(path.join(root, 'media', a.file), c, signal)); }
    case 'transcribe': {
      const p = core.validateProject(data.project, state.assets), source = data.sourceId ? state.assets.find(a => a.id === data.sourceId && a.hasAudio) : null;
      if (data.sourceId && !source) throw new Error('Choose an audio source that exists in this project.');
      if (!p.clips.length && !source) throw new Error('Add scenes, or select an imported audio file as the caption source.');
      if (!source && !data.useSoundtrack && !p.clips.some(c => !c.mute && state.assets.find(a => a.id === c.assetId)?.hasAudio)) throw new Error('These scenes have no audible audio. Choose an imported audio file or voiceover track to caption.');
      if (!captions.ready()) throw new Error('Built-in captions are missing. Install a complete Just Direct it release; no model setup is needed.');
      return job('Auto captions', async (signal, progress) => {
        const staging = await fs.mkdtemp(path.join(root, 'scratch', 'transcribe-'));
        try {
          const file = source ? path.join(root, 'media', source.file) : await media.renderSpeech({ project: p, assets: state.assets, mediaDir: path.join(root, 'media'), directory: staging, signal, progress, useSoundtrack: data.useSoundtrack === true });
          progress({ message: 'Making captions on your computer · no audio upload', percent: 50 });
          return await captions.transcribe({ file, scratchDir: staging, signal, language: data.language || 'auto' });
        } finally { await fs.rm(staging, { recursive: true, force: true }); }
      });
    }
    case 'export': {
      const p = core.validateProject(data.project, state.assets); if (!p.clips.length) throw new Error('Add media to the movie first.');
      const [folder] = await choose(['openDirectory', 'createDirectory']); if (!folder) return { cancelled: true };
      return job('Export film', (signal, progress) => media.exportProject({ project: p, assets: state.assets, mediaDir: path.join(root, 'media'), outputDir: folder, scratchDir: path.join(root, 'scratch'), resolution: data.resolution, fps: data.fps || 30, quality: data.quality || 'balanced', format: data.format, burnCaptions: data.burnCaptions !== false, signal, progress }));
    }
    case 'quality': { const a = state.assets.find(a => a.id === data.id); if (!a) throw new Error('Choose a source.'); return job('Technical quality check', signal => media.qualityCheck(path.join(root, 'media', a.file), signal)); }
    case 'saveFrame': {
      const p=core.validateProject(data.project,state.assets),c=p.clips.find(c=>c.id===data.id),a=state.assets.find(a=>a.id===c?.assetId);
      if(!a)throw new Error('Choose a scene first.');
      const offset=core.number(data.offset,0,media.outputDuration(c),'Frame position');
      const [folder]=await choose(['openDirectory','createDirectory']);if(!folder)return{cancelled:true};
      return job('Save still frame',signal=>media.saveFrame({asset:a,clip:c,offset,mediaDir:path.join(root,'media'),outputDir:folder,signal}));
    }
    case 'exportAudio': {
      const p=core.validateProject(data.project,state.assets);if(!p.clips.length)throw new Error('Add scenes first.');
      const [folder]=await choose(['openDirectory','createDirectory']);if(!folder)return{cancelled:true};
      return job('Export movie audio',(signal,progress)=>media.exportAudio({project:p,assets:state.assets,mediaDir:path.join(root,'media'),outputDir:folder,scratchDir:path.join(root,'scratch'),signal,progress}));
    }
    case 'reveal': { const a = state.assets.find(a => a.id === data.id); if (!a) throw new Error('Choose a source.'); shell.showItemInFolder(path.join(root, 'media', a.file)); return true; }
    case 'revealExport': { const j = jobs.get(data.id); if (!j?.result?.path || !['Export film','Export movie audio','Save still frame'].includes(j.type)) throw new Error('Export is not available.'); shell.showItemInFolder(j.result.path); return true; }
    default: throw new Error('Unknown video-editor operation.');
  }
}

app.whenReady().then(async () => {
  root = process.env.JDI_DATA_DIR || (app.isPackaged ? path.join(app.getPath('userData'), 'studio') : path.join(__dirname, '..', 'workspace'));
  for (const d of ['', 'media', 'scratch', 'projects']) await fs.mkdir(path.join(root, d), { recursive: true });
  try { state = JSON.parse(await fs.readFile(path.join(root, 'studio.json'), 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw new Error('Saved projects could not be read. Nothing was replaced.'); }
  if (!state) state = { assets: [], project: defaultProject() };
  if (state.project.schemaVersion !== 2 || state.settings) {
    await fs.writeFile(path.join(root, `studio-before-editor-${Date.now()}.json`), JSON.stringify(state), { flag: 'wx', mode: 0o600 });
    state = { assets: state.assets, project: core.validateProject(state.project, state.assets) };
  }
  await save();
  protocol.handle('jdi', async request => {
    const u = new URL(request.url), a = state.assets.find(a => a.id === u.pathname.slice(1)); if (!['media','thumbnail'].includes(u.hostname) || !a || (u.hostname === 'thumbnail' && !a.thumbnail)) return new Response('Not found', { status: 404 });
    const file = path.join(root, 'media', core.filename(u.hostname === 'thumbnail' ? a.thumbnail : a.file)), stat = await fs.stat(file), range = request.headers.get('range');
    const mime = { '.mp4': 'video/mp4', '.mov': 'video/quicktime', '.webm': 'video/webm', '.mkv': 'video/x-matroska', '.m4v': 'video/mp4', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.bmp': 'image/bmp', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.m4a': 'audio/mp4', '.aac': 'audio/aac', '.flac': 'audio/flac', '.ogg': 'audio/ogg' }[path.extname(file)] || 'application/octet-stream';
    const headers = { 'Access-Control-Allow-Origin': 'file://', 'Accept-Ranges': 'bytes', 'Content-Type': mime }; let start = 0, end = stat.size - 1, status = 200;
    if (range) { const m = range.match(/^bytes=(\d*)-(\d*)$/); if (!m || (!m[1] && !m[2])) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${stat.size}` } }); start = m[1] ? Number(m[1]) : Math.max(0, stat.size - Number(m[2])); end = m[1] && m[2] ? Math.min(Number(m[2]), end) : end; if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end || start >= stat.size) return new Response(null, { status: 416, headers: { ...headers, 'Content-Range': `bytes */${stat.size}` } }); status = 206; headers['Content-Range'] = `bytes ${start}-${end}/${stat.size}`; }
    headers['Content-Length'] = String(end - start + 1); return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file, { start, end })), { status, headers });
  });
  const documentURL = pathToFileURL(path.join(__dirname, '..', 'dist/index.html')).href;
  ipcMain.handle('studio', async (event, action, data) => {
    try {
      if (event.sender !== win?.webContents || event.senderFrame !== win.webContents.mainFrame || event.senderFrame.url !== documentURL) throw new Error('Untrusted application frame.');
      if (typeof action !== 'string' || JSON.stringify(data || {}).length > 2 * 1024 ** 2) throw new Error('Invalid request.');
      if (['jobs', 'cancel', 'heartbeat', 'updateStatus', 'installUpdate'].includes(action)) return { ok: true, data: await invoke(action, data) };
      if (installingUpdate) throw new Error('The app is saving before an update.');
      activeRequests++; const operation = requestQueue.then(() => invoke(action, data)).finally(() => { activeRequests--; }); requestQueue = operation.catch(() => {}); return { ok: true, data: await operation };
    } catch (e) { return { ok: false, error: e.message }; }
  });
  win = new BrowserWindow({ width: 1512, height: 1000, minWidth: 390, minHeight: 640, title: 'Just Direct it', backgroundColor: '#141517', autoHideMenuBar: true, webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true, webSecurity: true } });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' })); win.webContents.on('will-navigate', (e, url) => { if (url !== documentURL) e.preventDefault(); }); win.webContents.session.setPermissionRequestHandler((_wc, _permission, callback) => callback(false));
  win.on('close', e => { if (closing) return; e.preventDefault(); if ([...jobs.values()].some(j => j.status === 'running')) dialog.showMessageBox(win, { type: 'warning', buttons: ['Keep working', 'Cancel work & quit'], defaultId: 0, cancelId: 0, message: 'Work is still running', detail: 'Wait for the export or captions to finish, or cancel it. Your originals stay unchanged.' }).then(async ({ response }) => { if (response === 1) { for (const j of jobs.values()) j.controller.abort(); await Promise.allSettled([...jobs.values()].map(j => j.promise)); await finishClose(); } }); else finishClose(Boolean(updater?.pending)); });
  updater = new Updater(app, () => !closing && !installingUpdate && activeRequests === 0 && ![...jobs.values()].some(j => j.status === 'running') && Date.now() - lastInteraction >= 60000, () => finishClose(true)); await updater.start(); await loadEditor(win, documentURL);
}).catch(e => { dialog.showErrorBox('Just Direct it could not start', e.message); app.quit(); });
async function finishClose(update = false) {
  if (closing || installingUpdate) return;
  if (update && !updater?.pending) throw new Error('No verified update is ready.');
  if ([...jobs.values()].some(j => j.status === 'running')) throw new Error('Finish or cancel active work first.');
  try { await win.webContents.executeJavaScript('document.querySelector("#app").inert = true; window.__jdiFlush?.()'); await requestQueue; await writeQueue; if (update && updater?.pending) { installingUpdate = true; await updater.prepareInstall(); } updater?.stop(); closing = true; win.destroy(); app.quit(); }
  catch (e) { installingUpdate = false; await win.webContents.executeJavaScript('document.querySelector("#app").inert = false').catch(() => {}); if (updater) { updater.retryAfter = Date.now() + 3600000; updater.emit('error', e.message); } dialog.showErrorBox('Could not finish safely', `${e.message}\nThe editor is staying open to protect your work.`); }
}
app.on('window-all-closed', () => app.quit());
