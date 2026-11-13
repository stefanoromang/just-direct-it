# Verification record — 2026-11-13

## 0.2.0 publication update

Created by **Stefano Roman**. Dedicated repository: https://github.com/stefanoromang/just-direct-it .

### Published 0.2.1 — final result

- Public stable release: https://github.com/stefanoromang/just-direct-it/releases/tag/v0.2.1 . Published 2026-11-13 05:38:19 UTC.
- Successful native workflow: https://github.com/stefanoromang/just-direct-it/actions/runs/43372922644 . macOS arm64, macOS Intel x64, Windows x64 and Ubuntu/Linux x64 build and packaged-app launch checks all passed. Ubuntu also successfully installed the generated Debian package and resolved its declared dependencies.
- Five application artifacts are uploaded: Mac arm64/x64 ZIPs, Windows NSIS EXE, Debian DEB, Linux AppImage. The release additionally includes the Mac installation helper, SHA256SUMS and signed update manifest.
- Post-publication verification fetched the public manifest, verified its Ed25519 signature using the public key shipped in the app, and matched the sizes and all five SHA-256 values to GitHub's uploaded-asset digests.
- 19 local tests pass and the local 0.2.1 Mac package launches successfully. Broad customer installer/update lifecycle testing remains distinct from these checks. OS platform signing/notarization is still not configured.

- **19 local unit/integration tests pass**, including signature tampering, asset/path validation, anti-rollback version comparison, daily/missed/future-clock schedules, download verification, idle installation deferral, oversized metadata rejection and failed-check retry behavior. A real POSIX installer helper replaces a controlled AppImage fixture and refuses a tampered package, including paths with spaces/apostrophes. Release assembly checks all five packages, Debian/AppImage architecture naming, and the signing secret's match to the pinned app key.
- The initial v0.2.0 CI run successfully built and smoke-tested all four native OS/architecture combinations, then refused publication because the Debian filename used `amd64` instead of canonical `x64`. The v0.2.1 signing script normalizes both Debian `amd64` and AppImage `x86_64`; the new fixture covers this regression. No incomplete/unsigned v0.2.0 release was published.
- The rebuilt local 0.2.1 Apple Silicon package passes its real packaged-app smoke test. An isolated fake `.app` update also passes the actual macOS helper: ditto extraction, bundle ID/version checks, replacement and cleanup. Reopening was deliberately suppressed for that fixture; no installed user app was replaced.
- Actual Electron import/edit/export/responsive/close-save tests pass with the new updater and creator credit.
- Release workflow builds macOS arm64/x64, Windows x64, Debian x64 and Linux AppImage on native OS runners, and runs actual packaged-app smoke tests. Publication is gated on all packages and signed manifest generation. Consult the workflow/release for the final remote results; the original record below describes the earlier 0.1.0 local-only checks.
- Daily update checks run only while the installed app is open, catch up on launch, retry failures hourly, verify Ed25519/SHA-256, and save work before idle installation. Debian package installation uses normal PolicyKit approval. No privilege bypass or always-running update daemon is installed.
- Full in-place update/rollback behavior on real customer Windows, Debian and Mac installations still needs broader field testing. Security tests use controlled fixtures; packaging smoke tests do not certify every installer lifecycle.

## Environment

macOS on Apple M5 Max, arm64, 18 CPU cores, 128 GB physical unified memory. Node 26.12.1. Packaged Electron 42.11.18. GPU metadata is read through `system_profiler`; recommendation estimates do not claim measured throughput or latency.

## Passed

