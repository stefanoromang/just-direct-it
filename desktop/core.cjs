const os = require('node:os');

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
function validateProject(input, assets) {
  if (!input || !Array.isArray(input.clips) || input.clips.length > 100) throw new Error('Project must contain at most 100 clips.');
  const clips = input.clips.map(c => {
    const asset = assets.find(a => a.id === c.assetId);
    if (!asset || !['video', 'image'].includes(asset.type)) throw new Error('Timeline source is unavailable.');
    const start = number(c.start, 0, asset.type === 'image' ? 0 : asset.duration, 'In point');
    const duration = number(c.duration, 0.1, 3600, 'Clip duration');
    if (asset.type !== 'image' && start + duration > asset.duration + 0.05) throw new Error('Trim extends beyond source media.');
    const speed = number(c.speed ?? 1, 0.25, 4, 'Speed');
    if (c.reverse && duration > 60) throw new Error('Reverse uses extra memory. Split this scene to 60 source seconds or less first.');
    const fadeIn = number(c.fadeIn ?? 0, 0, Math.min(5, duration / speed / 2), 'Fade in');
    const fadeOut = number(c.fadeOut ?? 0, 0, Math.min(5, duration / speed / 2), 'Fade out');
    return { id: filename(c.id), assetId: asset.id, start, duration, motion: Boolean(c.motion), speed, volume: number(c.volume ?? 1, 0, 2, 'Source volume'), mute: Boolean(c.mute), reverse: Boolean(c.reverse), flipH: Boolean(c.flipH), flipV: Boolean(c.flipV), rotate: [0, 90, 180, 270].includes(c.rotate ?? 0) ? (c.rotate || 0) : 0, framing: ['fill', 'fit'].includes(c.framing) ? c.framing : 'fill', fadeIn, fadeOut, brightness: number(c.brightness ?? 0, -0.3, 0.3, 'Brightness'), contrast: number(c.contrast ?? 1, 0.5, 1.8, 'Contrast'), saturation: number(c.saturation ?? 1, 0, 2, 'Saturation'), effect: ['none', 'sharpen', 'blur', 'vignette', 'grain', 'pixelate', 'stabilize'].includes(c.effect) ? c.effect : 'none' };
  });
  if (!TRANSITIONS.includes(input.transition) || !Object.hasOwn(LOOKS, input.look)) throw new Error('Unsupported transition or look.');
  if (!Array.isArray(input.captions || []) || (input.captions || []).length > 5000) throw new Error('Too many or invalid captions.');
  if (new Set(clips.map(c => c.id)).size !== clips.length) throw new Error('Clip IDs must be unique.');
  const captions = (input.captions || []).map(c => ({ start: number(c.start, 0, 36000, 'Caption start'), end: number(c.end, 0, 36000, 'Caption end'), text: text(c.text, 1000) }));
  if (captions.length > 5000 || captions.some(c => c.end <= c.start)) throw new Error('Invalid caption timing.');
  const music = input.musicId ? assets.find(a => a.id === input.musicId && a.type === 'audio') : null;
  if (input.musicId && !music) throw new Error('Soundtrack is unavailable.');
  if (input.schemaVersion > 2) throw new Error('This project was made by a newer app. Update Just Direct it before saving it.');
  const captionStyle = input.captionStyle || {};
  const titles = (input.titles || []);
  if (!Array.isArray(titles) || titles.length > 100) throw new Error('Use at most 100 title overlays.');
  const markers = input.markers || [];
  if (!Array.isArray(markers) || markers.length > 300) throw new Error('Use at most 300 markers.');
  return { schemaVersion: 2, name: text(input.name, 100), clips, transition: input.transition, transitionDuration: number(input.transitionDuration ?? 0.4, 0, 2, 'Transition length'), look: input.look, ratio: ['16:9', '9:16', '1:1', '4:5', '4:3'].includes(input.ratio) ? input.ratio : '16:9', captions, captionStyle: { preset: ['classic', 'bold', 'box', 'yellow'].includes(captionStyle.preset) ? captionStyle.preset : 'classic', size: number(captionStyle.size ?? 24, 16, 48, 'Caption size'), position: ['bottom', 'middle', 'top'].includes(captionStyle.position) ? captionStyle.position : 'bottom', visible: captionStyle.visible !== false }, titles: titles.map(t => { const start = number(t.start, 0, 36000, 'Title start'), end = number(t.end, 0, 36000, 'Title end'); if (end <= start) throw new Error('Title must end after it starts.'); return { start, end, text: text(t.text, 400), position: ['bottom', 'middle', 'top'].includes(t.position) ? t.position : 'middle' }; }), markers: markers.map(m => ({ time: number(m.time, 0, 36000, 'Marker time'), text: text(m.text, 100) })), notes: typeof input.notes === 'string' && input.notes.length <= 10000 ? input.notes : '', musicId: music?.id || null, musicVolume: number(input.musicVolume ?? 0.25, 0, 1, 'Music volume'), musicStart: number(input.musicStart ?? 0, 0, music?.duration ?? 0, 'Music start'), musicFade: number(input.musicFade ?? 0, 0, 5, 'Music fade'), duckMusic: Boolean(input.duckMusic), denoise: Boolean(input.denoise), voiceEnhance: Boolean(input.voiceEnhance), normalize: input.normalize !== false };
}
function timestamp(seconds, separator = ',') {
  let ms = Math.round(seconds * 1000); const h = Math.floor(ms / 3600000); ms %= 3600000; const m = Math.floor(ms / 60000); ms %= 60000; const s = Math.floor(ms / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${separator}${String(ms % 1000).padStart(3, '0')}`;
}
function srt(captions) { return captions.map((c, i) => `${i + 1}\n${timestamp(c.start)} --> ${timestamp(c.end)}\n${c.text.replace(/\r/g, '')}\n`).join('\n'); }
function parseSrt(source) {
  if (!source.trim()) return [];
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
module.exports = { TRANSITIONS, LOOKS, text, number, filename, validateProject, timestamp, srt, parseSrt, hardware };
