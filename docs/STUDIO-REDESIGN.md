# Desktop studio redesign

User direction: desktop studio, easy to use, original branding, no AI control, MP4 plus additional real export formats. Implementation stays in the existing Electron/JavaScript/FFmpeg stack and preserves schema-2 projects.

## Design contract

- A compact header, named tool categories, media/tool library on the left, preview in the center, selected-clip inspector on the right, and time-scaled sequence below. Narrow windows stack these surfaces without hiding editing controls.
- Use the supplied logo's navy/cyan/coral palette, dark mode only. No copied competitor branding, assets or templates. Effects, transitions and filters expose existing render capabilities, not invented tools.
- Preserve source files, project autosave, Undo/Redo, local captions, batch actions, accessibility preferences and safe close. Show the real single-sequence/one-soundtrack model rather than pretending to support layered compositing.
- Export MP4/MOV (H.264/AAC), MKV (H.264/AAC) and WebM (VP9/Opus). Container-specific switchable subtitles; always retain SRT sidecars when captions exist. Reject unknown formats before rendering. Never overwrite existing exports.
- Keep How to use available, with the creator story inside it. Do not introduce AI control, provider setup or downloads. Keep the existing free-editor scope; this redesign does not change licensing or publish a release.
- Credit five established cross-platform editors as workflow inspirations with official sources and qualifications, not an objective popularity ranking or affiliation.

## Work checklist

- [x] Add and verify all four output containers, codecs, subtitles and invalid-input rejection.
- [x] Build the studio layout, working visual tool choices, inspector and time-scaled sequence.
- [x] Preserve existing covered editing flows; test click paths, Undo, saving and exports.
- [x] Update How to use, creator-story placement and repository documentation.
- [x] Run unit/integration, desktop/accessibility/responsive checks, dependency audit and local packaging.
- [x] Review the complete diff and record evidence/remaining limitations in `STUDIO-VERIFICATION.md`.
- [x] User approved GitHub source/documentation publication and fresh native verification.
- [ ] Separate user approval before installed-app replacement or a new release.
