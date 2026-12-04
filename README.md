<p align="center"><img src="assets/brand/logo.png" alt="Just Direct it app icon" width="148"></p>

# Just Direct it

### Your story. Your movie. You call the shots.

**Created by Stefano Roman Gunness · Free video editing · No account · No subscription · No export watermark**

Just Direct it is a desktop video editor for people who want to **make the movie, not learn an entire production suite first**. Bring your videos, photos and audio, shape your story in a focused studio, add captions and titles, and export **MP4, MOV, MKV or WebM** on your own computer.

The idea is simple: approachable editing, familiar studio organization, and a clear creative path:

**Add media → Arrange → Captions → Finish**

The desktop studio keeps your media on the left, the player in the center, your selected clip’s settings on the right and a time-scaled sequence below. **Media · Audio · Text · Captions · Effects · Transitions · Filters · Canvas** stay one click away. It is a focused editor with documented limits, not a claim of professional-suite feature parity.

> **Source preview—not a new published installer:** the desktop studio and four-format export are published in this repository. Existing v0.4.0 downloads still contain the earlier interface and MP4-only video export. Local checks pass 29 tests and four desktop suites. [Native verification passed on all four targets](https://github.com/stefanoromang/just-direct-it/actions/runs/47379812543): Apple Silicon, Intel Mac, Windows and Linux, including tests, packaging and packaged launch. The earlier Windows startup-test failure did not recur with diagnostics, but its cause is not established. See [the studio verification record](docs/STUDIO-VERIFICATION.md) for evidence and remaining limits.

[**Download the latest release**](https://github.com/stefanoromang/just-direct-it/releases/latest) · [**Read the release notes**](docs/RELEASE_NOTES.md) · [**Studio verification**](docs/STUDIO-VERIFICATION.md) · [**Report an issue**](https://github.com/stefanoromang/just-direct-it/issues)

![Actual Just Direct It desktop studio](docs/screenshots/studio-editor.png)

## Explore the editor

- [The story behind it](#the-story-behind-it)
- [What you can make](#what-you-can-make)
- [Five workflow inspirations](#five-workflow-inspirations)
- [Download and install](#download-and-install)
- [Your first movie in four steps](#your-first-movie-in-four-steps)
- [The editing toolkit](#the-editing-toolkit)
- [Automatic captions, without the setup](#automatic-captions-without-the-setup)
- [Twenty additions in v0.4.0](#twenty-additions-in-v040)
- [Export formats and presets](#export-formats-and-presets)
- [Accessibility and keyboard controls](#accessibility-and-keyboard-controls)
- [Screenshots](#screenshots)
- [Privacy, storage and project safety](#privacy-storage-and-project-safety)
- [Automatic application updates](#automatic-application-updates)
- [Current limits and planned tools](#current-limits-and-planned-tools)
- [Build, test and contribute](#build-test-and-contribute)
- [Frequently asked questions](#frequently-asked-questions)

## The story behind it

**Why Stefano Roman Gunness built Just Direct It, in 3 steps.**

A simpler way to begin. More freedom to create. A story only you can tell.

### 01 · Make the first move.

An idea deserves more than a place in your camera roll. Stefano Roman Gunness built Just Direct It to make the first edit approachable: bring your clips, shape the sequence, and turn a moment into a story. Start with what you have. Build from there.

### 02 · Create without barriers.

Creative tools should help you move forward, not put another barrier in your way. Free local editing, offline captions, and exports without a watermark keep the focus on your work—not an account or subscription. More room to create. More reasons to begin.

### 03 · Put your vision in motion.

Technology should support your judgment, not replace your voice. Keep your original media unchanged, explore each cut with Undo, and choose what the audience sees. Make the tutorial, capture the milestone, share your perspective. You direct what comes next.

**Your next story starts with one scene.** [Start your next edit →](https://github.com/stefanoromang/just-direct-it/releases/latest)

## What you can make

Just Direct it is designed for straightforward, sequential edits such as:

- **Family and travel movies:** combine clips and photos, add a title, soften the cuts and bring in music you own.
- **Reels, Shorts and social posts:** choose a portrait or square canvas, tighten the pace and make speech readable on mute.
- **Simple tutorials and presentations:** trim your existing recordings, add labels and captions, and export a shareable MP4.
- **Interviews and talking-head clips:** keep useful sections, review long pauses, balance sound and correct the transcript.
- **Photo slideshows:** assemble images, apply gentle motion and add a soundtrack.

This is **100% a video editor**. There is no model library, model downloader, LLM connection, generative image/video dashboard or external AI-provider account. Built-in speech recognition exists only to make captions from your audio.

## Five workflow inspirations

Just Direct It is inspired by several established editing applications and the useful conventions they helped make familiar: clear media libraries, task-based tools, clip inspectors and visible timelines. These are **five leading free options across macOS, Windows and Linux**, not an objective popularity ranking. Their features and licensing are their own; no affiliation, endorsement, copied code or identical capability is implied.

| Editor | What informs this studio | Availability / important qualification |
|---|---|---|
| [Kdenlive](https://kdenlive.org/download/) | Media/project organization and timeline-first editing | Free/open-source; macOS, Windows and Linux packages. |
| [Shotcut](https://shotcut.org/download/) | Accessible filters, practical media tools and panel-based controls | Free/open-source; macOS, Windows and Linux. |
| [OpenShot](https://www.openshot.org/download/) | Approachable scene assembly and straightforward editing actions | Free/open-source; macOS, Windows and Linux; processor/build support varies. |
| [Blender Video Sequencer](https://docs.blender.org/manual/en/latest/editors/video_sequencer/index.html) | A visible sequence, precise timing and a flexible editing workspace | Free/open-source Blender; macOS, Windows and Linux; a broader 3D application with a steeper learning curve. |
| [DaVinci Resolve Free](https://www.blackmagicdesign.com/products/davinciresolve) | Dedicated creative tool areas, player/inspector hierarchy and delivery controls | A free proprietary edition for macOS, Windows and Linux; Studio is paid, and codecs, hardware and OS support differ. |

Use their official sites for current requirements and downloads. The studio uses its own supplied cinema artwork and navy/cyan/coral brand system.

## Download and install

The latest published version is **v0.4.0**. Choose the package that matches your computer:

| Platform | Download | Installation |
|---|---|---|
| Mac · Apple Silicon | [arm64 ZIP](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/Just-Direct-it-0.4.0-mac-arm64.zip) | Extract and place `Just Direct it.app` in `~/Applications`. |
| Mac · Intel | [x64 ZIP](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/Just-Direct-it-0.4.0-mac-x64.zip) | Extract and place the app in `~/Applications`. |
| Windows · x64 | [EXE installer](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/Just-Direct-it-0.4.0-win-x64.exe) | Run the per-user installer. |
| Debian/Ubuntu · x64 | [DEB package](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/Just-Direct-it-0.4.0-linux-x64.deb) | Install with your package manager; administrator approval is normal. |
| Linux · x64 | [AppImage](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/Just-Direct-it-0.4.0-linux-x64.AppImage) | Keep it in a writable home folder, mark executable and launch. |

[All releases](https://github.com/stefanoromang/just-direct-it/releases) · [Checksums](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/SHA256SUMS.txt) · [Mac installation helper](https://github.com/stefanoromang/just-direct-it/releases/download/v0.4.0/install-mac.command)

### Requirements worth knowing before you start

- **FFmpeg and FFprobe:** required for media inspection, captions preparation and exports. Use a full build with H.264/AAC encoding, **libvpx-vp9 / libopus** for WebM, and the **libass / `ass` subtitle filter** for titles and burned-in captions. They must be installed separately and discoverable on `PATH` on Mac, Windows and AppImage installations. On current Homebrew, install `ffmpeg-full` and link its tools (`brew link --overwrite --force ffmpeg-full`); the smaller `ffmpeg` formula lacks subtitle rendering. The Debian package declares FFmpeg as a dependency.
- **Automatic captions:** the portable speech engine and its fixed speech data are included in the complete release. No separate caption setup or runtime model download is needed.
- **Internet:** needed to download the app and receive application updates. Editing, rendering and speech recognition work locally after the required components are installed.
- **Storage:** imported files are copied into the workspace, and rendering needs temporary working space. Allow room for originals, working files and your exported movie.
- **Performance:** speed depends on source resolution, codec, effect choices, project length and hardware. There is no published universal RAM/GPU minimum or guarantee of instant 4K processing.

The Mac helper refuses to overwrite an existing installation. Linux AppImages require FUSE support or an appropriate extraction/launch method for the distribution.

> **Platform security notice:** macOS and Windows packages are not currently platform-signed/notarized and may show security warnings. The app’s signed-update manifest is a separate integrity mechanism, not Apple notarization or Windows Authenticode.

## Your first movie in four steps

### 1. Add media — bring the good bits

Open **Media → Add videos or photos**. Visual files go into the timeline in import order. Search the media shelf by name, filter by type or sort by duration. Use **Audio** to import a separate music or narration file.

Selecting a media-shelf item previews that source. Selecting a timeline scene brings you back to the movie edit and opens its inspector. Adding files copies them; it does not move or modify the originals.

### 2. Arrange — give the story its rhythm

Choose a scene in the timeline. In the right-hand inspector, move it **Earlier** or **Later**, adjust its start and length, duplicate it, or put the playhead inside it and choose **Split here**. Checkboxes let you select multiple scenes for batch actions. Timeline zoom changes the view, not your timing.

Try speed, framing, a picture look or gentle photo movement. **Undo/Redo** keeps experimentation low-stress. The pacing shortcuts cap scenes at 2, 4 or 6 seconds; they do not guess which moments are meaningful.

### 3. Captions — let the audio do the typing

Open **Captions**, choose the audio to recognize and the spoken language, then choose **Make captions from audio**. Review the recognized words, correct names and punctuation, and choose a shared style, size and position.

Captions can be generated from the edited scene audio, the fitted voiceover track or an imported full source file. Full-source captions start at source time zero; use the edited movie option for trimmed scenes.

### 4. Finish — save something worth sharing

Choose a shape in **Canvas**, a look in **Filters** and a style in **Transitions**. Use **Check my movie** for basic warnings. Then choose **Export**, select **MP4, MOV, MKV or WebM**, a preset or custom settings, and a destination folder. **How to use** in the sidebar includes the complete guide and the creator story.

Every export gets a new filename. Play the result outside the editor before publishing: final transitions, some effects and the sound mix are rendered at export time.

## The editing toolkit

### Media and storyboard

- Import mixed videos, photos and audio; add individual sources or all imported visuals.
- Search media names; filter videos/photos/audio; sort by import order, name or duration.
- Inspect sources without replacing the movie sequence.
- Choose roomy or compact scene cards.
- Trim, split, duplicate, reorder, remove, reset a trim, or remove the portion before/after the playhead.
- Select multiple scenes with checkboxes; duplicate or remove the selection in a reviewable action.
- Use a quick photo slideshow with short image scenes, gentle zoom and soft transitions.

### Picture, speed and motion

- Playback speed from **0.25× to 4×**, with pitch-preserving audio tempo changes.
- Reverse a scene, rotate in 90° steps, mirror horizontally or flip vertically.
- **Fill** the output frame with cropped edges, or **Fit** the whole picture with borders.
- Brightness, contrast and color-intensity controls.
- Six whole-movie looks: natural, cinematic, warm, monochrome, vivid and soft.
- Sharpen, blur, vignette, grain, pixelation and basic camera-shake reduction.
- Gentle zoom for still photos; per-scene fade-in and fade-out.
- Copy/paste picture settings without copying source IDs, trims, speed or sound.

Reverse scenes are limited to **60 source seconds** because reversing can buffer substantial media in memory. Basic stabilization and noise cleanup are not advanced AI tracking or restoration.

### Transitions and pacing

There are **15 choices including a straight cut**: crossfade, dissolve, directional wipes/slides, circle open/close, fade through black/white, radial, smooth directional changes and pixelize.

Transition length is adjustable. Neighboring scenes overlap during transitions, which shortens the total movie; very short scenes use a smaller overlap. Pacing shortcuts shorten long scenes but never extend source footage.

### Music and sound

- Keep, mute or adjust each scene’s original audio; mute/restore all scene sound.
- Add one music or voiceover track, with adjustable start point and volume.
- Loop the soundtrack and fade it in/out.
- Automatically lower music beneath scene speech using sidechain ducking.
- Reduce steady background hiss/hum and apply basic speech enhancement.
- Target **−16 LUFS** with single-pass loudness normalization.
- Detect quiet pauses for review before cutting them from a scene.
- Export the edited final audio mix as **48 kHz stereo PCM WAV**.

Pause detection uses audio level and duration, not an understanding of the spoken meaning. Loudness normalization is a target, not a measured broadcast-delivery certification. Processed WAV exports are not untouched source masters.

### Titles, credits and organization

Add title overlays, lower-third name labels and closing-credit text. Set their timing and top/middle/bottom position. Keep private project notes, mark moments with reminders, and search saved project copies by name.

Text overlays are separate from speech captions. Notes and reminder markers do not appear in the finished movie.

### Preview helpers

Loop playback, seek with the slider, step one frame at a time and display preview-only safe-area guides. **Before / after** shows the original picture without the preview’s transforms, grading and text. **Save still** exports a PNG source frame at the selected scene/playhead.

The source-frame PNG does not burn in movie titles, grading or transitions. Safe-area guides never appear in exports.

## Automatic captions, without the setup

The complete app includes a fixed local whisper.cpp speech-recognition implementation. You do not choose a model, connect a provider, enter an API key or upload audio to a server.

### Recognition and editing

- Select **Detect automatically**, or English, Spanish, French, German, Italian, Portuguese, Dutch, Japanese, Korean, Chinese, Arabic, Hindi or Russian.
- Recognize the edited movie’s scene audio, a separate fitted narration track, or a full imported audio/video source.
- Correct text and individual start/end times.
- Split or merge blocks, shift all captions earlier/later, change case, and find/replace exact words.
- Choose classic, bold, boxed or yellow styling; change shared size, position and visibility.
- Check for overlapping captions and blocks that extend past the movie end.
- Import SRT; save **SRT**, **WebVTT** or a plain-text transcript.

### Keeping captions trustworthy

Recognition can mishear names, accents, noisy speech and silence. Always review the transcript. Splitting a caption block divides its existing time approximately—it does not produce new word-level alignment.

**Caption and title timing does not automatically follow scene reordering, removal or pacing changes.** Finish the cut first where possible, then regenerate or retime the words. Automatic captions prepare an audio-only timeline rather than encoding the whole video before recognition.

![Editable offline captions](docs/screenshots/captions.png)

## Twenty additions in v0.4.0

| # | Tool | What it helps you do |
|---|---|---|
| 1 | Media search | Find an imported file by name. |
| 2 | Media type filters | Show only videos, photos or audio. |
| 3 | Media sorting | Organize by import order, name or duration. |
| 4 | Source-only preview | Inspect a source separately from the movie sequence. |
| 5 | Multi-scene selection | Select scenes with explicit checkboxes. |
| 6 | Batch scene removal | Review and remove a selection without deleting source files. |
| 7 | Batch scene duplication | Insert a copy after each selected scene. |
| 8 | Copy scene look | Reuse picture/framing/effect settings without copying trims or audio. |
| 9 | Paste look to scenes | Apply that look to selected scenes in one undoable change. |
| 10 | Compact storyboard | Fit more scene cards into your working view. |
| 11 | Loop preview | Repeat the movie while reviewing it. |
| 12 | Before / after picture | Compare the original picture with preview adjustments. |
| 13 | Safe-area guides | See a preview-only text-safe rectangle. |
| 14 | Save a still | Export a PNG source frame. |
| 15 | Save movie audio | Export the edited scene/soundtrack mix as WAV. |
| 16 | Pre-export checks | Review source registration, timing and basic output concerns. |
| 17 | Social export presets | Choose YouTube/TV, Reels/Shorts, square or quick review. |
| 18 | Pacing shortcuts | Cap scenes at 2, 4 or 6 output seconds. |
| 19 | Saved-project search | Find a named timeline copy. |
| 20 | Caption timing check | Find overlaps and captions beyond the movie end. |

[Exact behavior and boundaries](docs/FEATURES-20-NEW.md)

The tool finder contains **120 granular entries**, including existing controls and these additions. **Ten unfinished advanced systems are explicitly marked Planned.** This is not a measured popularity ranking or a claim of 120 newly completed professional editing systems.

## Export formats and presets

| Setting | Available options |
|---|---|
| Video container / codecs | MP4, MOV or MKV · H.264 video + AAC audio; WebM · VP9 video + Opus audio |
| Resolution | 720p, 1080p or 2160p output |
| Frame rate | 24, 30 or 60 fps |
| Quality/speed | Fast draft, balanced or high quality |
| Canvas shapes | 16:9, 9:16, 1:1, 4:5 or 4:3 |
| Captions in video | Burned-in text or switchable subtitles: mov_text in MP4/MOV, SubRip in MKV, WebVTT in WebM |
| Caption sidecar | SRT included when caption blocks exist |
| Separate text files | SRT, WebVTT or plain-text transcript |
| Still image | Source-frame PNG |
| Audio-only movie mix | 48 kHz stereo PCM WAV |

### One-click starting points

- **YouTube / TV:** 16:9, 1080p, 30 fps, balanced.
- **Reels / Shorts:** 9:16, 1080p, 30 fps, balanced.
- **Square post:** 1:1, 1080p, 30 fps, balanced.
- **Quick review:** 16:9, 720p, 24 fps, draft.

Canvas changes are a **visible opt-in** in the export dialog. Output dimensions are rounded to even values where needed; portrait output can be 608×1080 rather than an exact mathematical 9:16 ratio. Exporting a low-resolution source at 4K does not restore missing detail.

MOV is H.264/AAC in a QuickTime container, not a ProRes master or an alpha-channel export. WebM can take longer to encode and requires libvpx-vp9/libopus in FFmpeg. Playback and switchable-subtitle support vary by player; use burned-in captions when they must always be visible.

![Four video formats, export presets and basic checks](docs/screenshots/studio-export.png)

## Accessibility and keyboard controls

The main editor uses large labeled controls, visible keyboard focus and button alternatives to dragging. Display preferences include **larger text/controls**, **extra contrast** and **reduced interface motion**. They affect the interface, not the exported movie.

| Shortcut | Action |
|---|---|
| `Space` | Play/pause when not editing text or activating a focused button |
| `←` / `→` | Step one frame in the movie workspace when focus is not on an input/button |
| `Delete` | Remove the selected scene, outside text inputs |
| `Ctrl/⌘ Z` | Undo |
| `Ctrl/⌘ Shift Z` | Redo |
| `Ctrl/⌘ S` | Save the current project |
| `Ctrl/⌘ K` | Find a tool |
| `?` | Open quick help |
| `Escape` | Close a dialog |

Automated axe-core accessibility checks and responsive tests have passed on the documented surfaces. This is not a substitute for comprehensive manual VoiceOver/NVDA testing or formal WCAG certification.

## Screenshots

These are captures of the **actual Electron editor**, not interface mockups.

<details><summary><strong>See the effects library</strong></summary>

![Visual effects choices beside the player and clip inspector](docs/screenshots/studio-effects.png)

</details>

<details><summary><strong>See How to use and the creator story</strong></summary>

![The built-in guide and creator story](docs/screenshots/studio-guide.png)

</details>

<details><summary><strong>See the narrow-screen layout</strong></summary>

<img src="docs/screenshots/studio-mobile.png" alt="Responsive narrow-screen studio layout" width="390">

</details>

Scenic media shown in screenshots are temporary Unsplash fixtures, not user footage or images generated by the app. They are not bundled as an editing asset pack. The supplied logo is prepared locally for UI, PNG, ICO and ICNS use; see the [brand guide](docs/BRAND.md).

## Privacy, storage and project safety

### What stays local

- Editing, caption recognition, rendering and file exports run on the computer.
- There is no developer account, analytics service, credential form or cloud-media upload.
- The editor has no model catalog, model downloads, external LLM/provider connections or generative tools.
- The packaged app’s network use is for official application-release checks and downloads. Build/test tooling can fetch dependencies and public test fixtures separately.

### How your work is stored

- Imported media is **copied** into the private workspace. Removing a scene does not delete its original source file.
- The current timeline is autosaved. Named project snapshots reference the shared workspace media library; they are **not portable, self-contained project bundles**.
- Mac packaged data normally lives in `~/Library/Application Support/Just Direct it/studio/`. Windows/Linux use Electron’s per-user application-data directory. Source runs use the project’s `workspace/` folder.
- When backing up projects, preserve the **entire workspace**, not just one timeline JSON file.
- Undo/redo history is bounded and in memory; it does not survive app restart.
- Render/caption scratch is removed after normal completion, error or cancellation. An abrupt crash/power loss can leave temporary files. In-progress jobs do not resume after quitting.

### Compatibility and practical limits

| Item | Current limit/behavior |
|---|---|
| Active background work | One editor job at a time |
| Visual scenes | Up to 100 in a sequential storyboard |
| Added audio | One music/voiceover track, alongside scene sound |
| Text overlays | Up to 100 |
| Caption blocks | Up to 5,000 |
| Reminder markers | Up to 300 |
| Reverse scenes | Up to 60 source seconds per scene |
| Project portability | Shared local workspace; not an all-in-one portable bundle |

Old 0.2.x workspace metadata is backed up before editor-only migration. Existing imported/generated media remains ordinary media; previously downloaded external model files are neither deleted nor scanned by the editor.

**Do not save new editor projects in old 0.2.x builds.** Those older apps do not understand the added project fields. Current editor projects use schema 2; downgrades are not a supported workflow.

## Automatic application updates

The packaged app checks the official GitHub release **daily while open**, catches up after launch and retries failed checks after an hour. This is more frequent than a once-every-two-weeks schedule. There is no always-running background update service; missed checks run when the app next opens with internet access.

For a newer compatible release:

1. Verify the release manifest using the public **Ed25519** key shipped in the app.
2. Download the matching operating-system/processor package and verify its **SHA-256** and size.
3. Wait for no active editor jobs and **60 seconds of idle time**; save pending edits before replacement and relaunch. Playback and user activity defer installation. A ready update can also install on a safe close.

**Settings** contains **Check for app updates** and **Install ready update**.

- **Mac:** keep the app in a writable home location such as `~/Applications`, rather than system `/Applications`.
- **Windows:** the provided installer is per-user; a writable user installation is required.
- **AppImage:** keep the executable in a writable home folder for non-elevated replacement.
- **Debian package:** system installation uses the normal PolicyKit administrator prompt and `dpkg`. Approval is not bypassed; declining it can leave the previous version installed.

Update-manifest signing is separate from OS platform signing. The private release key is stored as a GitHub Actions secret, not shipped in the app. Updates do not provide a general model/file download interface.

## Current limits and planned tools

### Know what the preview is showing

Preview displays source cuts, transforms, approximate color adjustments and text. Final transitions, some picture effects/fades, music ducking and cleanup are processed on export. Reverse preview seeks backward; it is not a full real-time reversed decode. Before/after compares the original picture, not pixel-accurate final renders.

### Not implemented yet

The following remain marked **Planned**, not advertised as working:

- Background removal and object/motion tracking.
- Green-screen and layered-video compositing.
- Multicam synchronization.
- Keyframe curve editing and variable speed ramps.
- Built-in screen/webcam recording.
- Animated word highlighting.
- Low-resolution editing proxies.

There is no automatic caption/title retiming after structural edits, no guarantee of flawless speech recognition, and no certification of broadcast loudness or perfect visual results. This is an alpha with a focused, sequential editing workflow.

No proprietary templates, stock media, premium effects code or paid cloud services are unlocked. This is independent software, not an affiliated or officially compatible replacement for other editors.

## Build, test and contribute

### Build requirements

Use **Node.js 22+**, npm, FFmpeg/FFprobe and, when rebuilding bundled speech components, **CMake plus a C/C++ compiler**. Network access is needed for build-time dependencies, the pinned speech-engine source and fixed speech data. End users do not run a caption-model downloader.

```sh
npm ci
npm run build:captions
npm test
npm run test:desktop
npm start
```

`npm run dev` serves a clearly labeled **browser interface preview**. It is not the full desktop editor and cannot use desktop filesystem/IPC features. On headless Linux, run desktop tests with `xvfb-run -a npm run test:desktop`.

| Command | Purpose |
|---|---|
| `npm run build` | Build the interface with Vite |
| `npm run build:captions` | Build/checksum the pinned portable caption engine and bundle its fixed data |
| `npm test` | Run unit and media/security integration fixtures |
| `npm run test:desktop` | Run startup/reload, studio editing/export, tool interaction and migration suites sequentially in Electron |
| `node tests/complete-desktop.cjs` | Exercise the new media/batch/preview/export tools |
| `node tests/editor-migration.cjs` | Check legacy migration and source-file preservation |
| `npm run package:mac` | Build a local Mac application directory |
| `npm run dist:mac` | Build release Mac ZIPs for the requested architecture |
| `npm run dist:win` | Build a Windows NSIS installer on Windows |
| `npm run dist:linux` | Build Debian and AppImage packages on Linux |
| `npm audit --omit=dev` | Audit runtime dependencies |
| `npm audit` | Audit all dependencies, including packaging tools |

Desktop tests use `OPENCODE_TMP_DIR` when set, otherwise the operating system’s temporary directory. Test screenshots and fixtures stay there and are removed after each run; checked-in screenshots are not overwritten. Some asset-preparation scripts still assume the development Mac’s tooling. Brand preparation additionally uses Python/Pillow and macOS `iconutil`; existing prepared icons are included for normal builds. Screenshot recreation uses network-fetched fixtures and local FFmpeg/Electron, then removes the temporary media.

### How releases are checked

GitHub Actions builds on native Mac Apple Silicon, Mac Intel, Windows and Linux runners. Publication is gated on the full dependency audit, unit/integration tests, all four desktop startup/editing/accessibility/export/migration suites, package builds, packaged-app launch checks, Debian installation and signed-manifest assembly. Media tools are installed explicitly on every platform.

For v0.4.0, all platform jobs and publication passed. The published manifest signature was independently checked against the app-pinned key, and all five package hashes/sizes matched GitHub’s uploaded-asset digests. See the [verification record](docs/VERIFICATION-0.4.md) and [successful workflow](https://github.com/stefanoromang/just-direct-it/actions/runs/46085466195).

Local verification recorded **23 unit/integration tests**, actual editing/export smoke tests and automated accessibility checks. This establishes the tested scope, not exhaustive customer-machine or every-feature certification. OS signing/notarization and broader manual accessibility/long-form 4K testing remain open.

Post-review fixes keep fades valid after scene splits, pause removal and speed/trim changes, and protect startup from aborted navigation. The current studio source passes **29 unit/integration tests and all four Electron suites**, including real four-container exports and rendering every offered effect, look and transition. Build tooling uses patched **cross-spawn 7.1.2, minimatch 11.0.10 and tar 8.0.2**; the full dependency audit reports no known vulnerabilities. See the [studio verification record](docs/STUDIO-VERIFICATION.md) for scope and limits.

### Useful project folders

```text
src/              Editor interface, storyboard helpers, styling and tool inventory
desktop/          Sandboxed Electron bridge, validation, captions, media rendering, updater
assets/brand/     Supplied logo, prepared platform icons and original artwork
assets/licenses/ Bundled speech-data license
scripts/          Speech-engine build, icon/screenshot preparation and release signing
tests/            Editing, export, caption, migration and update checks
docs/             Screenshots, feature notes, research and verification records
```

Found a bug or have a usability suggestion? [Open an issue](https://github.com/stefanoromang/just-direct-it/issues) with the app version, OS/processor, steps to reproduce, expected result and a screenshot when useful. Do not post private media, credentials or personal transcripts. Small, focused pull requests are easier to review than untested feature bundles.

## Frequently asked questions

**Is the editor free, and does it add a watermark?**

The included editor tools have no subscription/account gate or export watermark. You still provide your computer, storage, required media tools and rights-cleared media. No paid third-party cloud service is made free by this app.

**Can it edit offline?**

Yes, after installing the complete app and required FFmpeg/FFprobe tools. Caption recognition is local and bundled. Application-update checks naturally need internet.

**Do I need to download an AI model or connect ChatGPT?**

No. There is no model manager, LLM connection or generation page. Captions use fixed components included with the installer.

**Why does the preview sound/look different from the final export?**

The lightweight preview does not render the entire final transition/effect/audio-processing pipeline in real time. Export and review a short draft to check the finished treatment.

**Will rearranging scenes move my captions automatically?**

Not yet. Captions and titles use movie-timeline times. Regenerate or retime them after structural edits; the timing checker helps find overlaps and blocks beyond the end.

**Can I make a 4K movie from low-resolution footage?**

You can choose a larger output frame, but scaling does not recover missing source detail. It also increases render time and file size.

**Can I move one project JSON file to another computer?**

Not as a complete project. Timeline snapshots reference the shared workspace media. Preserve the entire workspace and review paths/compatibility when moving it.

**Why does macOS or Windows show a security warning?**

The packages are not yet Apple-notarized/Developer-ID-signed or Windows-Authenticode-signed. Download from the official release page and review the provided checksums; the update signature does not replace OS signing.

**Does the 120-item checklist mean everything is complete?**

No. It is a granular tool inventory, not 120 separate finished professional editing systems. Ten complex capabilities are explicitly Planned. The feature and verification documents distinguish current behavior from future work.

## More detail and acknowledgments

- [Twenty additions and exact boundaries](docs/FEATURES-20-NEW.md)
- [Baseline 100-item inventory](docs/FEATURES-100.md)
- [Current build/test/release verification](docs/VERIFICATION-0.4.md)
- [Desktop studio design](docs/STUDIO-REDESIGN.md) and [source verification](docs/STUDIO-VERIFICATION.md)
- [Editor feature research](docs/EDITOR-RESEARCH-2026-11.md)
- [Logo, palette and voice guide](docs/BRAND.md)
- [Third-party components and licenses](THIRD_PARTY_NOTICES.md)

The editor uses Electron, Lucide, FFmpeg/FFprobe integration and bundled whisper.cpp/Whisper caption components; each retains its applicable license. Screenshot fixtures use Unsplash media. The app logo was supplied by the creator and prepared locally, not replaced with generated artwork.

Historical REA research in `docs/RESEARCH.md` describes an earlier project scope only. It does not imply that the current editor includes those integrations, that proprietary implementation was copied, or that every competing editor was investigated.

---

**Made by Stefano Roman Gunness. Add a scene. Try an edit. Tell your story.**
