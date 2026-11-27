import { outputDuration, durationOf } from './editor.mjs';
export function filterMedia(assets, query = '', type = 'all', sort = 'recent') {
  const list = assets.filter(a => (type === 'all' || a.type === type) && a.name.toLocaleLowerCase().includes(query.toLocaleLowerCase()));
  return sort === 'name' ? list.sort((a,b) => a.name.localeCompare(b.name)) : sort === 'duration' ? list.sort((a,b) => a.duration - b.duration) : list;
}
export function duplicateScenes(project, ids, uuid) {
  const selected = new Set(ids), count = project.clips.filter(c => selected.has(c.id)).length;
  if (!count) throw new Error('Select one or more scenes first.');
  if (project.clips.length + count > 100) throw new Error('That would exceed 100 scenes. Nothing changed.');
  project.clips = project.clips.flatMap(c => selected.has(c.id) ? [c, { ...structuredClone(c), id: uuid() }] : [c]);
}
const STYLE_KEYS = ['motion','flipH','flipV','rotate','framing','brightness','contrast','saturation','effect'];
export function copyStyle(clip) { if (!clip) throw new Error('Choose a scene first.'); return Object.fromEntries(STYLE_KEYS.filter(k => clip[k] !== undefined).map(k => [k, clip[k]])); }
export function pasteStyle(project, ids, style) {
  if (!style) throw new Error('Copy a scene look first.');
  const selected = project.clips.filter(c => ids.includes(c.id)); if (!selected.length) throw new Error('Select scenes to receive the look.');
  for (const clip of selected) Object.assign(clip, Object.fromEntries(STYLE_KEYS.map(k => [k, style[k] ?? ({framing:'fill',effect:'none',contrast:1,saturation:1}[k] ?? (['motion','flipH','flipV'].includes(k) ? false : 0))])));
}
export function paceScenes(project, seconds) {
  if (![2,4,6].includes(seconds)) throw new Error('Choose a supported pace.');
  project.clips.forEach(c => { c.duration = Math.min(c.duration, seconds * (c.speed || 1)); const max = Math.min(5, outputDuration(c)/2); c.fadeIn = Math.min(c.fadeIn || 0,max); c.fadeOut = Math.min(c.fadeOut || 0,max); });
}
export function captionIssues(project) {
  const sorted = project.captions.map((c,index) => ({...c,index})).sort((a,b) => a.start-b.start), issues = [];
  let latestEnd=0;
  for (const c of sorted) {
    if (c.start < latestEnd) issues.push({index:c.index,message:`Caption ${c.index+1} overlaps an earlier caption.`});
    if (c.end > durationOf(project)+.05) issues.push({index:c.index,message:`Caption ${c.index+1} extends beyond the movie.`});
    latestEnd = Math.max(latestEnd,c.end);
  }
  return issues;
}
export function preflight(project, assets) {
  const warnings = captionIssues(project).map(i => i.message);
  if (!project.clips.length) warnings.push('Add a video or photo before saving a movie.');
  for (const [i,c] of project.clips.entries()) { const a=assets.find(a=>a.id===c.assetId); if(!a)warnings.push(`Scene ${i+1} has no registered source.`);else if(a.type==='video'&&a.width<1280)warnings.push(`Scene ${i+1} starts below HD width; exporting larger does not add detail.`);if(c.reverse)warnings.push(`Scene ${i+1} uses Reverse, which can take extra memory and time.`); }
  if(project.titles.some(t=>t.end>durationOf(project)))warnings.push('A title extends beyond the movie and will be cut off.');
  return [...new Set(warnings)];
}
export const exportPresets = {
  youtube: { label:'YouTube / TV',ratio:'16:9',resolution:1080,fps:30,quality:'balanced' },
  shorts: { label:'Reels / Shorts',ratio:'9:16',resolution:1080,fps:30,quality:'balanced' },
  square: { label:'Square post',ratio:'1:1',resolution:1080,fps:30,quality:'balanced' },
  review: { label:'Quick review',ratio:'16:9',resolution:720,fps:24,quality:'draft' },
};
export const newFeatures = [
  ['Media search','Find imported files by name.'],['Media type filters','Show videos, photos or audio.'],['Media sorting','Sort by name or duration.'],['Source-only preview','Preview a media file without replacing your movie.'],
  ['Select multiple scenes','Use explicit selection checkboxes.'],['Batch scene removal','Remove selected scenes with a review step.'],['Batch scene duplication','Duplicate selected scenes in order.'],['Copy scene look','Copy picture settings without copying trims or sound.'],['Paste look to scenes','Apply the copied look to selected scenes.'],
  ['Compact storyboard','Switch between roomy and compact scene cards.'],['Loop playback','Repeat the movie preview.'],['Before / after picture','Compare the source against picture adjustments.'],['Safe-area guides','Keep titles inside a visible preview guide.'],
  ['Save a still frame','Export a source frame as PNG.'],['Export the movie audio','Save a WAV of the edited final mix.'],['Pre-export checks','Review timing, source and output warnings.'],['Social export presets','Choose YouTube, Shorts, square or quick review.'],['Pacing shortcuts','Trim scenes to a 2, 4 or 6 second maximum.'],['Saved-project search','Find timeline copies by name.'],['Caption timing check','Find overlaps and captions past the movie end.'],
];
