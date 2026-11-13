# Just Direct it

**Created by Stefano Roman. A local-first creative studio.**

This is a working **0.2.0 alpha**, not a complete replacement for ChatCut Pro, CapCut Pro, Draw Things or Premiere. It combines independently implemented timeline editing, prompt-to-edit planning, model discovery and local generation adapters. No proprietary application code, artwork, paid effects or model credentials are bundled.

**Source:** https://github.com/stefanoromang/just-direct-it · **Downloads:** https://github.com/stefanoromang/just-direct-it/releases

## Windows, Debian Linux and macOS releases

GitHub Actions builds Windows x64 (per-user NSIS installer), Debian/Ubuntu x64 (`.deb`), Linux x64 (AppImage), macOS Apple Silicon and Intel (ZIP). Each platform runs unit checks and an actual packaged-app smoke test before publication. The release publishes only after all platforms succeed and an Ed25519-signed manifest is created.

- **Windows:** run the `.exe` installer; it installs for your user without administrator elevation.
- **Debian/Ubuntu:** install the `.deb` through your package manager; FFmpeg is a declared dependency. Administrator approval is normal for a system package.
- **Linux AppImage:** put it in a writable folder inside your home directory, mark it executable, and launch it. Use this format for per-user self-updates without administrator approval.
- **macOS:** extract the correct ZIP and put the app in `~/Applications`. The release's `install-mac.command` can do that and refuses to replace an existing installation.

Windows/Linux packages provide the editor and model manager; they do not make macOS-only Draw Things inference available. Optional engine integrations still need compatible, separately installed engines.

## Automatic application updates

The packaged app checks the official GitHub release **daily while open**, catches up on launch, and retries failed checks after an hour. This exceeds the requested once-every-two-weeks schedule. Nothing runs while the app is closed; a missed check runs after the next launch with internet access.

Newer releases download automatically. The app verifies a pinned **Ed25519 signature** and each asset's **SHA-256** before installing. After 60 seconds idle with no active work, it saves the timeline, waits for pending writes, closes, applies the update and reopens. Playback and user activity defer automatic installation; queued updates can also install on safe close. Engine settings has **Check for app updates** and **Install ready update**.

System-installed Debian packages use the OS's **PolicyKit administrator prompt** to run `dpkg`; the app never bypasses that permission. AppImage updates do not elevate. Mac/Windows self-updates require user-writable installations inside the home folder. macOS system `/Applications` installs should be moved to `~/Applications` for this updater. A cancelled Debian authorization can leave the old version installed; relaunch and approve the next update attempt.

The release-signing private key is a GitHub Actions secret, with a local OS-encrypted recovery copy outside the repository. The app ships only the public verification key. Platform signing/notarization is separate and not configured. App updates do not download new model weights automatically.

## Open on this Mac

Open **`release/mac-arm64/Just Direct it.app`**. This Apple Silicon build is unsigned and not notarized; macOS may require your explicit approval to open it. No system installation or automatic launch service was created.

From source (Node 22+):

```sh
npm ci
npm start
```

`npm run dev` provides a clearly labeled browser interface preview only. Use the Electron app for real files, hardware inspection, engines and exports.

Your existing `Stefano Roman Guness - JUST SERVER IT` project was not modified. This project is self-contained; installed engines and user-selected external model folders are runtime integrations, not source dependencies on another project.

## What works

- Import video, image and audio files into a private workspace, without moving or replacing originals.
- Assemble a sequential visual timeline; trim, split, reorder and remove shots. Add one soundtrack and preserve source audio.
- 15 transition choices (including straight cuts), six color looks, slow push-in motion for stills, landscape/portrait/square output.
- Local rules director: instructions such as **“cinematic, vertical, smooth fades, trim each shot to 3 seconds”** produce a reviewable plan. Nothing changes until **Apply**. Plans are rejected when the timeline changed during planning.
- Online directors: dynamically list connected OpenCode models, including reported free tiers and your connected CollectivIQ, OpenAI, Google, xAI or Anthropic providers. Requests require confirmation; no fallback to a paid model.
- Local LLM director adapter: discover already-installed Ollama models at `127.0.0.1:11434`. No automatic model pulls. The non-LLM rules director works completely offline.
- **789 model catalog entries** in the bundled snapshot: Draw Things built-in, curated and community model metadata, deduplicated by file. Manual refresh and launch checks (when metadata is older than 24 hours) check the live feeds. Weights never auto-download. This is not “every model on the internet.”
- CPU, physical memory, architecture, available disk and macOS GPU/Metal inventory. Three model suggestions per task use existing weights and conservative memory estimates. Prompt routing suggests three alternatives and prioritizes typography models for text-heavy requests.
- Scan existing model folders, choose a download folder, download registered model dependencies with published SHA-256 verification, progress and cancellation. Existing files are not overwritten. Cancelled partial files are removed; verified dependencies already completed are retained.
- Hugging Face repository search and downloads of eligible public safetensors/GGUF files with real published LFS SHA-256 values. Files whose checksums are gated/redacted are not offered. **Storage is not engine compatibility.** Only the first tree page is displayed.
- Local image generation through an independently installed Draw Things HTTP API. A real FLUX.2 klein generation was verified on this Mac.
- LTX-2.3 distilled video adapter for an independently installed official `draw-things-cli`. Other video families need dedicated, tested workflows.
- Manual captions, SRT import, burn-in captions or editable MP4 subtitle tracks, and an SRT sidecar.
- Offline auto-caption adapter using independently installed `whisper-cli` plus a selected whisper.cpp model.
- FFmpeg H.264/AAC export at 720p, 1080p or 2160p, with unique output filenames. Single-pass normalization targets −16 LUFS. 4K output is not AI restoration.
- Technical source checks for black/frozen segments (first 120 seconds), basic dimensions/codec reporting, and explicit human-review limitations.
- Autosaved current timeline and named timeline snapshots. Rendering scratch is deleted after success/failure/cancellation.