- **12 automated tests** (`npm test`): project trust-boundary validation, safe filenames, source-range limits, rule-based editing, cloud consent gating, SRT timing/round-trip, loopback-only endpoint checks, conservative unknown/heavy/non-Mac memory fit, image/video classification, inert model-fact extraction, output geometry/duration, verified downloads and malformed image-engine responses.
- Download fixtures exercise successful SHA-256 verification, mismatch rejection, existing-file refusal, excess-size rejection and aborted partial cleanup. No multi-GB model was fetched.
- Real FFmpeg fixtures produce H.264/AAC with audio, crossfades, color look and burned captions. Separate export verifies an editable subtitle track. Scratch folders are empty afterward; output filenames differ.
- **Actual Electron smoke test** (`npm run test:desktop`): hardware/catalog startup, three-model routing, real media import, timeline add, local director plan/apply, autosave completion, allowlisted range-streamed preview, real H.264 export, model library search, responsive document width at 1440, 1024, 768 and 390, reduced-motion media state, and last-second project-name persistence on close. No page exceptions.
- Bundled metadata refresh produced **789 deduplicated model entries and 1,207 checksum records**.
- Existing model scan found four complete model/dependency sets: FLUX.2 klein 4B, Z Image Turbo, LTX-2.3 distilled 1.1 and SeedVR2 7B. Existing files were not rehashed on every scan. Presence is not a model execution guarantee.
- Live OpenCode metadata discovery returned **55 enabled models, 12 reported free-tier text models**. Returned renderer metadata excludes settings, API keys and endpoints.
- One real local **FLUX.2 klein HTTP generation** produced a valid **256×256 PNG in 27.5 seconds**. The temporary generated image was deleted after checking.
- Apple Silicon `.app` packaging succeeded. **Final packaged smoke test passed** (`node tests/packaged.cjs`): the actual packaged executable launched; sandboxed preload/IPC, bundled catalog, local model scan, generation controls and engine settings were present.
- `npm audit --omit=dev`: **0 runtime vulnerabilities** at verification time.

## Failed or not established

- One explicitly selected free-tier online director (`opencode/minimax-m3.1-flash-free`) returned **HTTP 502 Bad Gateway**. The live integration script therefore exited with failure after its successful local-image step. No paid fallback or repeated provider generation was attempted. Online plan execution is **not** declared live-verified.
- `draw-things-cli`, `whisper-cli` and Ollama were not installed/running. Video-generation, automatic-transcription and local-LLM adapters are implemented but **not end-to-end verified**. No engines were installed to hide that gap.
- Full-size model downloads, gated repositories, every Hugging Face pipeline and engine registration/conversion are not verified. Public repositories can redact LFS hashes; such files are excluded.
- General live-source technical checks and visual quality are not a certification of faces, fingers, walking, continuity or cinematic quality.
- 4K long-form renders, hours-long projects, gigabyte-scale media imports, power-loss recovery, all FFmpeg transition variants, all generation architectures and all engine versions were not exhaustively tested.
- Single-pass loudness normalization is a **target**, not a measured broadcast deliverable. Portrait output uses even rounded dimensions (e.g. 608×1080), approximating 9:16.
- Original 0.1.0 record: Windows, Linux and Intel Mac were not built/tested locally. The 0.2.0 native-OS release workflow supersedes the packaging boundary; see the publication update above.
- Package is **unsigned and not notarized**. No Developer ID identity was available. Default Electron app icon remains; no production branding asset was supplied/generated.
- Full `npm audit` reports **6 moderate build-tool findings** through electron-builder/minimatch. Current electron-builder is already 26.18.0; npm’s proposed automatic remedy is a breaking downgrade. No forced downgrade or untested major override was applied. These do not appear in the runtime dependency audit.

## UI checks

- `docs/studio-desktop.png`, `docs/models-desktop.png`, `docs/studio-mobile.png` show actual Electron UI. Imported test patterns are test fixtures, not generated creative outputs.
- Native keyboard controls, labeled inputs/buttons, visible focus styles, reduced-motion rules, keyboard-accessible timeline selection/reorder/split, semantic dialog and error/status surfaces are implemented.
- No comprehensive screen-reader or formal WCAG audit was performed.
- The page is a working desktop application, not a landing page. Marketing hero/one-screen-section consistency scripts are inapplicable; real desktop/responsive smoke checks were used.

## Safety and cleanup

- Tests use isolated folders in the approved OpenCode scratch directory and delete them in `finally`.
- User originals and existing model weights are never replaced. Export filenames are unique. Existing app/research deliverables from other projects were not touched.
- Read-only REA evidence was exported and analysis sessions closed. Large evidence JSON is gzip-compressed; no target code is bundled in the app.
- No large model weight, inference engine, driver, package manager or system service was installed.
