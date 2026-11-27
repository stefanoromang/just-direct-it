# Just Direct it 0.3.0 verification — 26 November 2026

## Final scope: 100% video editor

The user explicitly removed model/LLM/generation scope during implementation. Navigation now has **My movie, Projects, Settings** only. The model catalog, its backend/download/search commands, Draw Things adapters, online providers, Ollama, AI director, catalog refresh script and old generator integration tests were deleted from current application source. They were not merely hidden. Application-update downloading remains purpose-limited to signed app releases.

Bundled offline speech recognition remains solely for automatic captions. Fixed components are included in the installer; no runtime weight download, picker, setup, folder scan or provider connection is exposed. Build tooling downloads pinned/checksummed source and speech data. Existing user model files are not deleted. Legacy metadata gets a backup before migration; ordinary source media is retained.

## Passed locally

- **20 unit/integration tests**, including actual audio/video exports, subtitle rendering, built-in speech recognition, speed-aware split/undo/redo limits, pause-cut math, project-boundary validation, subtitle literal escaping and output geometry, release signing and existing updater security checks.
- Real 6.24-second speech test transcribed in 0.33 seconds on this Apple Silicon Mac after loading a small quantized base speech component. It misheard the app's proper name (“Just Directed”), demonstrating why review is required. This one fixture is not a general throughput/accuracy guarantee.
- Automatic-caption test recognizes “country” in the public JFK speech fixture, returns nonempty real timed blocks, and removes scratch files. Build/runtime integrity checks cover the fixed speech data.
- Export fixture: speed 2×, reverse, rotation, mirror, fit framing, brightness/contrast/saturation, effect, scene fades, music with start/fades and sidechain ducking, noise/speech processing, title/caption overlay, 4:5 output and 24 fps. Output media streams/geometry/duration are probed. Separate fixture verifies switchable subtitle tracks.
- Audio-only caption preparation renders a 16 kHz mono WAV with the edited scene timing/crossfades; it does not encode video first.
- Actual Electron Easy-mode test: import directly to storyboard, duplicate/undo/redo, speed and mirror controls, titles/captions persisted, accessibility preference changes, 100-tool search, real MP4 export, safe close with last-second project-name save.
- **axe-core scans report zero violations** for the empty workspace, caption editing, large-text/high-contrast narrow workspace, export dialog and editor-only settings under WCAG 2 A/AA, 2.1 A/AA and 2.2 AA tags. This is automated coverage, not a comprehensive screen-reader/WCAG certification.
- Responsive document-width checks at 1440, 1024, 768 and 390; no horizontal document overflow. Storyboard itself can scroll.
- Model-related IPC regression: `models`, `onlineModels`, `generate`, `routeModels`, `download`, `searchHuggingFace`, `setupCaptions` all reject as unknown editor operations. Bootstrap no longer exposes catalog/recommendations/settings/provider metadata.
- Migration fixture: old workspace backed up and migrated; an external model-folder sentinel and old catalog file remain untouched/unread, and the movie name survives.
- Runtime dependency audit: zero vulnerabilities. Existing six moderate electron-builder/minimatch build-tool advisories remain; no untested forced major overrides.

## Feature inventory honesty

`docs/FEATURES-100.md` / the in-app tool finder list **100 granular capabilities**: 90 editing/accessibility/project controls (including pre-existing features), ten complex unfinished systems explicitly marked Planned. This is **not** 100 newly implemented professional editor systems and not a telemetry-derived ranking. Official-source research covers a bounded set of editors, not “every editor.”

## Remaining limits

- Sequential single visual track, one soundtrack; no general layer/keyframe compositor, tracking, segmentation/background removal, multicam, animated word highlighting, screen capture or proxies.
- Preview is source-cut/transform/text plus approximate grading. Final transitions/fades, effects and mixed audio process on export. Reverse preview seeks backward. Per-frame visual equivalence has not been exhaustively certified.
- Reverse is bounded to 60 source seconds per scene because FFmpeg buffers reversed media. High-resolution reverse can still use substantial memory.
- Single-pass loudness targets −16 LUFS; not a measured broadcast certification. Portrait dimensions use even rounding, e.g. 608×1080. 4K output is not AI detail restoration.
- Recognition needs human review; proper names, accents/noisy audio and silent audio can be misrecognized. Caption block splits have explicitly approximate timing, not invented word-level alignment.
- OS signing/notarization is not configured. FFmpeg/FFprobe remain external tools on Mac/Windows/AppImage; Debian declares the package dependency.
- Full manual VoiceOver/NVDA testing, hours-long 4K workloads and all combinations of transitions/effects have not been exhaustively tested.
- New schema-2 projects must not be saved in the old 0.2.x app. The old released app lacks new field preservation. Migration keeps backups and does not delete assets/model weights.

## Distribution checks

The platform workflow is configured to build the portable caption engine from pinned v1.8.4 source plus fixed speech data, then run tests and packaged editor launch checks. Publication requires all platforms and a signed manifest. The 0.3.0 release workflow has **not** been published/run remotely in this task; Windows/Linux/Intel packages for this revision are not declared verified.

- Local Apple Silicon 0.3.0 package builds and launches. Package inspection confirms no `desktop/models.cjs`, `desktop/engines.cjs` or `catalog.json`, and includes fixed caption engine/data plus both licenses.
- Actual packaged UI recognition test imports the public JFK audio fixture, chooses it as the source, clicks **Make captions from audio**, and persists three timed caption blocks containing the spoken word “country”. This completed in about 1.35 seconds locally, with no setup or runtime model download; this is one fixture, not a speed guarantee.
- Installed the editor-only app at `~/Applications/Just Direct it.app`, verified 0.3.0/captions readiness/no catalog on the real user workspace, and reopened it. Source media was preserved. The previous 0.2.1 app was retained as a rollback copy in `~/Applications/` and should not be used to save new schema-2 projects.
- The public GitHub release remains 0.2.1 until an explicit publication of 0.3.0. The installed 0.3.0 will not downgrade itself to that older release.
