import { createIcons, Aperture, Clapperboard, Boxes, Sparkles, FolderOpen, SlidersHorizontal, ShieldCheck, Save, ArrowUpRight, HardDrive, FolderClosed, Image, Captions, Film, AudioLines, Plus, Trash2, Upload, SkipBack, SkipForward, Play, Pause, LockKeyhole, ArrowUp, RefreshCw, CornerDownRight, Lightbulb, ListChecks, Check, X, ArrowLeft, ArrowRight, Scissors, ScanEye, Cpu, FolderPlus, Search, Globe, Info, ScanLine, Plug, ExternalLink, Folder, FileAudio, Network, Shield, LoaderCircle } from 'lucide';
import './styles.css';
const icons = { Aperture, Clapperboard, Boxes, Sparkles, FolderOpen, SlidersHorizontal, ShieldCheck, Save, ArrowUpRight, HardDrive, FolderClosed, Image, Captions, Film, AudioLines, Plus, Trash2, Upload, SkipBack, SkipForward, Play, Pause, LockKeyhole, ArrowUp, RefreshCw, CornerDownRight, Lightbulb, ListChecks, Check, X, ArrowLeft, ArrowRight, Scissors, ScanEye, Cpu, FolderPlus, Search, Globe, Info, ScanLine, Plug, ExternalLink, Folder, FileAudio, Network, Shield, LoaderCircle };

