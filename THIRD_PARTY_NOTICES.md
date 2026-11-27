# Third-party notices

Just Direct it is independently authored by **Stefano Roman Gunness**. No affiliation with CapCut, ChatCut, Microsoft or other reference editors is claimed.

## Distributed components

- Electron / Chromium / Node.js retain upstream licenses/notices in the application distribution. Electron is MIT; Chromium includes multiple licensed components.
- Lucide icons: ISC, https://github.com/lucide-icons/lucide . No third-party editor artwork/logo/template packs are bundled.
- Application logo/icon: user-supplied cinema artwork, cropped and resized locally, with original and prepared assets in `assets/brand/`. No generated replacement is used.
- Repository screenshots: actual Electron interface using temporary scenic fixtures from Unsplash. No stock footage/images are bundled as an editor asset pack. Screenshot capture script records the image URLs; fixture files are deleted afterward.
- whisper.cpp caption engine: MIT, https://github.com/ggml-org/whisper.cpp , pinned v1.8.4. Its LICENSE and build provenance are bundled alongside the portable engine.
- Whisper speech data (base multilingual, ggml q5_1 conversion): MIT, OpenAI, https://github.com/openai/whisper and https://huggingface.co/ggerganov/whisper.cpp . A fixed 59,707,625-byte speech component is shipped solely for built-in offline captions. Its SHA-256 is verified during build and before recognition; OpenAI's license ships as `speech-LICENSE.txt`.

This fixed caption implementation is not a model-management feature. There is no in-app model download/selection, generative engine, LLM provider connection or universal inference runtime.

## External media tools

FFmpeg/FFprobe are not bundled; their independently installed builds/licenses apply. Debian declares an FFmpeg package dependency. No Draw Things, OpenCode, Ollama or other generation-service binary is integrated/distributed in this version.

## Build and verification

Vite (MIT), Playwright (Apache-2.0), axe-core/axe Playwright integration (MPL-2.0 where applicable), and electron-builder retain upstream licenses in their packages. Development dependencies are not exposed as a network service by the editor.

## Historical research

Raw local REA evidence of user-installed target apps remains excluded from the public repository/distributions. The historical findings report is for provenance, not a claim of current integrations or permission to copy proprietary code. Former catalog/model-engine implementation was removed in 0.3.0 at the user's request.

No API keys, user media, paid templates, fonts, music or stock assets are bundled. Users supply rights-cleared media.
