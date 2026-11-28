# 0.4.0 · brand and twenty-tool verification

## Published release — final result

- Public stable release: https://github.com/stefanoromang/just-direct-it/releases/tag/v0.4.0 . GitHub reports publication at 2026-11-28 00:04:52 UTC.
- Successful workflow: https://github.com/stefanoromang/just-direct-it/actions/runs/46085466195 . macOS arm64, macOS Intel x64, Windows x64 and Ubuntu/Linux x64 built the bundled caption components, passed tests, packaged and launched successfully. Linux also installed the generated Debian package with its declared dependencies.
- Five application downloads are public: Mac arm64/x64 ZIPs, Windows NSIS EXE, Debian DEB and Linux AppImage, plus checksums, Mac helper and signed update manifest.
- Post-publication check fetched the public manifest, verified its Ed25519 signature with the app-pinned public key, and matched sizes and all five SHA-256 values against GitHub's uploaded-asset digests.
- This confirms publication, package launch and integrity—not every customer-machine installer/update lifecycle or exhaustive feature certification. OS signing/notarization remains unavailable.

## Scope

The supplied logo is used in the actual editor and configured as macOS/Windows/Linux icons. Brand colors follow its midnight-blue/cyan/coral character. Creator credit is **Stefano Roman Gunness**. The three-step mission story follows the user's prior brief; no fabricated biography, quotation, customers or testimonials.

Twenty additions are enumerated in `FEATURES-20-NEW.md`. The feature finder now has 120 granular entries, including the original ten explicitly planned advanced systems. This is not a claim of 120 complete new professional editor systems.

The earlier uncommitted editor-only 0.3.0 changes are included in this publication. Model libraries, downloads, provider connections, catalogs, generation and LLM tools remain removed. Fixed offline speech-caption components remain bundled.

## Local checks

- **23 unit/integration tests pass**: real offline recognition, project-boundary checks, subtitle timing/literal escaping, FFmpeg picture/sound/text processing, real PNG frame export, real 48 kHz stereo audio export, multi-scene/clipboard/pacing/media-filter helpers, creator-story shape, and signed-updater/release fixtures.
- Actual Easy editor smoke test passes: import → storyboard → undo/redo → speed/mirror → title/captions → accessible export dialog → actual MP4 export → safe-close persistence.
- Actual twenty-tool smoke test passes for media search/sort/source preview, multiselect/duplication/removal+Undo, copy/paste look, loop/compare/guides, pacing, compact layout, export preflight/presets, caption timing check, actual still-frame and audio-file exports via UI, saved-project search and creator story.
- axe-core scans: zero violations in the earlier empty/caption/large-high-contrast/export/settings surfaces; new creator settings have no serious/critical violations. This is not a full manual screen-reader certification.
- Actual Electron screenshots, not UI mockups: `docs/screenshots/editor.png`, `captions.png`, `export.png`, `story.png`, `mobile.png`. Scenic photos are temporary Unsplash test media, not generated outputs or user footage. Those media and temporary render files are removed after capture.
- Source artwork/icon dimensions and package resources are checked separately during packaging. The source crop/mask is reproducible using `scripts/prepare-brand.py`.
- Local Apple Silicon package builds and launches with `CFBundleIconFile=icon.icns`. Packaged test verifies the creator credit, offline caption readiness and rejection of removed model/generation commands. Native Windows/Linux/Intel builds are validated by the publication workflow rather than assumed from this Mac result.

## Known limits

- Preview remains source-cut plus approximate transforms/grade/text, not the final crossfade/effect/mixed-audio render. Before/after is original-picture comparison only.
- Caption/title times need review after scene removals, reordering or pacing changes. No implicit retiming is claimed.
- Still images export the source frame. WAV export is a PCM container, but enabled filters/normalization intentionally process the audio; it is not an untouched source master.
- Single visual sequence, one soundtrack, bounded undo history and the documented project limits remain. Complex compositing/tracking/keyframes/background removal stay planned.
- FFmpeg/FFprobe remain external tools on Mac/Windows/AppImage. The portable caption engine and fixed speech data ship inside the app; no runtime setup/model download.
- OS signing/notarization is not available. Signed application-update manifests are separate.
- Native-platform CI and final release/publication results are recorded after completion, not inferred from local checks.

## Post-review fixes (source, not a replacement v0.4.0 release)

