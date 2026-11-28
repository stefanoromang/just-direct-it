export const outputDuration = clip => clip.duration / (clip.speed || 1);
export const overlapFor = project => project.transition === 'cut' || project.clips.length < 2 ? 0 : Math.min(project.transitionDuration ?? 0.4, ...project.clips.map(c => outputDuration(c) / 3));
export const durationOf = project => project.clips.reduce((n, c) => n + outputDuration(c), 0) - overlapFor(project) * Math.max(0, project.clips.length - 1);
export function clampFades(clip) {
  const max = Math.min(5, outputDuration(clip) / 2);
  clip.fadeIn = Math.min(clip.fadeIn || 0, max);
  clip.fadeOut = Math.min(clip.fadeOut || 0, max);
}
export function locate(project, time) {
  let start = 0;
  for (const clip of project.clips) { if (time < start + outputDuration(clip)) return { clip, local: time - start, start }; start += outputDuration(clip) - overlapFor(project); }
  return null;
}
export class History {
  constructor(project, limit = 60) { this.current = structuredClone(project); this.past = []; this.future = []; this.limit = limit; }
  record(project) { if (JSON.stringify(project) === JSON.stringify(this.current)) return; this.past.push(this.current); if (this.past.length > this.limit) this.past.shift(); this.current = structuredClone(project); this.future = []; }
  undo() { if (!this.past.length) return null; this.future.push(this.current); this.current = this.past.pop(); return structuredClone(this.current); }
  redo() { if (!this.future.length) return null; this.past.push(this.current); this.current = this.future.pop(); return structuredClone(this.current); }
}
export function splitClip(project, id, position, assets, uuid) {
  const at = locate(project, position);
  if (!at || at.clip.id !== id) throw new Error('Select the scene under the playhead.');
  const clip = at.clip, consumed = at.local * (clip.speed || 1);
  if (consumed < 0.1 || clip.duration - consumed < 0.1) throw new Error('Move the playhead away from the scene’s edges to split it.');
  if (clip.reverse) throw new Error('Turn off Reverse before splitting this scene.');
  const next = { ...structuredClone(clip), id: uuid(), start: assets.find(a => a.id === clip.assetId)?.type === 'image' ? 0 : clip.start + consumed, duration: clip.duration - consumed };
  clip.duration = consumed; project.clips.splice(project.clips.indexOf(clip) + 1, 0, next);
  clampFades(clip); clampFades(next);
  return next.id;
}
export function addMedia(project, items, uuid) {
  const room = 100 - project.clips.length;
  const visuals = items.filter(a => a.type !== 'audio');
  if (visuals.length > room) throw new Error(`This project has room for ${room} more scenes. Nothing was added.`);
  for (const asset of items) {
    if (asset.type === 'audio') { project.musicId = asset.id; continue; }
    project.clips.push({ id: uuid(), assetId: asset.id, start: 0, duration: asset.type === 'image' ? 5 : Math.min(3600, asset.duration), motion: false });
  }
}
export function shiftCaptions(captions, delta) {
  if (!Number.isFinite(delta) || captions.some(c => c.start + delta < 0 || c.end + delta > 36000)) throw new Error('The shift would move captions outside the supported timeline.');
  return captions.map(c => ({ ...c, start: +(c.start + delta).toFixed(3), end: +(c.end + delta).toFixed(3) }));
}
export function keepSpeech(clip, silences, minimum = 0.35, uuid = () => crypto.randomUUID()) {
  if (clip.reverse || (clip.speed || 1) !== 1) throw new Error('Reset speed and Reverse before removing pauses.');
  const start = clip.start, end = start + clip.duration;
  let cursor = start;
  const scenes = [];
  for (const s of silences) {
    const left = Math.max(start, s.start + 0.12), right = Math.min(end, s.end - 0.12);
    if (right <= left || right <= cursor) continue;
    if (left - cursor >= minimum) scenes.push({ ...clip, id: uuid(), start: cursor, duration: left - cursor });
    cursor = Math.max(cursor, right);
  }
  if (end - cursor >= minimum) scenes.push({ ...clip, id: uuid(), start: cursor, duration: end - cursor });
  if (!scenes.length) throw new Error('No speech sections were found. The original scene was kept.');
  scenes.forEach(clampFades);
  return scenes;
}