## Engine setup

Nothing is installed system-wide automatically.

| Tool | What it enables | Status on the development Mac |
|---|---|---|
| `ffmpeg` + `ffprobe` on PATH | Import inspection, rendering, export, technical checks | Found; real exports tested |
| Draw Things HTTP on `http://127.0.0.1:7860` | Local image generation | Connected; real PNG generated |
| Official `draw-things-cli` on PATH | LTX-2.3 distilled video generation | Not installed; adapter not end-to-end tested |
| `whisper-cli` + whisper.cpp `.bin` model | Offline automatic captions | Not installed; adapter not end-to-end tested |
| OpenCode on PATH with providers connected | Online director model discovery/planning | Discovery verified; one free-tier generation returned HTTP 502 |
| Ollama local server + downloaded text model | Local LLM director | Adapter not end-to-end tested |

**Draw Things images:** enable the HTTP API in Draw Things and bind it to localhost. In Engine settings, test the connection. HTTP generation uses Draw Things’ registered model IDs and model folder: merely selecting another weight folder in this app does not register that architecture with Draw Things. Use the original engine’s import/registration process. The CLI requires the model and its dependencies together in one model folder.

**Video/captions:** Engine settings link to the official Draw Things CLI and whisper.cpp documentation. Install them yourself using the official instructions, then refresh/restart. No huge model download or engine installation was performed during this build.

**Online models:** connect providers in OpenCode, then choose **Load my OpenCode models**. Model-list settings may contain secrets internally; this app strips them before returning metadata to the renderer. Cloud requests go through OpenCode’s stateless generate endpoint, not an unrestricted tool-running agent. Free availability and rate limits can change. A ChatGPT/Gemini subscription does not necessarily include API usage.

## First film

1. Import footage or generate an image.
2. In **Media**, press **+** to add visual shots or an audio soundtrack.
3. Select a timeline shot to trim/reorder it. Use the playhead for splitting.
4. Describe an edit in **AI director**. Review the plan and choose **Apply these edits**.
5. Add/import/review captions **after** the cut is stable. Re-time them after timeline edits.
6. Preview the sequence. Preview is approximate: it shows source cuts and CSS looks, not the final FFmpeg transition/motion/audio mix.
7. Export and review the exported file outside the editor before publishing.

## Storage, privacy and safety

- Development data: `workspace/` inside this project. Packaged app: Electron’s per-user application support folder, normally `~/Library/Application Support/Just Direct it/studio/`.
- Imported assets are copied; project snapshots reference the workspace’s shared media library. Snapshots are **not** standalone portable project bundles.
- No analytics or developer account. Local generation goes to loopback. Catalog refreshes contact Draw Things and GitHub. Hugging Face searches/downloads contact Hugging Face/CDN hosts.
- Online planning sends the prompt and timeline metadata, including names, captions and durations, only after consent. It does not upload media file contents in this build. Provider data policies still apply.
- Checksums establish agreement with the publisher’s digest, not independent model trust, license compliance or runtime safety. Existing local files are presence/size checked, not fully rehashed on every launch.
- Credentials are managed by OpenCode; no API keys are embedded in source, renderer or packaged app. Do not share your OpenCode configuration or raw model-list output.
- No shell interpolation of prompts or media paths. Electron renderer is sandboxed with context isolation; IPC validates the main frame. File requests can access registered assets only.
- Download cancellation is not byte-resumable; retry starts the current file again. Jobs do not resume after quitting. Cancelling a sent HTTP/cloud request cannot guarantee the other application/provider stops computing.
- Alpha limits: one running job, sequential single-track visual editing, one soundtrack, up to 100 shots, no automatic multi-layer compositor. Large imported media is copied and consumes disk. No destructive media cleanup UI is supplied yet.

## What is not implemented

Universal inference for all model architectures, automatic model conversion/registration, unattended engine installation, automatic full pipeline downloads from arbitrary hosts, automatic paid API access, speech generation/music synthesis, face/hand/anatomy certification, automatic visual defect repair, lip sync, multicam editing, motion tracking, keyframe curves, chroma key UI, AI background removal, sophisticated noise isolation, stabilization UI, branded premium effect/template libraries, advanced masking, arbitrary multi-layer compositing, production plugin compatibility and guaranteed cinematic quality.

SeedVR2 appears as enhancement weights in the model library; its conditioned enhancement workflow is not exposed yet. Every creative result still needs human review. “Two arms/two legs, perfect fingers, realistic walking every time” is not a defensible guarantee for current generative models.

## Checks and research

```sh
npm test
npm run test:desktop
npm run catalog:refresh
npm run package:mac
npm audit --omit=dev
```

`tests/live-engines.cjs` is an explicit integration check: it generates one local image and submits one free-tier online director request. It is **not** part of the normal test suite and should not be run if you do not want those calls.

See [`docs/VERIFICATION.md`](docs/VERIFICATION.md), [`docs/RESEARCH.md`](docs/RESEARCH.md) and [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). REA evidence is retained in compressed JSON under `docs/`. Screenshots show the actual alpha interface, not a promised finished feature set.
