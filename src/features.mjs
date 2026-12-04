import { newFeatures } from './complete.mjs';
// Availability inventory, not a measured popularity ranking. The baseline has ten groups of ten.
const groups = [
  ['Getting started', 'tab:media', [
    ['Desktop studio workspace','view:studio'], ['Timeline scene selection','tab:edit'], ['Add videos and photos','import-easy'], ['Add audio files','import'], ['Add all imported visuals','add-all'], ['Quick photo slideshow','slideshow'], ['Import mixed media formats','import'], ['Original files kept unchanged','help'], ['Auto-save current project','save-copy'], ['Save a named project copy','save-copy']
  ]],
  ['Scene editing', 'tab:edit', [
    ['Undo the last edit','undo'], ['Redo an undone edit','redo'], ['Trim scene start'], ['Trim scene length'], ['Split at playhead'], ['Remove before playhead'], ['Remove after playhead'], ['Duplicate a scene'], ['Reorder scenes with buttons'], ['Remove a scene without deleting its source']
  ]],
  ['Time and motion', 'tab:edit', [
    ['Slow motion'], ['Fast motion'], ['Preserve speech pitch on speed changes'], ['Reverse playback'], ['Gentle photo zoom'], ['Step one frame backward','frame-back'], ['Step one frame forward','frame-next'], ['Seek with keyboard or slider','help'], ['Find long silent pauses','find-pauses'], ['Review and remove silent pauses','find-pauses']
  ]],
  ['Picture', 'tab:edit', [
    ['Rotate a scene'], ['Mirror horizontally'], ['Flip vertically'], ['Fit the whole picture'], ['Fill the output frame'], ['Adjust brightness'], ['Adjust contrast'], ['Adjust color intensity'], ['Reset picture changes'], ['Basic camera-shake reduction']
  ]],
  ['Looks and transitions', 'tab:transitions', [
    ['Whole-movie color looks','tab:filters'], ['Monochrome look','tab:filters'], ['Warm color look','tab:filters'], ['Crossfade between scenes'], ['Wipe and slide transitions'], ['Circle and radial transitions'], ['Fade through black or white'], ['Adjust transition length'], ['Fade a scene in or out','tab:edit'], ['Blur, sharpen, grain, vignette and pixel effects','tab:effects']
  ]],
  ['Sound', 'tab:sound', [
    ['Preserve original scene sound'], ['Mute one scene','tab:edit'], ['Mute or restore all scenes'], ['Adjust scene volume','tab:edit'], ['Add a looping music track'], ['Choose music start point'], ['Adjust music level'], ['Fade music in and out'], ['Duck music under speech'], ['Reduce steady noise, clarify voice and normalize loudness']
  ]],
  ['Captions', 'tab:captions', [
    ['Generate captions from speech','transcribe','Built in · offline'], ['Caption an imported audio file','tab:captions'], ['Choose or detect spoken language'], ['Import SRT subtitles','import-captions'], ['Type or correct caption text'], ['Edit caption start and end'], ['Split and merge caption blocks'], ['Caption style, size and position'], ['Shift all captions and find/replace words'], ['Save SRT, WebVTT or transcript']
  ]],
  ['Text and delivery', 'tab:text', [
    ['Title overlays'], ['Lower-third name labels'], ['Closing credits'], ['Private project notes'], ['Timeline reminders / markers'], ['Widescreen, portrait, square and classic shapes','tab:finish'], ['MP4, MOV, MKV and WebM output up to 4K','export'], ['24, 30 or 60 fps export','export'], ['Fast draft / balanced / high-quality export','export'], ['Burned-in or switchable subtitles with SRT sidecar','export']
  ]],
  ['Comfort and project safety', 'accessibility', [
    ['Larger text and controls'], ['High-contrast interface'], ['Reduced interface motion'], ['Keyboard-only operation and visible focus','help'], ['Plain-language help and shortcut list','help'], ['Find tools by name','feature-list'], ['Open a saved movie project','view:projects'], ['Safe close saves pending edits','help'], ['Signed automatic app updates','view:settings'], ['Free export with no watermark or account','export']
  ]],
  ['Advanced systems not built yet', null, [
    ['Background removal',null,'Planned'], ['Object / motion tracking',null,'Planned'], ['Green-screen compositing',null,'Planned'], ['Multicam synchronization',null,'Planned'], ['Layered video compositing',null,'Planned'], ['Keyframe curve editor',null,'Planned'], ['Variable speed ramps',null,'Planned'], ['Built-in screen and webcam recording',null,'Planned'], ['Animated word highlighting',null,'Planned'], ['Low-resolution editing proxies',null,'Planned']
  ]]
];
const featureActions=['tab:media','tab:media','tab:media','tab:media','tab:edit','tab:edit','tab:edit','copy-look','paste-look','compact','loop','compare','guides','save-frame','export-audio','preflight','export','pace-dialog','view:projects','caption-check'];
export const features = [...groups.flatMap(([group, action, rows]) => rows.map(([name, target, status]) => ({ name, group, action: target === null ? null : target || action, status: status || 'Available' }))), ...newFeatures.map(([name],i)=>({name,group:'New in 0.4 · faster everyday editing',action:featureActions[i],status:'Available'}))];
