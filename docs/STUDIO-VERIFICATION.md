# Desktop studio · source verification

This source update redesigns the editor without adding AI control or changing project schema, published installers, update keys or licensing. GitHub source/documentation publication and a fresh native-platform verification run are now authorized. The earlier v0.4.0 download remains the earlier interface/MP4-only build until a new release is explicitly published.

## Implemented

- Media, Audio, Text, Captions, Effects, Transitions, Filters and Canvas categories; a center player, persistent right-hand clip inspector and time-scaled video/caption/soundtrack display.
- New video imports get a small local poster image for media/timeline recognition. A thumbnail failure does not discard an otherwise valid import; earlier workspace assets continue to work with an icon fallback.
- Zoom, scene picker, individual and batch editing, source preview, loop, compare and safe guides. The scene picker provides a readable alternative when very short scenes are narrow in a long sequence. The display represents the actual one-sequence/one-soundtrack engine, not arbitrary multitrack compositing.
- All seven effect choices (including Original), six looks and fifteen transitions (including Cut) route to supported FFmpeg settings. No proprietary asset library, template service or premium feature unlock.
- MP4/MOV/MKV H.264 + AAC and WebM VP9 + Opus. Burned or container-appropriate switchable captions, SRT sidecars, resolution/fps/quality settings and unique output names.
- How to use and the existing creator story in one page. The story action returns to the edit without clearing it. Existing projects remain schema 2.
- Workflow inspiration credits for Kdenlive, Shotcut, OpenShot, Blender Video Sequencer and DaVinci Resolve Free, with source links and free/open-source/proprietary qualifications. No ranking or affiliation claim.

## Checks

Observed local results: **29/29 unit/integration tests passed with no skips**, all four Electron suites passed, Vite production build passed, and **full `npm audit` reported zero vulnerabilities**. A fresh Apple Silicon application package built and passed the packaged launch/captions/removed-IPC smoke check; its temporary output was removed without touching the installed app.

Published source commit: `d20e6e8`. Initial native-platform verification: https://github.com/stefanoromang/just-direct-it/actions/runs/47376781986 . Linux and both Macs passed tests, desktop suites, packaging and packaged launch (plus Debian installation on Linux). Windows failed the interrupted-startup desktop test before packaging.

Diagnostic run for commit `90b1d21`: https://github.com/stefanoromang/just-direct-it/actions/runs/47379812543 . **Final conclusion: success**, completed at **2026-12-04 17:20:50 UTC**. Apple Silicon, Intel Mac, Windows and Linux passed the full audit/test/desktop/package/launch sequence; Linux also installed the Debian package. The Windows trace confirms the forced `ERR_ABORTED` was followed by successful trusted-page loads and working IPC. No production startup code changed between runs: diagnostics alone were added, so this passing attempt does **not** establish the earlier failure's cause or eliminate an intermittent startup-test risk.

Apple Silicon's first diagnostic job was cancelled with **zero steps and no assigned runner**. GitHub's annotation says: “The job was not acquired by Runner of type hosted even after multiple attempts”, with a runner-capacity notice. The job-only retry acquired a runner and passed every check. Publication was correctly skipped because this is manual verification on `main`, not a release tag; no replacement installer was published.

New integration coverage writes and decodes all four formats, inspects audio/video/subtitle codecs and timing, tests burned captions, rejects invalid format values, and renders every effect, transition and look. Desktop coverage exercises category selection, visual settings, copy/paste, split/save, source preview, batch edit/Undo, pacing, scene selection/zoom, actual WebM export, guide navigation, project saving and safe close. A mutation check intentionally changed transition overlap subtraction to addition: the studio timing regression failed, and the original code was restored.

Responsive checks cover 320, 390, 768, 1024 and 1440px. axe-core scans cover the empty workspace, caption editing, high-contrast/large-text narrow view, export dialog, settings and guide. These do not establish formal WCAG certification or manual screen-reader coverage.

Real Electron screenshots: `docs/screenshots/studio-editor.png`, `studio-effects.png`, `studio-export.png`, `studio-guide.png`, `studio-mobile.png`. Scenic footage is temporary Unsplash fixture media. `scripts/studio-screenshots.cjs` refuses to overwrite images; set `JDI_SCREENSHOT_DIR` to a new directory for another capture. Scratch sources are cleaned after use.

## Limits

- Preview remains approximate; final transitions, most effects and audio cleanup render on export. Review a draft before publishing.
- One visual sequence, one soundtrack; existing project bounds and fixed caption/title times still apply. No model/provider setup or AI-control endpoint was added.
- WebM requires libvpx-vp9/libopus. MOV is H.264/AAC, not ProRes or alpha-channel delivery. Subtitle playback depends on the player.
- FFmpeg/FFprobe remain external requirements. Native builds and packaged launches are verified above, but OS signing/notarization and exhaustive customer-machine testing remain unavailable.
- Build tooling uses patched cross-spawn 7.1.2, minimatch 11.0.10 and tar 8.0.2 following the current advisory audit. The tar/minimatch overrides are limited to affected ranges; Node 22+ is required. Packaging verification is required after these changes, not inferred from npm installation.

## Delivery review

The export-format input is checked against a fixed allowlist before any render directory is created. UI text from media/project/caption fields remains escaped. The local thumbnail protocol uses registered asset IDs and the existing filename validator, not caller-supplied paths. No new network listener, cloud service, credential or AI control was introduced. Review also caught and fixed transition-overlap scene selection, accessible control naming and stale MP4-only completion labels.

| Self-check | Score / 5 | Evidence and remaining improvement |
|---|---|---|
| Accuracy | 4 | Four actual containers and codec/subtitle streams verified; individual player support still varies. |
| Completeness | 4 | All four native targets passed verification; manual screen-reader and long-project checks remain open, along with the unexplained earlier Windows startup-test failure. |
| Clarity | 4 | Named categories and contextual inspector; the inspector remains dense on smaller laptops, where it stacks below the player. |
| Actionability | 4 | `npm start` runs the updated source; the installed app and public downloads intentionally remain unchanged. |
| Conciseness | 4 | Existing renderer, validation and editor controls reused with no new runtime library; earlier layout code remains historical and can be removed in a separate cleanup. |

Overall: **4.0 / 5**. Highest-impact follow-up: obtain separate approval for a release and do manual screen-reader/longer real-project checks. The visual result is a direction for the user to judge, not an objective “best editor” claim.
