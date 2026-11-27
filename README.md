<p align="center"><img src="assets/brand/logo.png" alt="Just Direct it app icon" width="148"></p>

# Just Direct it

### Your story. Your movie. You call the shots.

**Created by Stefano Roman Gunness · Free video editing · No account · No export watermark**

Meet the **0.4.0 alpha**: a midnight-blue cinema look, your new clapperboard-and-camera icon, and twenty useful ways to get from “I have some clips” to “look what I made.” Still a video editor. Still no models to manage, no LLM connections, and no generation dashboard.

[**Get the app**](https://github.com/stefanoromang/just-direct-it/releases/latest) · [**What’s new: 20 tools**](docs/FEATURES-20-NEW.md) · [**Build & verification**](docs/VERIFICATION-0.4.md)

![Actual Just Direct it editor](docs/screenshots/editor.png)

## Why Stefano made it — in three takes

### 01 · Less “where is that button?”
Stefano wanted the friendly feeling of classic Movie Maker: add a clip, move a scene, tell a story. Your first movie should not require a training course. So the path stays simple: **Add media → Arrange → Captions → Finish.**

### 02 · More making. Fewer paywalls.
Captions, clear sound and a good-looking export belong in the everyday toolkit—not behind a surprise upgrade button. The goal is useful local editing: **no account, no subscription, no watermark.** Bring media you have the rights to use; keep the creative energy.

### 03 · You call the shots.
The app does the busywork; you make the decisions. Originals stay safe, Undo welcomes experiments, and the final movie stays on your computer. **A little less software wrestling. A little more “roll credits.”**

*This three-step mission is written from Stefano’s brief for the app, not an invented personal biography or a quotation.*

## Twenty fresh ways to keep the edit moving

| Find your rhythm | Keep your flow | Finish with confidence |
|---|---|---|
| Search/filter/sort media | Select, duplicate and remove scenes in batches | Pre-export checks |
| Separate source preview | Copy a look, paste it across scenes | YouTube / Shorts / square presets |
| Roomy or compact storyboard | Loop, before/after and safe-area guides | Source-frame PNG + edited-mix WAV |
| 2 / 4 / 6 second pacing shortcuts | Search saved movie projects | Caption overlap/end-time checks |

The exact twenty additions—and their boundaries—are [listed here](docs/FEATURES-20-NEW.md). The searchable inventory has **120 granular entries**, with ten unfinished advanced systems clearly labeled **Planned**. Honest tools beat imaginary checkmarks.

<details><summary><strong>More screenshots: captions, export and the creator story</strong></summary>

![Caption editing](docs/screenshots/captions.png)
![Friendly export presets](docs/screenshots/export.png)
![The three-step creator story inside the app](docs/screenshots/story.png)

</details>

Scenic media in these **real Electron screenshots** are temporary Unsplash fixtures, not generated output or user footage. Interface and logo are the actual shipped design; screenshots are recreated by `node scripts/screenshots.cjs`.

---

## The everyday toolkit

**Repository:** https://github.com/stefanoromang/just-direct-it · **Downloads:** https://github.com/stefanoromang/just-direct-it/releases

## Video editing only

The model library, model downloads, Hugging Face browser, Draw Things integration, LLM/provider connections, AI director and image/video generation were **removed** in 0.3.0. No background catalog refresh, folder scan for models, or cloud-provider request remains. Old imported/generated media is treated as ordinary media and is preserved. Previously downloaded model files are not deleted or accessed by the editor.

Automatic speech captions remain an **integrated editing tool**. Their fixed offline components ship in the installer—no picker, separate setup or in-app model download.

## Make a movie

1. **Add media:** choose videos/photos. They go straight into the storyboard. Originals stay unchanged. Add a separate audio file in Music & sound if needed.
2. **Arrange:** choose a scene; use Earlier/Later, trim, split or duplicate. Undo/Redo lets you try things safely.
3. **Captions:** choose your audio source and spoken language, then **Make captions from audio**. Correct recognition errors. Style/size/position apply to the whole caption track.
4. **Finish:** choose shape, look and transitions. **Save my movie** exports a new MP4 without replacing an existing file.

### Included tools

- Sequential storyboard editing: import, add all, trim start/duration, split, remove-before/after-playhead, duplicate, reorder, reset trim, delete without changing source media.
- Undo/redo, autosave and named project snapshots. Last-second edits are flushed before safe close/update.
- Playback speed 0.25×–4× with audio pitch preservation, reverse, 90° rotation, mirroring, fit/fill framing, gentle photo zoom.
- Brightness, contrast, saturation; six whole-movie looks; sharpen, blur, vignette, grain, pixelation and basic shake reduction. Preview effects are approximate.
- Fifteen transition choices including straight cut; adjustable crossfade/transition length; scene fades.
- Scene mute/volume, soundtrack start/volume/fades, looping music, sidechain music ducking, steady-noise reduction, basic speech enhancement and a −16 LUFS normalization target.
- Pause detection with a review step before removing quiet sections. This is amplitude-based silence detection, not semantic speech understanding.
- Built-in offline automatic captions, full-source or edited-movie/voiceover recognition, language detection/selection, manual captions and SRT import.
- Caption timing/text edits, block split/merge, shift all, case conversion, find/replace, shared styles/position/size and visibility. Approximate split-block timing must be reviewed.
- Title overlays, name labels, closing-credit text, private notes and timeline reminders.
- 16:9, 9:16, 1:1, 4:5 and 4:3 shapes. MP4 H.264/AAC exports at 720p, 1080p or 2160p; 24/30/60 fps; draft/balanced/high-quality settings. Burned-in or switchable captions plus SRT sidecar. SRT/VTT/transcript downloads.
- Large text, high contrast, reduced interface motion, visible keyboard focus, accessible dialogs, labeled controls and keyboard reordering. No dragging required. Common controls are at least 44px high in the main editor.
- **Find a tool:** a 120-item editing checklist, including twenty additions in this revision. Ten unfinished advanced systems remain explicitly **Planned**. It is not a measured popularity ranking.

### What is not finished

Layered compositing, green-screen UI, background removal, tracking, multicam sync, keyframe curves, speed ramps, screen/webcam recording, animated word highlighting and preview proxies are planned, not implemented. No proprietary CapCut templates, stock media, effects code or paid service is unlocked. This alpha is not full CapCut/Premiere parity.

Preview shows source cuts, transforms, approximate looks and text. Final transitions, per-scene fades/effects, music ducking and cleanup are rendered on export. Reverse preview seeks backward rather than decoding reversed playback in real time. Inspect the exported file before publishing. Speech recognition can mishear names; it does not guarantee perfect words or word-level timing.

## Installation

- **Mac:** extract the correct Apple Silicon/Intel ZIP into `~/Applications`. `scripts/install-mac.command` refuses an existing destination. Local installation: `~/Applications/Just Direct it.app`.
- **Windows x64:** per-user NSIS `.exe` installer.
- **Debian/Ubuntu x64:** `.deb`, installed using your package manager. FFmpeg is a declared dependency.
- **Linux x64:** AppImage in a user-writable home folder; mark it executable. Requires FUSE or your platform's AppImage extraction mechanism.

FFmpeg and FFprobe are still separate requirements on Mac/Windows/AppImage (standard `PATH` lookup). This Mac already has them. Speech caption engine and its fixed speech data are bundled; nothing speech-related needs a user download. The portable CPU caption engine is built from pinned/checksummed whisper.cpp source on each platform. No system driver, service or privileged engine installer is created.

Packages are **unsigned/not notarized at OS level**; macOS/Windows may show security warnings. Release-update signing is a separate Ed25519 mechanism.

## Automatic app updates

The installed app checks the official GitHub release daily while open, catches up on launch, and retries failed checks after an hour. Signed, SHA-256-verified updates download automatically. Installation waits until the app is idle and active jobs finish; it saves before closing/restarting. Nothing runs while the app is closed. The updater does not provide a general download tool.

Mac/Windows self-updates require writable user installations. Debian system updates use normal PolicyKit approval; AppImage updates need no elevation. The signing private key is a GitHub Actions secret with an OS-encrypted recovery copy outside the repository. Only the verification public key ships in the app.

## Data and compatibility

- Current data: `workspace/` for source runs; normally `~/Library/Application Support/Just Direct it/studio/` in the packaged Mac app.
- Old 0.2.x workspace metadata gets a local backup before migration. Existing source assets and external model folders are not deleted. Current editor projects use schema 2; **do not open new projects in old 0.2.x apps**, which do not understand the extra edits.
- Imported files are copied and consume disk. Project snapshots reference the shared workspace media; they are not portable all-in-one bundles.
- One active job, up to 100 visual scenes, one music/voiceover track, 100 title overlays, 5,000 caption blocks, 300 reminders. Undo history is bounded/in-memory. No destructive media cleanup UI.
- No analytics, credentials or cloud-media upload. Outside build/test tooling, network access is only application-release checking/downloading.
- Render/caption scratch is removed on normal completion, error or cancellation. Jobs do not resume after quitting. Abrupt power loss can leave scratch files.

## Build & check

Node 22+, CMake and a C/C++ compiler are required to build the bundled caption engine from source. Build tools and speech data are fetched at **build time**, not through the editor UI.

```sh
npm ci
npm run build:captions
npm test
npm run test:desktop
npm start
```

`npm run dev` is an explicitly labeled browser interface preview. `npm run package:mac` builds a local Mac app. `dist:mac`, `dist:win`, `dist:linux` build release files on their native OS. GitHub Actions gates publication on every platform, packaged launch checks, Debian installation and the signed manifest.

See [current verification](docs/VERIFICATION-0.4.md), [editor feature research](docs/EDITOR-RESEARCH-2026-11.md), [twenty additions](docs/FEATURES-20-NEW.md), [baseline inventory](docs/FEATURES-100.md), [brand guide](docs/BRAND.md) and [third-party licenses](THIRD_PARTY_NOTICES.md). Historical REA research under `docs/RESEARCH.md` documents an earlier scope only; it does not describe current integrations.