- Split and pause-removal results now clamp both fades to half of each resulting scene's output duration. The same helper covers manual trim/speed changes, picture reset, trim reset and pacing; backend validation remains strict.
- A regression test covers both split edges at multiple playback speeds and pause removal without mutating the source scene. A real Electron split-and-save check and an FFmpeg export of split faded scenes also pass.
- **24 unit/integration tests pass**, with no skips. All three desktop suites pass sequentially: Easy editing/accessibility/export/safe close, the twenty-tool UI suite, and old-workspace migration/source preservation.
- Desktop tests use the configured temporary directory or the operating system default. Their disposable screenshots no longer overwrite repository images. Linux test launches use the same test-only `--no-sandbox` workaround as the existing packaged smoke test; production launch settings are unchanged.
- Patched `minimatch` 11.0.1 replaces the affected packaging dependencies through a scoped npm override. **The full `npm audit` reports zero vulnerabilities**, including development tools. A fresh Apple Silicon application package builds and passes the packaged launch/captions/removed-IPC checks with that override.
- Release automation now installs media tools explicitly on all platforms, audits all dependencies and runs all desktop suites before packaging. The completed cross-platform result is recorded below. These changes do not alter the already-published v0.4.0 downloads.
- The first expanded run passed Windows/Linux including desktop suites, package launch and Debian installation. Both Mac runners exposed that Homebrew's minimal `ffmpeg` lacks the `ass` filter. CI now installs/links `ffmpeg-full`; README requirements explicitly call for libass subtitle support. Desktop tests also resolve Electron's executable in-process so a lazy first-run binary download cannot contaminate Playwright's executable-path discovery.

## Startup navigation fix

- A page reload could cancel the initial Electron `loadURL` with `ERR_ABORTED` (-3). The top-level startup catch treated this normal superseded navigation as a fatal failure and quit the app.
- Startup now waits for a finished navigation to the exact trusted editor URL. Cancelled attempts do not terminate a succeeding replacement navigation; missing files, other main-frame failures, unexpected pages, destroyed windows and a 30-second timeout still reject. Temporary listeners are removed in every case; IPC/navigation security checks are unchanged.
- Tests and screenshot capture wait for the editor to render before any preference-reset reload. The Easy suite no longer reloads to set a mode that the app does not use. Failure diagnostics keep the original error instead of waiting for a replacement window.
- Unit coverage exercises an aborted-then-successful load and real failure/timeout cleanup. A fourth Electron suite deliberately aborts the first local navigation, verifies the replacement renders with working IPC and no fatal dialog, then checks a later reload.
- Local result: **26/26 unit/integration tests pass with no skips**, all four Electron suites pass, and the full dependency audit remains at zero reported vulnerabilities. Screenshot capture code is updated but finished screenshot files were not regenerated or overwritten.
- A fresh Apple Silicon package including the startup fix builds and passes the packaged launch/caption-readiness/removed-IPC smoke test. Its temporary build was removed; no existing installed app or published release asset was overwritten.
- Latest source verification: https://github.com/stefanoromang/just-direct-it/actions/runs/46099833764 for commit `4557811`, completed successfully at **2026-11-28 02:58:01 UTC**. Apple Silicon, Intel Mac, Windows x64 and Linux x64 all passed dependency audits, unit/integration tests, all four desktop suites, package builds and packaged launch checks. Linux also passed Debian installation with its declared dependencies.
- This was a manual verification run on `main`, not a release tag. Publication was correctly skipped; existing v0.4.0 installers and the installed user app were not replaced.

## Modern creator story (source update)

- Settings and README now share the same three-step story: **Make the first move. Create without barriers. Put your vision in motion.** Tone is inspirational, proactive and professional, based on the creator's brief rather than invented biography or testimonials.
- The app's **Start your next edit** button returns to Add media without starting a new project or clearing the current edit. The desktop test verifies that behavior and all three rendered titles/paragraphs; a unit test prevents README/story-text drift.
- Local result: **26/26 tests and all four desktop suites pass**, including real export and startup regression checks. The updated story fits at 390px without horizontal overflow and has no serious/critical axe-core violations in the tested settings view.
- `docs/screenshots/story-modern.png` is a fresh capture of the real app's creator section. The earlier finished screenshots are preserved. Historical v0.4.0 release notes remain unchanged; this wording is not yet in published installers.
