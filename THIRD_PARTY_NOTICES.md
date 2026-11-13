# Third-party notices

Just Direct it is independently authored by **Stefano Roman**. ChatCut, CapCut, Draw Things, OpenCode, Ollama, model names and provider names are trademarks of their owners. No affiliation or endorsement is claimed.

## Distributed runtime dependencies

- Electron / Chromium / Node.js: their upstream licenses and notices are retained in the packaged Electron distribution. Electron is MIT; Chromium contains components with multiple open-source licenses.
- Lucide icons: ISC license, https://github.com/lucide-icons/lucide . No reference-product logo or artwork is bundled.

## Build and verification dependencies

- Vite: MIT.
- Playwright: Apache-2.0.
- electron-builder and its transitive tools: upstream licenses in `node_modules/` and `package-lock.json`. They are build tooling, not a service the app exposes to untrusted remote users. See `docs/VERIFICATION.md` for audit results.

## External engines—not bundled

FFmpeg/FFprobe, Draw Things / draw-things-cli, whisper.cpp, OpenCode and Ollama are independently installed programs or services. Their licenses govern their distribution and use. This package does not distribute their binaries or auto-install them.

Draw Things community source is GPL-v3 with additional explanatory licensing guidance from its authors. This project does not incorporate its Swift generation implementation or bundle/download its inference server automatically. It communicates with separately installed engines and extracts only model identifiers, dependency filenames, names, checksum facts and descriptive catalog metadata for interoperability. The catalog retains author/copyright/Hugging Face references where supplied. Consult upstream terms before redistributing catalog descriptions or substantially deep-integrating/bundling a GPL engine.

Model weights are not bundled. Each weight has its own license, restrictions and acceptable-use terms. “Downloadable” does not mean unrestricted commercial use. Users review those terms before starting downloads. Publisher-supplied metadata is not legal advice.

## Research evidence

The local `docs/chatcut-rea-evidence.json.gz` is read-only analysis evidence of a user-installed application, retained for this development investigation. It may contain recovered target strings and source-derived graph data. It is not part of the packaged application and should not be published as an application asset or used to copy proprietary implementation.

No API keys, user media, proprietary template packs, fonts, music or paid stock assets are bundled.
