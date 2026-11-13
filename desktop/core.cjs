const os = require('node:os');
const path = require('node:path');

const TRANSITIONS = ['cut', 'fade', 'dissolve', 'wipeleft', 'wiperight', 'slideleft', 'slideright', 'circleopen', 'circleclose', 'fadeblack', 'fadewhite', 'radial', 'smoothleft', 'smoothright', 'pixelize'];
const LOOKS = {
  natural: 'null',
  cinematic: 'eq=contrast=1.08:saturation=0.9,colorbalance=bs=0.025:rh=0.025',
  warm: 'colortemperature=temperature=5800,eq=saturation=1.05',
  monochrome: 'hue=s=0,eq=contrast=1.12',
  vivid: 'eq=saturation=1.25:contrast=1.05',
  soft: 'eq=contrast=0.95:saturation=0.9',
};
function text(value, max = 12000) {
  if (typeof value !== 'string' || !value.trim() || value.length > max || value.includes('\0')) throw new Error('Enter valid text.');
  return value.trim();
}
function number(value, min, max, label) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) throw new Error(`${label} must be between ${min} and ${max}.`);
  return value;
}
function filename(value) {
  if (typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9_. -]{0,190}$/.test(value) || value === '.' || value === '..') throw new Error('Invalid filename.');
  return value;
}
function kind(model) {
  const family = `${model.version || ''} ${model.name}`;
  if (/seedvr|upscal/i.test(family)) return 'enhance';
  if (/text-to-image|image generation|anime concepts/i.test(model.note || '') && !/text-to-video|image-to-video/i.test(model.note || '')) return 'image';
  return /wan|ltx|hunyuan.?video|svd|longcat.?video|minimax.?h3|pika.?h3/i.test(family) ? 'video' : 'image';
}
function dependencies(model) {
  return [...new Set([model.file, ...['text_encoder', 'autoencoder', 'clip_encoder', 't5_encoder', 'image_encoder', 'diffusion_mapping'].map(k => model[k]), ...(model.additional_clip_encoders || []), ...(model.stage_models || [])].filter(Boolean))].map(filename);
}
function fit(model, hardware, sizes = {}) {
  const bytes = dependencies(model).reduce((n, file) => n + (sizes[file] || 0), 0);
  const known = dependencies(model).every(file => sizes[file] > 0);
  // shortcut: memory fit is a conservative estimate, replace with engine benchmarks before guaranteeing a workload.
  const memoryGB = Math.ceil(bytes / 2 ** 30 * (kind(model) === 'video' ? 1.8 : 1.5) + (kind(model) === 'video' ? 10 : 4));
  const accelerated = hardware.platform === 'darwin' && hardware.arch === 'arm64';
  return { bytes, memoryGB, known, status: !accelerated ? 'engine-needed' : !known ? 'unknown' : memoryGB > hardware.memoryGB * 0.8 ? 'heavy' : 'fits', reason: !accelerated ? 'Draw Things requires an Apple Silicon Mac; another engine is needed on this computer.' : !known ? 'Some file sizes are unknown. Memory fit is unverified.' : `Estimated ${memoryGB} GB working memory; resolution, frames and engine version can change this.` };
}
function recommend(models, hardware, sizes, intent = 'image') {
  const target = intent === 'video' ? 'video' : intent === 'enhance' ? 'enhance' : 'image';
  return models.filter(m => kind(m) === target && !m.remote_api_model_config).map(m => {
    const f = fit(m, hardware, sizes);
    let score = f.status === 'fits' ? 40 : f.status === 'heavy' ? -50 : 0;
    if (m.installed) score += 60;
    if (/z_image_turbo|flux_2_klein_4b|ltx_2\.3.*distilled|seedvr2_7b/i.test(m.file)) score += 70;
    if (/q8p|i8x/.test(m.file) && hardware.memoryGB >= 64) score += 10;
    if (/q6p|q5p|i4x/.test(m.file) && hardware.memoryGB < 32) score += 15;
    if (/deprecated/i.test(m.name) || m.deprecated) score -= 100;
    return { ...m, kind: target, fit: f, score };
  }).sort((a, b) => b.score - a.score || a.name.localeCompare(b.name)).slice(0, 3);
}
function validateProject(input, assets) {
  if (!input || !Array.isArray(input.clips) || input.clips.length > 100) throw new Error('Project must contain at most 100 clips.');
  const clips = input.clips.map(c => {
    const asset = assets.find(a => a.id === c.assetId);
    if (!asset || !['video', 'image'].includes(asset.type)) throw new Error('Timeline source is unavailable.');
    const start = number(c.start, 0, asset.type === 'image' ? 0 : asset.duration, 'In point');
    const duration = number(c.duration, 0.1, 3600, 'Clip duration');
    if (asset.type !== 'image' && start + duration > asset.duration + 0.05) throw new Error('Trim extends beyond source media.');
    return { id: filename(c.id), assetId: asset.id, start, duration, motion: Boolean(c.motion) };
  });
  if (!TRANSITIONS.includes(input.transition) || !Object.hasOwn(LOOKS, input.look)) throw new Error('Unsupported transition or look.');
  if (!Array.isArray(input.captions || []) || (input.captions || []).length > 5000) throw new Error('Too many or invalid captions.');
  if (new Set(clips.map(c => c.id)).size !== clips.length) throw new Error('Clip IDs must be unique.');
  const captions = (input.captions || []).map(c => ({ start: number(c.start, 0, 36000, 'Caption start'), end: number(c.end, 0, 36000, 'Caption end'), text: text(c.text, 1000) }));
  if (captions.length > 5000 || captions.some(c => c.end <= c.start)) throw new Error('Invalid caption timing.');
  const music = input.musicId ? assets.find(a => a.id === input.musicId && a.type === 'audio') : null;
  if (input.musicId && !music) throw new Error('Soundtrack is unavailable.');
  return { name: text(input.name, 100), clips, transition: input.transition, look: input.look, ratio: ['16:9', '9:16', '1:1'].includes(input.ratio) ? input.ratio : '16:9', captions, musicId: music?.id || null, musicVolume: number(input.musicVolume ?? 0.25, 0, 1, 'Music volume'), normalize: input.normalize !== false };
}
function localPlan(prompt, project, assets) {
  prompt = text(prompt);
  const p = structuredClone(project);
  const actions = [];
  if (/cinematic|film/i.test(prompt)) { p.look = 'cinematic'; actions.push('Apply the cinematic color look.'); }
  if (/black.and.white|monochrome/i.test(prompt)) { p.look = 'monochrome'; actions.push('Use a monochrome look.'); }
  if (/warm|golden/i.test(prompt)) { p.look = 'warm'; actions.push('Use a warmer color grade.'); }
  if (/vertical|reel|tiktok|shorts|9:16/i.test(prompt)) { p.ratio = '9:16'; actions.push('Reframe to vertical 9:16 (center crop; review subjects).'); }
  if (/square|1:1/i.test(prompt)) { p.ratio = '1:1'; actions.push('Reframe to square.'); }
  if (/fade|dissolve|smooth|cinematic/i.test(prompt)) { p.transition = 'fade'; actions.push('Add 0.4-second crossfades where clips are long enough.'); }
  if (/hard.cut|no.transition/i.test(prompt)) { p.transition = 'cut'; actions.push('Use straight cuts.'); }
  if (/animate|motion|ken.burns/i.test(prompt)) { p.clips.forEach(c => { c.motion = true; }); actions.push('Add slow push-in motion to still images.'); }
  const seconds = prompt.match(/(?:each|clips?|shots?)\s*(?:to|at|of|for)?\s*(\d+(?:\.\d+)?)\s*(?:s\b|seconds?)/i);
  if (seconds) { const d = number(Number(seconds[1]), 0.1, 60, 'Shot length'); p.clips.forEach(c => { c.duration = Math.min(c.duration, d); }); actions.push(`Trim shots to at most ${d} seconds.`); }
  if (/music|soundtrack/i.test(prompt)) { const a = assets.find(a => a.type === 'audio'); if (a) { p.musicId = a.id; actions.push(`Use ${a.name} as the soundtrack.`); } }
  if (/caption|subtitle/i.test(prompt)) actions.push('Generate or import captions in the Captions panel, then review the words before export.');
  return { summary: actions.length ? 'Suggested edits are ready for your review.' : 'I can plan shots, but need an AI director for broader instructions. Try “cinematic, vertical, smooth fades, trim each shot to 3 seconds”.', actions, project: p, shots: prompt.split(/[.!?\n]+/).filter(s => s.trim()).slice(0, 6).map((s, i) => ({ title: `Shot ${i + 1}`, prompt: s.trim() })), source: 'Local rules · no cloud request' };
}
function timestamp(seconds, separator = ',') {
  let ms = Math.round(seconds * 1000); const h = Math.floor(ms / 3600000); ms %= 3600000; const m = Math.floor(ms / 60000); ms %= 60000; const s = Math.floor(ms / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${separator}${String(ms % 1000).padStart(3, '0')}`;
}
function srt(captions) { return captions.map((c, i) => `${i + 1}\n${timestamp(c.start)} --> ${timestamp(c.end)}\n${c.text.replace(/\r/g, '')}\n`).join('\n'); }
function parseSrt(source) {
  const out = [];
  for (const block of source.replace(/\r/g, '').trim().split(/\n\s*\n/)) {
    const m = block.match(/(?:^|\n)(\d{2}):(\d{2}):(\d{2})[,.](\d{3})\s*-->\s*(\d{2}):(\d{2}):(\d{2})[,.](\d{3})[^\n]*\n([\s\S]+)/);
    if (!m) throw new Error('Invalid SRT block.');
    const time = i => Number(m[i]) * 3600 + Number(m[i + 1]) * 60 + Number(m[i + 2]) + Number(m[i + 3]) / 1000;
    if (time(5) <= time(1)) throw new Error('Caption ends before it starts.');
    out.push({ start: time(1), end: time(5), text: text(m[9], 1000) });
  }
  return out;
}
function hardware() { return { platform: os.platform(), arch: os.arch(), cpu: os.cpus()[0]?.model || os.arch(), cores: os.cpus().length, memoryGB: Math.round(os.totalmem() / 2 ** 30), freeGB: Math.round(os.freemem() / 2 ** 30), os: `${os.type()} ${os.release()}` }; }
module.exports = { TRANSITIONS, LOOKS, text, number, filename, kind, dependencies, fit, recommend, validateProject, localPlan, timestamp, srt, parseSrt, hardware };
