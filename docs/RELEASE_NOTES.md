# Just Direct it 0.2.1

**Created by Stefano Roman.** Independent local-first creative studio, alpha release.

## Downloads

- **macOS Apple Silicon:** `Just-Direct-it-0.2.1-mac-arm64.zip`.
- **macOS Intel:** `Just-Direct-it-0.2.1-mac-x64.zip`.
- **Windows x64:** `Just-Direct-it-0.2.1-win-x64.exe`, per-user installer.
- **Debian/Ubuntu x64:** `Just-Direct-it-0.2.1-linux-x64.deb`.
- **Linux x64:** `Just-Direct-it-0.2.1-linux-x64.AppImage`, per-user portable alternative.

The release includes an Ed25519-signed update manifest and SHA-256 checksums. Platform signing/notarization is not configured; macOS and Windows may display security warnings.

## New

- Stefano Roman creator credit in application settings and package metadata.
- Cross-platform packaging and native-platform CI smoke tests.
- Daily GitHub application-update checks while open, catch-up on launch, automatic verified download and safe idle installation. Work is saved first; active renders/downloads are never interrupted for an update.
- Debian system installation triggers the normal PolicyKit administrator prompt. AppImage and user-owned Mac/Windows installations need no updater elevation.
- Final save locks editing briefly before replacement; installer tests verify actual fixture replacement and corrupted-package refusal.

## Creative tools

Sequential timeline editing, local rules-based edit plans, six looks, transition choices, still-image motion, soundtracks, manual/imported captions, FFmpeg exports, hardware-aware model suggestions, model folders and verified downloads. Separately installed engines enable supported AI integrations.

## Limits

This is not full CapCut/ChatCut parity or universal model inference. Draw Things local generation is macOS-specific. The Windows/Linux editor, model manager and supported online/local text-director integrations do not make Draw Things image/video engines available on those platforms. FFmpeg/FFprobe must be installed separately on Mac/Windows; Debian declares FFmpeg as a dependency. whisper.cpp, Ollama, OpenCode and Draw Things CLI are separate optional installations.

No API keys, user media, model weights or proprietary reverse-engineering evidence are shipped. Free-model service availability and prices may change. Human review is required for generated anatomy, motion, captions and final exports.