const $ = (s, root = document) => root.querySelector(s);
const $$ = (s, root = document) => [...root.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const icon = name => `<i data-lucide="${name}" aria-hidden="true"></i>`;
const button = (action, label, name, cls = '', extra = '') => `<button class="${cls}" data-action="${action}" ${extra}>${name ? icon(name) : ''}${label}</button>`;
const emptyProject = () => ({ name: 'Untitled film', clips: [], captions: [], transition: 'cut', look: 'natural', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true });
const desktop = Boolean(window.studio);
let project = emptyProject(), assets = [], boot, modelData, online = [], jobs = [], plan, view = 'studio', tab = 'director', selectedId = null, selectedClip = null, filter = 'all', search = '', playhead = 0, playing = false, lastTime = 0, saveTimer, saves = Promise.resolve(), pollInFlight = false;
let generationKind = 'image', generationPrompt = '', generationModel = '';
const completed = new Set();
let saveState = desktop ? 'Saved on this computer' : 'Desktop app required', saveRevision = 0;
let planBaseline = '', captionBaseline = '';
let previewObserver;
const timelineSignature = () => JSON.stringify({ clips: project.clips, transition: project.transition, ratio: project.ratio, look: project.look, captions: project.captions, musicId: project.musicId, musicVolume: project.musicVolume });
window.__jdiFlush = async () => { clearTimeout(saveTimer); await saves; if (desktop) await api('saveProject', structuredClone(project)); };
const transitions = ['cut', 'fade', 'dissolve', 'wipeleft', 'wiperight', 'slideleft', 'slideright', 'circleopen', 'circleclose', 'fadeblack', 'fadewhite', 'radial', 'smoothleft', 'smoothright', 'pixelize'];
const transitionNames = ['Straight cut', 'Crossfade', 'Dissolve', 'Wipe left', 'Wipe right', 'Slide left', 'Slide right', 'Circle open', 'Circle close', 'Fade black', 'Fade white', 'Radial', 'Smooth left', 'Smooth right', 'Pixelize'];
const looks = ['natural', 'cinematic', 'warm', 'monochrome', 'vivid', 'soft'];
const time = n => `${String(Math.floor(n / 60)).padStart(2, '0')}:${(n % 60).toFixed(1).padStart(4, '0')}`;
const bytes = n => n ? `${(n / 1024 ** 3).toFixed(1)} GB` : 'Size unknown';
const selectedAsset = () => assets.find(a => a.id === selectedId);
const overlap = () => project.transition === 'cut' || project.clips.length < 2 ? 0 : Math.min(0.4, ...project.clips.map(c => c.duration / 3));
const duration = () => project.clips.reduce((n, c) => n + c.duration, 0) - overlap() * Math.max(0, project.clips.length - 1);
function clipAt(t) { let start = 0; for (const c of project.clips) { if (t < start + c.duration) return { clip: c, local: t - start }; start += c.duration - overlap(); } return null; }
async function api(action, data) {
  if (!desktop) throw new Error('Open the desktop app for filesystem, engines and model downloads. This browser view is an interface preview.');
  const r = await window.studio.call(action, data);
  if (!r.ok) throw new Error(r.error);
  return r.data;
}
function glyphs() { createIcons({ icons, attrs: { 'stroke-width': 1.6 } }); }
function toast(message, error = false) {
  const node = $('#notice'); node.textContent = message; node.className = `notice visible ${error ? 'error' : ''}`;
  clearTimeout(node.timer); node.timer = setTimeout(() => node.classList.remove('visible'), error ? 10000 : 6000);
}
function persist() {
  const revision = ++saveRevision;
  saveState = 'Saving…'; $('#save-status').textContent = saveState;
  clearTimeout(saveTimer); saveTimer = setTimeout(() => {
    const snapshot = structuredClone(project);
    saves = saves.catch(() => {}).then(() => api('saveProject', snapshot)).then(() => { if (revision === saveRevision) { saveState = 'Saved on this computer'; $('#save-status').textContent = saveState; } }).catch(e => { saveState = 'Not saved'; $('#save-status').textContent = saveState; toast(e.message, true); });
  }, 350);
}
function modal(title, body) {
  const d = $('#dialog'); d.innerHTML = `<div class="modal-head"><h2>${esc(title)}</h2>${button('close-modal', '', 'x', 'icon-button', 'aria-label="Close dialog"')}</div><div class="modal-body">${body}</div>`; d.showModal(); glyphs();
}
function render() {
  playing = false;
  previewObserver?.disconnect();
  const direction = $('#direction')?.value || '';
  const directorModel = $('#director-model')?.value || 'local';
  const nav = [['studio', 'Studio', 'clapperboard'], ['models', 'Model library', 'boxes'], ['generate', 'Generate', 'sparkles'], ['projects', 'Projects', 'folder-open']];
  $('#app').innerHTML = `
    <a class="skip" href="#main">Skip to workspace</a>
    <aside class="rail"><div class="brand-mark">${icon('aperture')}</div><nav aria-label="Workspace">${nav.map(([id, name, i]) => button(`view:${id}`, `<span>${name}</span>`, i, `rail-button ${view === id ? 'active' : ''}`, `aria-label="${name}" ${view === id ? 'aria-current="page"' : ''}`)).join('')}</nav><div class="rail-bottom">${button('view:settings', '<span>Engines</span>', 'sliders-horizontal', `rail-button ${view === 'settings' ? 'active' : ''}`, 'aria-label="Engine settings"')}<div class="avatar" title="Local workspace">S</div></div></aside>
    <div class="shell"><header class="topbar"><div class="wordmark">Just Direct it<span class="alpha">Alpha</span></div><div class="project-title">${icon('folder-closed')}<input id="project-name" aria-label="Project name" value="${esc(project.name)}" maxlength="100"></div><div class="top-actions"><span class="local-pill">${icon('shield-check')}Local-first</span>${button('save-copy', 'Save copy', 'save', 'secondary')}${button('export', 'Export film', 'arrow-up-right', 'primary')}</div></header>
    ${!desktop ? '<div class="preview-banner">Browser interface preview · launch the Electron app for real editing, models and exports.</div>' : ''}
    <main id="main" class="main">${view === 'studio' ? studio() : view === 'models' ? modelLibrary() : view === 'generate' ? generateView() : view === 'settings' ? settings() : projectView()}</main>
    <footer class="statusbar"><span>${icon('hard-drive')}<span id="save-status">${desktop ? 'Saved on this computer' : 'Desktop app required'}</span></span><span>${boot?.hardware ? `${esc(boot.hardware.cpu)} · ${boot.hardware.memoryGB} GB` : 'Hardware detection available in desktop'}<span class="dot ${boot?.engine?.connected ? 'on' : ''}"></span>${boot?.engine?.connected ? 'Local engine connected' : 'Local engine not connected'}</span><span class="byline">Created by Stefano Roman</span></footer></div>
    <div id="notice" role="status" aria-live="polite" class="notice"></div><dialog id="dialog" aria-label="Studio dialog"></dialog><div id="job-dock" aria-live="polite"></div>`;
  if ($('#direction')) $('#direction').value = direction;
  $('#save-status').textContent = saveState;
  if ($('#director-model') && [...$('#director-model').options].some(o => o.value === directorModel)) $('#director-model').value = directorModel;
  glyphs(); bindFields(); updatePreview(); renderJobs();
  if ($('#preview')) { previewObserver = new ResizeObserver(sizePreview); previewObserver.observe($('.preview-ground')); sizePreview(); }
  if (view === 'projects') loadProjects();
}
function studio() {
  const tabs = [['director', 'AI director', 'sparkles'], ['media', 'Media', 'image'], ['captions', 'Captions', 'captions']];
  return `<div class="studio-grid"><section class="source-panel panel"><div class="panel-tabs" role="tablist" aria-label="Source panels">${tabs.map(([id, name, i]) => button(`tab:${id}`, name, i, tab === id ? 'selected' : '', `role="tab" aria-selected="${tab === id}"`)).join('')}</div><div class="source-content">${tab === 'director' ? director() : tab === 'media' ? mediaPanel() : captionPanel()}</div><div class="source-foot">${icon('lock-keyhole')}Your files stay here unless you choose a cloud model.</div></section>
  <section class="viewer panel"><div class="panel-heading"><h1>Film preview</h1><div class="viewer-tags"><span>${esc(project.ratio)}</span><span>Timeline preview</span></div></div><div class="preview-ground"><div id="preview" class="preview-frame" style="aspect-ratio:${project.ratio.replace(':', '/')}">${previewEmpty()}</div></div><div class="transport"><span id="current-time">${time(playhead)}</span><div>${button('back', '', 'skip-back', 'icon-button', 'aria-label="Go to start"')}${button('play', '', 'play', 'play-button', 'aria-label="Play timeline"')}${button('forward', '', 'skip-forward', 'icon-button', 'aria-label="Go to end"')}</div><span id="total-time">${time(duration())}</span></div><div class="preview-note">Preview shows source cuts and approximate looks. Final transitions, motion and sound mixing render on export.</div></section>
  <section class="inspector panel"><div class="panel-heading"><h2>Film settings</h2>${icon('sliders-horizontal')}</div><div class="inspector-body">${inspector()}</div></section>
  <section class="timeline panel"><div class="timeline-toolbar"><div><h2>Timeline</h2><span>${project.clips.length} shots · ${time(duration())}</span></div><div class="timeline-actions">${button('import', 'Import media', 'plus', 'secondary')}${button('remove-clip', '', 'trash-2', 'icon-button', `aria-label="Remove selected shot" ${selectedClip ? '' : 'disabled'}`)}<span class="timeline-scale">30 fps</span></div></div><div class="timeline-body"><div class="track-labels"><div>Time</div><div>${icon('film')}Video</div><div>${icon('captions')}Captions</div><div>${icon('audio-lines')}Audio</div></div><div class="track-scroll"><div class="ruler">${Array.from({ length: 13 }, (_, i) => `<span>${time(i * Math.max(2, Math.ceil(duration() / 12)))}</span>`).join('')}</div><div class="video-track">${project.clips.length ? project.clips.map((c, i) => { const a = assets.find(a => a.id === c.assetId); return `<button class="timeline-clip ${selectedClip === c.id ? 'selected' : ''}" style="flex-grow:${c.duration};min-width:100px" data-action="clip:${c.id}" aria-label="Select shot ${i + 1}: ${esc(a?.name)}"><span class="shot-number">${String(i + 1).padStart(2, '0')}</span><strong>${esc(a?.name || 'Unavailable source')}</strong><small>${c.duration.toFixed(1)}s</small></button>`; }).join('') : `<button class="timeline-empty" data-action="import">${icon('plus')}Import footage or generate an image to start your film</button>`}</div><div class="caption-track">${project.captions.length ? `<span>${project.captions.length} caption blocks · review timing after every edit</span>` : '<span>No captions yet</span>'}</div><div class="audio-track">${icon('audio-lines')}<span>${esc(assets.find(a => a.id === project.musicId)?.name || 'Source audio · add a soundtrack from Media')}</span></div></div></div><label class="seek-label" for="seek">Playhead</label><input id="seek" class="seek" aria-label="Timeline playhead" type="range" min="0" max="${Math.max(0.1, duration())}" step="0.05" value="${playhead}"></section></div>`;
}
function previewEmpty() { return `<div class="preview-empty"><div class="viewfinder">${icon('clapperboard')}</div><h2>Your next film starts here.</h2><p>Bring your footage. Or start with an idea.<br>Direct the edit in your own words.</p><div>${button('import', 'Import media', 'upload', 'primary')}${button('view:generate', 'Generate a shot', 'sparkles', 'secondary')}</div><span class="empty-fact">Local media. Your creative control.</span></div>`; }
function director() {
  return `<div class="director-intro"><span class="eyebrow">Your creative partner</span><h2>You direct.<br>Make the edit yours.</h2><p>Describe the pace, the look, the story. Review every proposed change before it touches your timeline.</p></div><div class="prompt-box"><label class="sr-only" for="direction">Your direction</label><textarea id="direction" rows="5" placeholder="Make this cinematic. Trim each shot to 3 seconds, add smooth fades, and format it for Reels."></textarea><div class="prompt-bottom"><span>${icon('sparkles')}Plan first. Apply when ready.</span>${button('direct', '', 'arrow-up', 'primary send', 'aria-label="Create edit plan"')}</div></div><label class="field-label" for="director-model">Director model</label><select id="director-model"><option value="local">Local editing rules · offline</option>${online.filter(m => m.type === 'chat').map(m => `<option value="${esc(`${m.providerID}/${m.id}`)}">${esc(m.providerID + ' / ' + m.name)}${m.free ? ' · Free tier' : ' · Provider pricing'}</option>`).join('')}</select>${button('load-online', 'Load my OpenCode models', 'refresh-cw', 'text-button')}
  <div class="starter-label">A good place to start</div><div class="prompt-chips">${['Cinematic with smooth fades', 'Vertical, trim each shot to 3 seconds', 'Warm look, animate still images'].map(p => button(`prompt:${p}`, esc(p), 'corner-down-right', 'prompt-chip')).join('')}</div>
  ${plan ? `<div class="plan"><div class="plan-title">${icon('list-checks')}Director’s plan<span>Review</span></div><p>${esc(plan.summary)}</p><ol>${plan.actions.map(a => `<li>${esc(a)}</li>`).join('')}</ol>${plan.shots?.length ? `<details><summary>Shot ideas</summary>${plan.shots.map(s => `<p><strong>${esc(s.title)}</strong><br>${esc(s.prompt)}</p>`).join('')}</details>` : ''}<small>${esc(plan.source)}</small>${button('apply-plan', 'Apply these edits', 'check', 'primary')}</div>` : `<div class="director-hint">${icon('lightbulb')}<p><strong>A little direction goes a long way.</strong>Start with the feeling you want, then the format and pacing.</p></div>`}`;
}
function mediaPanel() {
  return `<div class="section-intro"><h2>Your media</h2><p>Originals are copied into your private workspace. Nothing is moved or replaced.</p></div>${button('import', 'Import files', 'upload', 'primary wide')}<div class="asset-list">${assets.map(a => `<div class="asset ${selectedId === a.id ? 'selected' : ''}"><button class="asset-main" data-action="asset:${a.id}">${a.type === 'image' ? `<img src="${esc(a.url)}" alt="">` : `<span class="asset-type">${icon(a.type === 'audio' ? 'audio-lines' : 'film')}</span>`}<span><strong>${esc(a.name)}</strong><small>${a.type} · ${time(a.duration)} ${a.width ? `· ${a.width}×${a.height}` : ''}</small></span></button>${button(`add:${a.id}`, '', 'plus', 'icon-button', `aria-label="Add ${esc(a.name)} to timeline"`)}</div>`).join('') || '<div class="empty-list">No media imported yet.</div>'}</div>`;
}
function captionPanel() {
  return `<div class="section-intro"><h2>Every word, on screen.</h2><p>Generate captions offline with whisper.cpp, import an SRT, or add your own. Review recognition before publishing.</p></div><div class="button-row">${button('transcribe', 'Auto captions', 'captions', 'primary')}${button('import-captions', 'Import SRT', 'upload', 'secondary')}</div><p class="micro">${boot?.tools?.['whisper-cli'] && boot?.settings?.whisperModel ? 'Offline speech engine configured.' : 'Auto captions need whisper-cli + a model in Engine settings.'}</p><div class="caption-editor">${project.captions.map((c, i) => `<div class="caption-block"><div><input aria-label="Caption ${i + 1} start seconds" type="number" min="0" step="0.1" value="${c.start}" data-caption="${i}:start"><span>→</span><input aria-label="Caption ${i + 1} end seconds" type="number" min="0" step="0.1" value="${c.end}" data-caption="${i}:end">${button(`delete-caption:${i}`, '', 'x', 'icon-button', `aria-label="Delete caption ${i + 1}"`)}</div><textarea aria-label="Caption ${i + 1} text" data-caption="${i}:text">${esc(c.text)}</textarea></div>`).join('')}</div>${button('add-caption', 'Add caption', 'plus', 'secondary wide')}<p class="micro">Timing uses seconds on the finished timeline. Keep captions synchronized after trimming or reordering shots.</p>`;
}
function inspector() {
  const c = project.clips.find(c => c.id === selectedClip), a = assets.find(a => a.id === c?.assetId);
  return `<label class="field-label" for="ratio">Canvas</label><div class="ratio-options">${['16:9', '9:16', '1:1'].map(r => button(`ratio:${r}`, `<span class="ratio-icon" style="aspect-ratio:${r.replace(':', '/')}"></span>${r}`, null, project.ratio === r ? 'selected' : '', `aria-pressed="${project.ratio === r}"`)).join('')}</div><label class="field-label" for="look">Color look</label><select id="look">${looks.map(l => `<option ${l === project.look ? 'selected' : ''}>${l}</option>`).join('')}</select><div class="look-swatches">${looks.map(l => button(`look:${l}`, `<span></span>${l}`, null, `look-swatch ${l} ${project.look === l ? 'selected' : ''}`, `aria-pressed="${project.look === l}"`)).join('')}</div><label class="field-label" for="transition">Between shots</label><select id="transition">${transitions.map((t, i) => `<option value="${t}" ${project.transition === t ? 'selected' : ''}>${transitionNames[i]}</option>`).join('')}</select><p class="micro">Transitions overlap by up to 0.4s. Short shots use a smaller overlap.</p><div class="divider"></div><h3>Selected shot</h3>${c ? `<p class="clip-name">${esc(a?.name)}</p><div class="two-fields"><label>In point (s)<input id="clip-start" type="number" min="0" step="0.1" value="${c.start}" ${a?.type === 'image' ? 'disabled' : ''}></label><label>Duration (s)<input id="clip-duration" type="number" min="0.1" max="3600" step="0.1" value="${c.duration}"></label></div><label class="checkbox"><input id="clip-motion" type="checkbox" ${c.motion ? 'checked' : ''}>Slow push-in on stills</label><div class="button-row">${button('clip-left', 'Earlier', 'arrow-left', 'secondary')}${button('clip-right', 'Later', 'arrow-right', 'secondary')}</div>${button('split', 'Split at playhead', 'scissors', 'text-button')}` : '<p class="micro">Select a shot on the timeline to trim, reorder or add motion.</p>'}<div class="divider"></div><h3>Sound</h3><label class="checkbox"><input id="normalize" type="checkbox" ${project.normalize ? 'checked' : ''}>Normalize toward −16 LUFS</label>${project.musicId ? `<label class="field-label" for="music-volume">Music volume · ${Math.round(project.musicVolume * 100)}%</label><input id="music-volume" type="range" min="0" max="1" step="0.05" value="${project.musicVolume}">${button('remove-music', 'Remove soundtrack', 'x', 'text-button')}` : '<p class="micro">Add an audio file from Media to use as your soundtrack.</p>'}${button('quality', 'Check selected source', 'scan-eye', 'secondary wide')}`;
}
function modelLibrary() {
  let list = modelData?.models || boot?.recommendations || [];
  list = list.filter(m => (filter === 'all' || filter === 'installed' ? filter !== 'installed' || m.present || m.installed : m.kind === filter) && `${m.name} ${m.file} ${m.version}`.toLowerCase().includes(search.toLowerCase()));
  list = [...list].sort((a, b) => Number(b.installed) - Number(a.installed) || a.name.localeCompare(b.name));
  const h = boot?.hardware;
  return `<div class="page"><div class="page-heading"><div><span class="eyebrow">The right model. Your machine.</span><h1>Your creative engine room.</h1><p>Choose from the Draw Things catalog, find weights on Hugging Face, or point to models you already own.</p></div><div class="button-row">${button('add-model-folder', 'Add model folder', 'folder-plus', 'secondary')}${button('refresh-catalog', 'Check for updates', 'refresh-cw', 'primary')}</div></div><div class="hardware-strip"><div class="chip-art">${icon('cpu')}</div><div><strong>${h ? esc(h.cpu) : 'Your computer'}</strong><span>${h ? `${h.memoryGB} GB memory · ${h.cores} CPU cores · ${h.arch}` : 'Hardware detection runs in the desktop app'}</span></div><div class="hardware-fact"><strong>${boot?.installedCount ?? '—'}</strong><span>complete local models</span></div><div class="hardware-fact"><strong>${modelData?.models.length || boot?.catalog?.count || '—'}</strong><span>catalog entries</span></div><span class="badge">No automatic weight downloads</span></div><div class="section-heading"><h2>A starting set for your computer</h2><span>Fit estimates, not benchmark results</span></div><div class="recommendation-grid">${(boot?.recommendations || []).filter((m, i, a) => a.findIndex(x => x.kind === m.kind) === i).map(m => `<article class="recommendation"><div class="model-symbol ${m.kind}">${icon(m.kind === 'video' ? 'film' : m.kind === 'enhance' ? 'scan-eye' : 'image')}</div><span class="eyebrow">${m.kind === 'enhance' ? 'Enhancement weights' : `${m.kind} generation`}</span><h3>${esc(m.name)}</h3><p>${esc(m.fit.reason)}</p><div><span class="badge ${m.installed ? 'success' : ''}">${m.installed ? 'On this computer' : 'Download needed'}</span>${button(`model:${m.file}`, 'Review model', 'arrow-up-right', 'text-button')}</div></article>`).join('') || '<div class="empty-list">Open the desktop app to scan hardware and local models.</div>'}</div><div class="catalog-toolbar"><div class="filter-tabs" aria-label="Model type">${['all', 'image', 'video', 'enhance', 'installed'].map(f => button(`filter:${f}`, f === 'all' ? 'All models' : f === 'enhance' ? 'Enhancement' : f[0].toUpperCase() + f.slice(1), null, filter === f ? 'selected' : '', `aria-pressed="${filter === f}"`)).join('')}</div><label class="search-field">${icon('search')}<input id="model-search" aria-label="Search model catalog" placeholder="Search models, families, quantizations…" value="${esc(search)}"></label>${button('huggingface', 'Hugging Face', 'globe', 'secondary')}</div><div class="catalog-list"><div class="catalog-header"><span>Model / family</span><span>Type</span><span>Estimated memory</span><span>Status</span><span></span></div>${list.slice(0, 100).map(m => `<div class="catalog-row"><div class="catalog-model"><span class="small-symbol">${icon(m.kind === 'video' ? 'film' : m.kind === 'enhance' ? 'scan-eye' : 'image')}</span><span><strong>${esc(m.name)}</strong><small>${esc(m.version)} · ${esc(m.file)}</small></span></div><span class="type-label">${m.kind}</span><span>${m.fit?.known ? `~${m.fit.memoryGB} GB` : 'Unverified'}</span><span class="badge ${m.installed ? 'success' : ''}">${m.installed ? 'Ready files' : m.present ? 'Missing dependencies' : m.fit?.status === 'fits' ? 'Estimated fit' : m.fit?.status === 'heavy' ? 'Memory intensive' : 'Check compatibility'}</span>${button(`model:${m.file}`, '', 'arrow-up-right', 'icon-button', `aria-label="Review ${esc(m.name)}"`)}</div>`).join('') || '<div class="empty-list">No matching models.</div>'}</div><p class="micro">Showing ${Math.min(100, list.length)} of ${list.length} matching entries. ${modelData?.updated ? `Catalog checked ${new Date(modelData.updated).toLocaleDateString()}.` : ''} Updated metadata does not prove that an installed engine supports a newer architecture. Weights and model licenses belong to their authors.</p></div>`;
}
function generateView() {
  const list = (modelData?.models || boot?.recommendations || []).filter(m => m.kind === generationKind && m.installed);
  return `<div class="page generate-page"><div class="page-heading"><div><span class="eyebrow">From an idea to an asset</span><h1>Give your imagination a frame.</h1><p>Generate on your computer, then bring the result straight into your film.</p></div><span class="badge ${boot?.engine?.connected ? 'success' : ''}">${boot?.engine?.connected ? 'Draw Things HTTP connected' : 'Connect a local engine in settings'}</span></div><div class="generation-grid"><section class="generation-form panel"><div class="filter-tabs">${button('generate-kind:image', 'Image', 'image', generationKind === 'image' ? 'selected' : '')}${button('generate-kind:video', 'Video', 'film', generationKind === 'video' ? 'selected' : '')}</div><label class="field-label" for="generation-prompt">Describe your shot</label><textarea id="generation-prompt" rows="7" placeholder="A wide shot of a quiet coastline at first light. Soft morning haze, natural color, slow camera movement.">${esc(generationPrompt)}</textarea><label class="field-label" for="generation-model">Local model</label><select id="generation-model">${list.length ? list.map(m => `<option value="${esc(m.file)}" ${generationModel === m.file ? 'selected' : ''}>${esc(m.name)}</option>`).join('') : '<option value="">No complete local models found</option>'}</select><p class="micro">Auto-routing suggests a model family; you always see the exact model before generation.</p><div class="two-fields"><label>Dimensions<select id="generation-size"><option value="768,512">768 × 512 · draft</option><option value="1024,576">1024 × 576 · widescreen</option><option value="768,768">768 × 768 · square</option><option value="576,1024">576 × 1024 · portrait</option></select></label><label>Seed<input id="generation-seed" type="number" min="0" max="4294967295" step="1" value="42"></label></div>${generationKind === 'video' ? `<label class="field-label" for="generation-frames">Frames<select id="generation-frames"><option value="49">49 · short draft</option><option value="97">97</option><option value="121">121</option></select></label><div class="callout">${icon('info')}Local video currently needs the official draw-things-cli and an LTX-2.3 distilled model. Downloading other video weights does not enable their workflows.</div>` : ''}${button('generate', `Generate ${generationKind}`, 'sparkles', 'primary wide', list.length ? '' : 'disabled')}<p class="micro">No cloud compute. Generation can take minutes and use substantial memory. Anatomy and motion can still contain errors—review each result.</p></section><section class="generation-output panel"><div class="panel-heading"><h2>Generated media</h2><span>${assets.filter(a => a.generation).length} assets</span></div><div class="generated-grid">${assets.filter(a => a.generation).slice().reverse().map(a => `<article><button class="generated-visual" data-action="asset:${a.id}">${a.type === 'image' ? `<img src="${esc(a.url)}" alt="${esc(a.generation.prompt)}">` : `<video src="${esc(a.url)}" preload="metadata" muted></video>`}</button><div class="generated-info"><span>${esc(a.generation.model)}</span>${button(`add:${a.id}`, 'Add to film', 'plus', 'secondary')}</div></article>`).join('') || `<div class="generation-empty">${icon('scan-line')}<h2>A blank frame. An open possibility.</h2><p>Your generated images and videos will appear here.<br>Nothing is generated until you ask.</p></div>`}</div></section></div></div>`;
}
function settings() {
  const s = boot?.settings;
  return `<div class="page settings-page"><div class="page-heading"><div><span class="eyebrow">Your tools, connected</span><h1>A studio that runs your way.</h1><p>Local engines run on your computer. Online directors use the providers you connect in OpenCode.</p></div></div><div class="settings-grid"><section class="settings-card panel"><div class="settings-title">${icon('cpu')}<h2>Local generation</h2><span class="badge ${boot?.engine?.connected ? 'success' : ''}">${boot?.engine?.connected ? 'Connected' : 'Not connected'}</span></div><p>Enable Draw Things → HTTP API, bind to localhost, and keep it open. This app sends image prompts only to a loopback address.</p><label class="field-label" for="draw-endpoint">Draw Things HTTP address</label><input id="draw-endpoint" value="${esc(s?.drawEndpoint || 'http://127.0.0.1:7860')}">${button('save-settings', 'Save & test connection', 'plug', 'primary')}<div class="engine-status"><span>Image generation · HTTP</span><strong>${boot?.engine?.connected ? 'Available' : 'Needs connection'}</strong></div><div class="engine-status"><span>Video generation · official CLI</span><strong>${boot?.tools?.['draw-things-cli'] ? 'CLI found' : 'Not installed'}</strong></div><p class="micro">No engine is installed automatically. Video support in this alpha is LTX-2.3 distilled; other families need dedicated workflows.</p>${button('link:draw', 'Official engine setup', 'external-link', 'text-button')}</section><section class="settings-card panel"><div class="settings-title">${icon('folder-open')}<h2>Model storage</h2></div><p>Use existing weights without duplicating large downloads. A file’s presence is not proof of compatibility or a successful generation.</p><label class="field-label">Download new weights to</label><code class="path">${esc(s?.downloadFolder || 'Project workspace / models')}</code>${button('download-folder', 'Choose download folder', 'folder', 'secondary')}<label class="field-label">Scan these folders</label><ul class="folder-list">${(s?.modelFolders || []).map(f => `<li>${icon('folder')}<code>${esc(f)}</code></li>`).join('')}</ul>${button('add-model-folder', 'Add existing model folder', 'folder-plus', 'secondary')}<p class="micro">Folders are read-only during scans. App downloads use new filenames and never replace existing model weights. HTTP generation still uses Draw Things’ own model registrations.</p></section><section class="settings-card panel"><div class="settings-title">${icon('captions')}<h2>Offline captions</h2><span class="badge">${boot?.tools?.['whisper-cli'] ? 'CLI found' : 'Setup needed'}</span></div><p>Install whisper.cpp separately and select a compatible multilingual model. Speech recognition runs locally; imported SRT and manual captions need no engine.</p><code class="path">${esc(s?.whisperModel || 'No whisper.cpp model selected')}</code>${button('whisper-model', 'Choose Whisper model', 'file-audio', 'secondary')}${button('link:whisper', 'whisper.cpp setup', 'external-link', 'text-button')}<p class="micro">No speech engine or weight download is installed without your choice. Recognition can make mistakes; review names, punctuation and timing.</p></section><section class="settings-card panel"><div class="settings-title">${icon('network')}<h2>Online AI directors</h2></div><p>Use all available free OpenCode text models, or connected CollectivIQ, OpenAI, Google, xAI and Anthropic models. Credentials remain in OpenCode—not in this renderer.</p>${button('load-online', 'Refresh connected models', 'refresh-cw', 'primary')}<div class="engine-status"><span>Available directors</span><strong>${online.filter(m => m.type === 'chat').length}</strong></div><div class="engine-status"><span>Reported free-tier models</span><strong>${online.filter(m => m.type === 'chat' && m.free).length}</strong></div><p class="micro">Cloud usage is opt-in per request. Free tiers can change, rate-limit or expire. A paid chat subscription does not necessarily include API access. No API key is bundled with this app.</p></section><section class="settings-card panel"><div class="settings-title">${icon('film')}<h2>Editing & export</h2></div><div class="engine-status"><span>FFmpeg renderer</span><strong>${boot?.tools?.ffmpeg ? 'Found' : 'Not installed'}</strong></div><div class="engine-status"><span>FFprobe media inspection</span><strong>${boot?.tools?.ffprobe ? 'Found' : 'Not installed'}</strong></div><p>H.264 exports at 720p, 1080p or 4K. Trims, crossfades, looks, still-image motion, caption burn-in and a soundtrack render locally. Exports never overwrite another file.</p><p class="micro">4K output is not restoration. Loudness uses a single-pass −16 LUFS target; measure separately for strict delivery specifications.</p></section><section class="settings-card panel"><div class="settings-title">${icon('shield-check')}<h2>Privacy & creative limits</h2></div><p>No analytics, developer account or subscription gate. Catalog refreshes contact Draw Things and GitHub; model search and downloads contact their hosts.</p><p>Technical checks can flag black/frozen segments. They cannot certify realistic hands, faces or walking. You remain the final reviewer.</p><p class="micro">Independent software. Not affiliated with ChatCut, CapCut or Draw Things. No proprietary effects, premium assets or paid services are unlocked.</p></section></div></div>`;
}
function projectView() { return `<div class="page"><div class="page-heading"><div><span class="eyebrow">Keep your creative decisions</span><h1>Your film projects.</h1><p>Save named timeline snapshots. Original media stays in the private workspace.</p></div><div class="button-row">${button('new-project', 'New timeline', 'plus', 'secondary')}${button('save-copy', 'Save current copy', 'save', 'primary')}</div></div><div id="project-list" class="project-list panel"><p>Loading saved timelines…</p></div></div>`; }
async function loadProjects() {
  try { const list = await api('listProjects'); if (!$('#project-list')) return; $('#project-list').innerHTML = list.length ? list.map(p => `<div class="saved-project">${icon('clapperboard')}<strong>${esc(p.name)}</strong>${button(`load-project:${p.id}`, 'Open timeline', 'arrow-up-right', 'secondary')}</div>`).join('') : '<div class="empty-list">No saved copies yet. Your current timeline is saved automatically.</div>'; glyphs(); } catch (e) { if ($('#project-list')) $('#project-list').textContent = e.message; }
}
function bindFields() {
  if ($('#generation-model')) {
    $('#generation-model').insertAdjacentHTML('afterend', button('route-models', 'Suggest three models for this prompt', 'sparkles', 'text-button'));
    glyphs();
  }
  const loadDirectors = $('[data-action="load-online"]');
  if (loadDirectors && tab === 'director' && view === 'studio') { loadDirectors.insertAdjacentHTML('afterend', button('load-local', 'Load local Ollama models', 'cpu', 'text-button')); glyphs(); }
  if ($('#director-model')) for (const option of $('#director-model').options) if (option.value.startsWith('ollama/')) option.textContent = option.textContent.replace('Free tier', 'Local · no cloud');
  if (view === 'settings') {
    $('.settings-grid').insertAdjacentHTML('beforeend', `<section class="settings-card panel"><div class="settings-title">${icon('refresh-cw')}<h2>Application updates</h2></div><p><strong>Created by Stefano Roman.</strong> The installed app checks GitHub daily while open and catches up on launch—more often than once every two weeks.</p><p>Signed updates download automatically and install after 60 seconds idle with no active jobs. Your timeline is saved first. Debian system packages may ask for administrator approval; the AppImage updates without elevation.</p><div id="update-status" class="micro" role="status">Loading update status…</div><div class="button-row">${button('check-update', 'Check for app updates', 'refresh-cw', 'primary')}${button('install-update', 'Install ready update', 'arrow-up-right', 'secondary')}</div><p class="micro">No background service runs while the app is closed. App updates do not download model weights. Tampered or unsigned releases are blocked.</p></section>`);
    $('.settings-grid').insertAdjacentHTML('beforeend', `<section class="settings-card panel"><div class="settings-title">${icon('cpu')}<h2>Local AI director</h2></div><p>Use a text model already installed in Ollama for flexible offline planning. The app connects only to 127.0.0.1:11434; it never pulls weights automatically.</p>${button('load-local', 'Load installed Ollama models', 'refresh-cw', 'primary')}<p class="micro">Choose the Ollama model in Studio → AI director. The simple local rules mode works even without an LLM. This adapter is implemented but has not been tested against a running Ollama server here.</p></section>`);
    glyphs();
    if (desktop) api('updateStatus').then(showUpdate).catch(e => toast(e.message, true));
  }
  $('#project-name').addEventListener('change', e => { if (!e.target.value.trim()) e.target.value = project.name; else { project.name = e.target.value.trim(); persist(); } });
  $('#look')?.addEventListener('change', e => { project.look = e.target.value; persist(); updatePreview(); });
  $('#transition')?.addEventListener('change', e => { project.transition = e.target.value; persist(); render(); });
  $('#normalize')?.addEventListener('change', e => { project.normalize = e.target.checked; persist(); });
  $('#music-volume')?.addEventListener('change', e => { project.musicVolume = Number(e.target.value); persist(); });
  $('#clip-motion')?.addEventListener('change', e => { const c = project.clips.find(c => c.id === selectedClip); c.motion = e.target.checked; persist(); });
  for (const key of ['start', 'duration']) $(`#clip-${key}`)?.addEventListener('change', e => {
    const c = project.clips.find(c => c.id === selectedClip), a = assets.find(a => a.id === c.assetId), value = Number(e.target.value);
    if (!Number.isFinite(value) || value < (key === 'duration' ? 0.1 : 0) || value > 3600 || (a.type !== 'image' && (key === 'start' ? value + c.duration : c.start + value) > a.duration + 0.05)) { e.target.value = c[key]; toast('Trim must stay inside the source media.', true); return; }
    c[key] = value; playhead = Math.min(playhead, duration()); persist(); render();
  });
  $$('[data-caption]').forEach(el => el.addEventListener('change', e => {
    const [i, key] = e.target.dataset.caption.split(':'), c = project.captions[Number(i)], previous = c[key];
    c[key] = key === 'text' ? e.target.value : Number(e.target.value);
    if (!c.text.trim() || !Number.isFinite(c.start) || !Number.isFinite(c.end) || c.start < 0 || c.end <= c.start) { c[key] = previous; e.target.value = previous; toast('Caption needs text and an end time after its start.', true); return; }
    persist(); updatePreview();
  }));
  $('#seek')?.addEventListener('input', e => { playing = false; playhead = Number(e.target.value); updatePreview(); });
  $('#model-search')?.addEventListener('input', e => { search = e.target.value; const focus = e.target.selectionStart; render(); $('#model-search').focus(); $('#model-search').setSelectionRange(focus, focus); });
  $('#generation-prompt')?.addEventListener('input', e => { generationPrompt = e.target.value; });
  $('#generation-model')?.addEventListener('change', e => { generationModel = e.target.value; });
}
function updatePreview() {
  const frame = $('#preview'); if (!frame) return;
  const at = clipAt(playhead), a = at ? assets.find(a => a.id === at.clip.assetId) : selectedAsset();
  if (!a || a.type === 'audio') { if (!frame.querySelector('.preview-empty')) frame.innerHTML = previewEmpty(); glyphs(); return; }
  const expected = a.type === 'image' ? 'img' : 'video';
  let el = frame.querySelector(expected);
  if (!el || el.dataset.asset !== a.id) {
    frame.innerHTML = a.type === 'image' ? `<img data-asset="${a.id}" src="${esc(a.url)}" alt="${esc(a.name)}">` : `<video data-asset="${a.id}" src="${esc(a.url)}" playsinline preload="auto"></video>`;
    el = frame.querySelector(expected);
  }
  el.className = `preview-media look-${project.look}`;
  if (a.type === 'video') {
    const target = (at?.clip.start || 0) + (at?.local || 0);
    if (Math.abs(el.currentTime - target) > 0.3) el.currentTime = target;
    if (playing) el.play().catch(() => {}); else el.pause();
  }
  let caption = frame.querySelector('.preview-caption');
  const c = project.captions.find(c => playhead >= c.start && playhead < c.end);
  if (c) { if (!caption) { caption = document.createElement('div'); caption.className = 'preview-caption'; frame.append(caption); } caption.textContent = c.text; } else caption?.remove();
  $('#current-time').textContent = time(playhead); $('#total-time').textContent = time(duration()); if ($('#seek')) $('#seek').value = playhead;
}
function sizePreview() {
  const frame = $('#preview'), ground = $('.preview-ground'); if (!frame || !ground) return;
  const style = getComputedStyle(ground), width = ground.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight), height = ground.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
  const [w, h] = project.ratio.split(':').map(Number), fit = Math.min(width, height * w / h);
  frame.style.width = `${fit}px`; frame.style.height = `${fit * h / w}px`;
}
function tick(now) {
  if (playing) { if (desktop && Date.now() - lastHeartbeat > 15000) { lastHeartbeat = Date.now(); api('heartbeat').catch(() => {}); } playhead += Math.min((now - lastTime) / 1000, 0.15); if (playhead >= duration()) { playhead = 0; playing = false; } updatePreview(); }
  lastTime = now; requestAnimationFrame(tick);
}
function renderJobs() {
  const dock = $('#job-dock'); if (!dock) return;
  const active = jobs.filter(j => j.status === 'running');
  dock.innerHTML = active.map(j => `<div class="job"><div>${icon('loader-circle')}<strong>${esc(j.type)}</strong>${button(`cancel:${j.id}`, 'Cancel', 'x', 'text-button')}</div><p>${esc(j.message)}</p><progress max="100" value="${j.percent || 0}" aria-label="${esc(j.type)} progress"></progress>${j.total ? `<small>${bytes(j.bytes)} / ${bytes(j.total)}</small>` : ''}</div>`).join('');
  glyphs();
}
async function poll() {
  if (!desktop || pollInFlight) return;
  pollInFlight = true;
  try {
    jobs = await api('jobs'); renderJobs();
    for (const j of jobs.filter(j => j.status !== 'running' && !completed.has(j.id))) {
      completed.add(j.id);
      if (j.status === 'error' || j.status === 'cancelled') { toast(j.message, true); continue; }
      if (j.type === 'Director plan') { plan = j.result; render(); }
      else if (['Import media', 'Generate media'].includes(j.type)) { const fresh = j.result || []; assets.push(...fresh.filter(a => !assets.some(old => old.id === a.id))); if (fresh.length) selectedId = fresh[0].id; if (j.type === 'Import media') tab = 'media'; render(); toast(`${fresh.length} asset${fresh.length === 1 ? '' : 's'} ready.`); }
      else if (j.type === 'Auto captions') { if (captionBaseline !== timelineSignature()) { toast('Timeline changed during recognition. Captions were not applied; run them again for this cut.', true); continue; } project.captions = j.result; persist(); tab = 'captions'; render(); toast('Captions are ready. Review the words and timing.'); }
      else if (j.type === 'Export film') modal('Your film is exported', `<div class="success-mark">${icon('check')}</div><p>H.264 · ${j.result.width} × ${j.result.height} · ${time(j.result.duration)}</p><code class="path">${esc(j.result.path)}</code><p class="micro">${esc(j.result.note)}</p>${button(`reveal-export:${j.id}`, 'Show exported film', 'folder-open', 'primary')}`);
      else if (j.type === 'Technical quality check') modal('Source quality check', `<p>${j.result.info.width} × ${j.result.info.height} · ${esc(j.result.info.codec)} · ${time(j.result.info.duration)}</p><ul>${j.result.warnings.map(w => `<li>${esc(w)}</li>`).join('') || '<li>No black/frozen segment warning was found within the checked range.</li>'}</ul><div class="callout">${icon('info')}${esc(j.result.coverage)}</div>`);
      else if (/catalog|Download/.test(j.type)) { modelData = await api('models'); boot = await api('bootstrap'); render(); toast(j.result.note || `${j.result.count || 'Model'} catalog updated.`); }
    }
  } catch (e) { if (!/Another request/.test(e.message)) console.warn(e.message); }
  finally { pollInFlight = false; }
}
function confirmCloud(model) {
  return new Promise(resolve => {
    modal('Send this direction to an online model?', `<p>Your prompt and timeline metadata—including media names, durations and caption text—will be sent through OpenCode to <strong>${esc(model)}</strong>. Media file contents are not attached.</p><p>Provider fees and usage limits may apply. This app does not include API credit or make paid services free.</p><div class="button-row">${button('cloud-no', 'Keep it local', 'shield', 'secondary')}${button('cloud-yes', 'Send this request', 'arrow-up-right', 'primary')}</div>`);
    const d = $('#dialog');
    d.addEventListener('click', e => { const action = e.target.closest('[data-action]')?.dataset.action; if (['cloud-no', 'cloud-yes'].includes(action)) { d.close(); resolve(action === 'cloud-yes'); } }, { once: false });
    d.addEventListener('cancel', () => resolve(false), { once: true });
    d.addEventListener('close', () => resolve(false), { once: true });
  });
}
async function reviewModel(file) {
  if (!modelData) modelData = await api('models');
  const m = modelData.models.find(m => m.file === file); if (!m) throw new Error('Model not found. Refresh the catalog.');
  modal(m.name, `<div class="model-details"><span class="badge ${m.installed ? 'success' : ''}">${m.installed ? 'All declared files present' : m.present ? 'Dependencies missing' : 'Not downloaded'}</span><p>${esc(m.fit.reason)}</p><dl><dt>Family</dt><dd>${esc(m.version)}</dd><dt>Declared files</dt><dd>${m.missing.length ? `${m.missing.length} missing` : 'Present (not generation-tested)'}</dd><dt>Estimated download set</dt><dd>${bytes(m.fit.bytes)}</dd><dt>Source</dt><dd>${esc(m.source)}</dd></dl><code class="path">${esc(m.file)}</code><p class="model-notes">${esc(m.note || 'No license summary provided. Review the original model author’s terms before downloading or using it.')}</p><div class="callout">${icon('info')}Hardware fit is an estimate. New architectures need a compatible engine version. Enhancement models and arbitrary Hugging Face weights are not automatically runnable.</div>${m.hugging_face_link ? button(`link-hf:${m.hugging_face_link}`, 'Review author & license', 'external-link', 'secondary') : ''}${m.installed && m.kind !== 'enhance' ? button(`use-model:${m.file}`, 'Use this local model', 'sparkles', 'primary') : m.installed ? '<p>Enhancement weights are available; a conditioned enhancement workflow is not implemented in this alpha.</p>' : button(`prepare-download:${m.file}`, 'Review download', 'download', 'primary')}</div>`);
}
async function downloadReview(file) {
  const p = await api('prepareDownload', { file });
  modal('Download model files', `<h3>${esc(p.name)}</h3><p>${bytes(p.bytes)}${p.unknownSize ? ' + files with unknown sizes' : ''} across ${p.files.length} missing files.</p><code class="path">${esc(p.folder)}</code><ul class="file-list">${p.files.map(f => `<li>${esc(f)}</li>`).join('')}</ul><p>The app checks published SHA-256 hashes and refuses existing destination filenames. Failed and cancelled partial downloads are removed; completed dependencies remain available.</p><label class="checkbox"><input id="accept-license" type="checkbox">I have reviewed the model’s license and accept its terms.</label>${button(`confirm-download:${file}`, 'Download these files', 'download', 'primary')}`);
}
function addAsset(id) {
  const a = assets.find(a => a.id === id); if (!a) return;
  if (a.type === 'audio') project.musicId = id;
  else { const c = { id: crypto.randomUUID(), assetId: id, start: 0, duration: a.type === 'image' ? 5 : a.duration, motion: false }; project.clips.push(c); selectedClip = c.id; }
  selectedId = id; view = 'studio'; persist(); render();
}
async function huggingFace() {
  modal('Find weights on Hugging Face', `<p>Browse public model repositories. Downloadable files are stored with SHA-256 verification, but may need other files and a different engine. Gated models require authorization outside this app.</p><form id="hf-form"><label class="field-label" for="hf-search">Search model repositories</label><div class="inline-input"><input id="hf-search" required maxlength="120" placeholder="e.g. Wan video, FLUX, Qwen image"><button class="primary" type="submit">Search</button></div></form><div id="hf-results"></div>`);
  $('#hf-form').addEventListener('submit', async e => {
    e.preventDefault(); $('#hf-results').textContent = 'Searching…';
    try { const list = await api('searchHuggingFace', { query: $('#hf-search').value }); $('#hf-results').innerHTML = list.map(m => `<div class="hf-row"><div><strong>${esc(m.id)}</strong><small>${esc(m.pipeline || 'Task unspecified')} · ${m.downloads || 0} downloads${m.gated ? ' · Gated' : ''}</small></div>${button(`hf-files:${m.id}`, 'Files', 'arrow-up-right', 'secondary')}</div>`).join('') || '<p>No matching models.</p>'; glyphs(); } catch (e) { $('#hf-results').textContent = e.message; }
  });
}
async function exportDialog() {
  if (!project.clips.length) throw new Error('Add at least one image or video to the timeline.');
  modal('Export your film', `<p>${project.clips.length} shots · ${time(duration())} · ${project.ratio} · H.264 / AAC</p><label class="field-label" for="export-resolution">Output resolution</label><select id="export-resolution"><option value="1080">1080p · recommended</option><option value="720">720p · smaller draft</option><option value="2160">2160p · 4K output, not AI restoration</option></select><label class="checkbox"><input id="burn-captions" type="checkbox" checked>Burn captions into the picture</label><p class="micro">Unchecked exports editable MP4 subtitle tracks. An SRT sidecar is included when captions exist. Review crops and subtitle timing. Choose a destination folder next; every export gets a new name.</p>${button('run-export', 'Choose folder & export', 'arrow-up-right', 'primary')}`);
}
document.addEventListener('click', async e => {
  const target = e.target.closest('[data-action]'); if (!target || target.disabled) return;
  const action = target.dataset.action, key = action.split(':')[0], value = action.slice(key.length + 1);
  try {
    switch (key) {
      case 'check-update': showUpdate(await api('checkUpdate')); break;
      case 'install-update': await api('installUpdate'); break;
      case 'view': view = value; if (['models', 'generate'].includes(view) && desktop && !modelData) modelData = await api('models'); render(); break;
      case 'tab': tab = value; render(); break;
      case 'close-modal': $('#dialog').close(); break;
      case 'prompt': $('#direction').value = value; $('#direction').focus(); break;
      case 'import': await api('import'); break;
      case 'asset': selectedId = value; selectedClip = null; if (view === 'generate') { const a = selectedAsset(); modal(a.name, a.type === 'image' ? `<img class="full-asset" src="${esc(a.url)}" alt="${esc(a.name)}">${button(`add:${a.id}`, 'Add to film', 'plus', 'primary')}` : `<video class="full-asset" src="${esc(a.url)}" controls></video>${button(`add:${a.id}`, 'Add to film', 'plus', 'primary')}`); } else { playhead = 0; updatePreview(); } break;
      case 'add': addAsset(value); break;
      case 'clip': {
        selectedClip = value; let start = 0; for (const c of project.clips) { if (c.id === value) { selectedId = c.assetId; break; } start += c.duration - overlap(); } playhead = Math.max(0, start); render(); break;
      }
      case 'ratio': project.ratio = value; persist(); render(); break;
      case 'look': project.look = value; persist(); render(); break;
      case 'filter': filter = value; render(); break;
      case 'play': if (!project.clips.length) throw new Error('Add media to the timeline first.'); playing = !playing; lastTime = performance.now(); target.setAttribute('aria-label', playing ? 'Pause timeline' : 'Play timeline'); target.innerHTML = icon(playing ? 'pause' : 'play'); glyphs(); updatePreview(); break;
      case 'back': playing = false; playhead = 0; updatePreview(); break;
      case 'forward': playing = false; playhead = Math.max(0, duration() - 0.05); updatePreview(); break;
      case 'remove-clip': project.clips = project.clips.filter(c => c.id !== selectedClip); selectedClip = null; playhead = 0; persist(); render(); break;
      case 'clip-left': case 'clip-right': {
        const index = project.clips.findIndex(c => c.id === selectedClip), other = index + (key === 'clip-left' ? -1 : 1);
        if (index >= 0 && other >= 0 && other < project.clips.length) [project.clips[index], project.clips[other]] = [project.clips[other], project.clips[index]];
        persist(); render(); break;
      }
      case 'split': {
        const at = clipAt(playhead); if (!at || at.clip.id !== selectedClip || at.local < 0.1 || at.clip.duration - at.local < 0.1) throw new Error('Move the playhead inside the selected shot, away from its edges.');
        const c = at.clip, i = project.clips.indexOf(c), second = { ...c, id: crypto.randomUUID(), start: c.start + at.local, duration: c.duration - at.local };
        if (assets.find(a => a.id === c.assetId)?.type === 'image') second.start = 0;
        c.duration = at.local; project.clips.splice(i + 1, 0, second); persist(); render(); break;
      }
      case 'remove-music': project.musicId = null; persist(); render(); break;
      case 'direct': {
        const prompt = $('#direction').value, model = $('#director-model').value;
        if (!prompt.trim()) throw new Error('Tell your director what you want to change.');
        const isLocal = model === 'local' || model.startsWith('ollama/');
        const consent = isLocal ? false : await confirmCloud(model); if (!isLocal && !consent) break;
        planBaseline = timelineSignature(); await api('direct', { prompt, project, model, cloudConsent: consent }); break;
      }
      case 'apply-plan': if (!plan) break; if (planBaseline !== timelineSignature()) throw new Error('Your timeline changed after this plan was requested. Create a new plan to avoid replacing newer edits.'); project = { ...structuredClone(plan.project), name: project.name }; selectedClip = null; playhead = 0; plan = null; persist(); render(); toast('Plan applied. Review the timeline before exporting.'); break;
      case 'load-online': { const list = await api('onlineModels'); online = [...online.filter(m => m.local), ...list]; render(); toast(`${list.length} connected models loaded. No generation request was sent.`); break; }
      case 'load-local': { const list = await api('localDirectors'); online = [...list, ...online.filter(m => !m.local)]; render(); toast(`${list.length} local Ollama models loaded. No prompt left this computer.`); break; }
      case 'save-copy': { const r = await api('saveCopy', project); toast(`Timeline copy saved: ${r.path}`); if (view === 'projects') loadProjects(); break; }
      case 'new-project': {
        modal('Start a new timeline?', `<p>Your current timeline will be saved as a separate copy first. Imported media remains available.</p>${button('confirm-new', 'Save copy & start', 'plus', 'primary')}`); break;
      }
      case 'confirm-new': clearTimeout(saveTimer); await saves; await api('saveCopy', project); project = await api('newProject'); saveState = 'Saved on this computer'; selectedClip = null; playhead = 0; render(); break;
      case 'load-project': clearTimeout(saveTimer); await saves; await api('saveCopy', project); project = await api('loadProject', { id: value }); saveState = 'Saved on this computer'; selectedClip = null; playhead = 0; view = 'studio'; render(); break;
      case 'refresh-catalog': await api('refreshCatalog'); break;
      case 'add-model-folder': await api('addModelFolder'); boot = await api('bootstrap'); modelData = await api('models'); render(); break;
      case 'download-folder': await api('chooseDownloadFolder'); boot = await api('bootstrap'); render(); break;
      case 'model': await reviewModel(value); break;
      case 'prepare-download': await downloadReview(value); break;
      case 'confirm-download': if (!$('#accept-license').checked) throw new Error('Review and accept the model license before downloading.'); await api('download', { file: value, confirm: true }); $('#dialog').close(); break;
      case 'use-model': {
        const m = modelData.models.find(m => m.file === value); generationKind = m.kind; generationModel = value; view = 'generate'; render(); break;
      }
      case 'huggingface': await huggingFace(); break;
      case 'hf-files': {
        const list = await api('huggingFaceFiles', { repo: value });
        modal('Public weight files', `<h3>${esc(value)}</h3><p>First API page only (up to 100 entries). Only safetensors/GGUF weights with a published LFS SHA-256 are offered. These may not run in Draw Things.</p><div>${list.map((f, i) => `<div class="hf-row"><div><strong>${esc(f.file)}</strong><small>${bytes(f.size)}</small></div>${button(`hf-download:${i}`, 'Download file', 'download', 'secondary')}</div>`).join('') || '<p>No eligible public weights on this API page. Gated, redacted-checksum or multipart pipelines may need the original tooling.</p>'}</div><label class="checkbox"><input id="hf-license" type="checkbox">I reviewed the author’s license and understand this is storage, not verified engine support.</label>`);
        $('#dialog').hfFiles = list; break;
      }
      case 'hf-download': {
        if (!$('#hf-license').checked) throw new Error('Review and accept the author’s model license first.');
        const f = $('#dialog').hfFiles[Number(value)]; await api('downloadHuggingFace', { repo: f.repo, file: f.file, confirm: true }); $('#dialog').close(); break;
      }
      case 'generate-kind': generationKind = value; generationModel = ''; render(); break;
      case 'route-models': {
        generationPrompt = $('#generation-prompt').value;
        const r = await api('routeModels', { prompt: generationPrompt, kind: generationKind });
        modal('Suggested model route', `<p>${esc(r.reason)}</p>${r.candidates.map(m => `<div class="hf-row"><div><strong>${esc(m.name)}</strong><small>${m.installed ? 'Complete local files' : 'Download required'} · ${esc(m.fit.reason)}</small></div>${button(`model:${m.file}`, 'Review model', 'arrow-up-right', 'secondary')}</div>`).join('')}`); break;
      }
      case 'generate': {
        const [width, height] = $('#generation-size').value.split(',').map(Number);
        generationPrompt = $('#generation-prompt').value; generationModel = $('#generation-model').value;
        await api('generate', { prompt: generationPrompt, model: generationModel, width, height, seed: Number($('#generation-seed').value), frames: Number($('#generation-frames')?.value || 49) }); break;
      }
      case 'save-settings': boot = await api('settings', { drawEndpoint: $('#draw-endpoint').value }); render(); toast(boot.engine.connected ? 'Local engine connected.' : 'Settings saved. Enable the Draw Things HTTP API to connect.', !boot.engine.connected); break;
      case 'whisper-model': await api('chooseWhisperModel'); boot = await api('bootstrap'); render(); break;
      case 'import-captions': { const captions = await api('importCaptions'); if (captions) { project.captions = captions; persist(); render(); } break; }
      case 'transcribe': captionBaseline = timelineSignature(); await api('transcribe', { project }); break;
      case 'add-caption': { const start = Math.max(0, playhead); project.captions.push({ start, end: start + 2, text: 'Edit this caption' }); persist(); render(); break; }
      case 'delete-caption': project.captions.splice(Number(value), 1); persist(); render(); break;
      case 'quality': { const a = assets.find(a => a.id === project.clips.find(c => c.id === selectedClip)?.assetId) || selectedAsset(); if (!a) throw new Error('Select a source asset or timeline shot first.'); await api('quality', { id: a.id }); break; }
      case 'export': await exportDialog(); break;
      case 'run-export': { const resolution = Number($('#export-resolution').value), burnCaptions = $('#burn-captions').checked; $('#dialog').close(); await api('export', { project, resolution, burnCaptions }); break; }
      case 'cancel': await api('cancel', { id: value }); break;
      case 'reveal-export': await api('revealExport', { id: value }); break;
      case 'link': await api('openLink', { url: value === 'draw' ? 'https://github.com/drawthingsai/draw-things-community' : 'https://github.com/ggml-org/whisper.cpp' }); break;
      case 'link-hf': await api('openLink', { url: `https://huggingface.co/${value}` }); break;
      case 'cloud-no': case 'cloud-yes': break;
    }
    if (desktop) poll();
  } catch (e) { toast(e.message, true); }
});
document.addEventListener('keydown', e => {
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || $('#dialog')?.open) return;
  if (e.code === 'Space' && view === 'studio') { e.preventDefault(); $('[data-action="play"]')?.click(); }
  if ((e.metaKey || e.ctrlKey) && e.key === 's') { e.preventDefault(); persist(); }
});
async function init() {
  if (desktop) {
    try { boot = await api('bootstrap'); project = boot.project; assets = boot.assets; }
    catch (e) { render(); toast(e.message, true); return; }
  }
  render(); requestAnimationFrame(tick); if (desktop) setInterval(poll, 1000);
}
function showUpdate(s) {
  if ($('#update-status')) $('#update-status').textContent = `Version ${s.version || ''} · ${s.message || s.status}${s.lastChecked ? ` Last checked: ${new Date(s.lastChecked).toLocaleString()}.` : ''}`;
  const b = $('[data-action="install-update"]'); if (b) b.disabled = s.status !== 'ready';
}
let lastHeartbeat = 0;
for (const event of ['pointerdown', 'keydown', 'wheel']) document.addEventListener(event, () => {
  if (desktop && Date.now() - lastHeartbeat > 1000) { lastHeartbeat = Date.now(); api('heartbeat').catch(() => {}); }
}, { passive: true });
init();
