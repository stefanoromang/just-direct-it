const outputDuration = clip => clip.duration / (clip.speed || 1);
const overlapFor = project => project.transition === 'cut' || project.clips.length < 2 ? 0 : Math.min(project.transitionDuration ?? 0.4, ...project.clips.map(c => outputDuration(c) / 3));
const durationOf = project => project.clips.reduce((n, c) => n + outputDuration(c), 0) - overlapFor(project) * Math.max(0, project.clips.length - 1);
function tempo(speed) { const filters = []; while (speed < 0.5) { filters.push('atempo=0.5'); speed /= 0.5; } while (speed > 2) { filters.push('atempo=2'); speed /= 2; } return [...filters, `atempo=${speed}`].join(','); }
function audioFilter(clip, project, silence = false) {
  const length = outputDuration(clip);
  return [!silence && clip.reverse ? 'areverse' : '', !silence ? tempo(clip.speed || 1) : '', `volume=${silence || clip.mute ? 0 : clip.volume ?? 1}`, project.denoise ? 'afftdn=nf=-25' : '', project.voiceEnhance ? 'highpass=f=80,lowpass=f=12000,acompressor=threshold=0.125:ratio=2:attack=20:release=250' : '', clip.fadeIn ? `afade=t=in:d=${clip.fadeIn}` : '', clip.fadeOut ? `afade=t=out:st=${Math.max(0, length - clip.fadeOut)}:d=${clip.fadeOut}` : '', 'aresample=48000,aformat=sample_fmts=fltp:channel_layouts=stereo,apad'].filter(Boolean).join(',');
}
module.exports = { outputDuration, overlapFor, durationOf, tempo, audioFilter };
