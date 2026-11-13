# Reference research and scope

## REA investigation

**Question:** Which installed reference artifacts and interfaces can inform an independent local-first creative studio without copying proprietary implementation?

### ChatCut 0.9.13 — partial static inspection

- Target: `/Users/stefano/Applications/ChatCut.app/Contents/Resources/app.asar`.
- Root SHA-256: `df474d5085051abfe4faf33cf83f5f67ce9c99a3cf784a0c0b1f88ac1dd94b6e`.
- Final parent Evidence: `ev_134f448f0d745385e0f89cd42bcd3843fc2694999c122c2f6cee446a701bc159`.
- Summary Evidence: `ev_e763c15d03cd679f7867edf5b6db15705c8e48f94bd475989b704d357a84e5a1`.
- Exact selected paths: `package.json`, `out/main/chunks/headless-tools-l1W8AEIM.js`, `out/main/mcp/server.js`, `out/renderer/assets/generation-settings-panel-ClajWBqN.js`.
- Observed: package identity and version; a generation-settings renderer export; declared headless-MCP factories in selected source syntax. Earlier focused view `ev_2805e763933cf7afc65265701dfc4970b2d3a2c798e9fa9dedcf959da6bdf53f` recovered `createHeadlessMcpTools` and `createHeadlessMcpToolsFromEnvironment` export names.
- Coverage: 3 JavaScript sources parsed, 4 selected artifacts; 7,905 other inventoried files unselected. Source imports into the proprietary engine were not followed. Static syntax does not establish runtime reachability or full feature behavior.
- Integrity: **40 contradictions** between ASAR metadata and unpacked native dependencies. REA initially refused analysis; an explicit `record-and-continue` retry retained those bytes as untrusted. Signing/stripping can cause such mismatches, but this investigation did not establish their cause. This is not a malware verdict.
- No ChatCut binaries were executed by this investigation, no premium gates bypassed, and no application source/assets were copied into the implementation.

### Draw Things 26.1020.0 — resource identity + separate HTTP observation

- Target: `/Applications/Draw Things.app` resource-only lane.
- Evidence: `ev_4816596b320f5a23437e9935bf87cb29a5ea4c2cb32f6b7853770422e7caf843`.
- Observed plist: bundle ID `com.liuliu.draw-things`, build `261020.0`, short version `26.1020.0`, declared `drawthings` URL scheme.
- Limitation: no executable digest in this resource-only observation. No native decompilation was done. Installed deep REA providers were unavailable; built-in resource/static tools sufficed for this narrow question.
- Separate direct runtime observation: local HTTP `/` returned configuration on port 7860. A 256×256 FLUX.2 klein request produced a valid PNG in 27.5 seconds. This establishes that specific image workflow—not all models or video behavior.

REA sessions were closed. The final ChatCut bundle was exported before closing. Opening the Draw Things resource lane had cleared earlier retained records, so a final, explicitly expanded manifest-inclusive ChatCut observation was saved in one call sequence with export and close. Empty intermediate exports were removed. The full evidence bundle is gzip-compressed to reduce disk usage; decompression restores the original JSON bytes. Raw target-derived evidence is local-only and excluded from the public repository and application distributions; this report preserves the bounded conclusions and Evidence identities.

### CapCut — official documentation, not binary analysis

CapCut was not found in the installed application paths checked. No shipped CapCut behavior was claimed from REA.

- https://www.capcut.com/help/capcut-pro
- https://www.capcut.com/resource/capcut-standard-vs-pro
- https://www.capcut.com/resource/ai-video-editor-guide

Official pages describe captions, transition/effect libraries, multi-track editing, keyframes, background removal, motion tracking, voice tools and generative workflows. Paid/free gates differ by platform, region and version. This project independently implements only the subset listed in README; no paid assets or proprietary algorithms were copied.

## Integration sources

- Draw Things community README: https://github.com/drawthingsai/draw-things-community
- HTTP API request/response definitions: `Libraries/HTTPAPIServer/Sources/HTTPAPIServer.swift` and `ServerModels.swift` in that repository. They establish `/sdapi/v1/txt2img`, recognized parameter behavior and base64 image responses; they do not establish an MP4-over-HTTP endpoint.
- Official CLI guide: `.agents/skills/use-drawthings-cli/SKILL.md` in that repository. No CLI was installed here.
- Public model catalog metadata: https://models.drawthings.ai/models.json and `/uncurated_models.json`.
- Sizes/checksums: `/file_sizes_metadata.json`, `/models_sha256.json`, `/uncurated_models_sha256.json`.
- Built-in model facts/checksums extracted as inert metadata from `Libraries/ModelZoo/Sources/ModelZoo.swift`; no Swift implementation is bundled.
- Weight host verified by HEAD: https://static.libnnc.org/ . An example Z-Image weight returned HTTP 200 and its content length; no large weight was downloaded for verification.
- Hugging Face public model and repository-tree APIs. Gated/checksum-redacted results remain explicitly unsupported.
- OpenCode V2: https://opencode.ai/docs/api and `/docs/openapi.json`. The implementation uses authenticated CLI API discovery, metadata stripping and the stateless `/api/experimental/generate/text` endpoint. It does not run an unconstrained agent for edits.
- whisper.cpp: https://github.com/ggml-org/whisper.cpp . Local caption adapter, not live-tested on this Mac.

## Answers to original goals

| Goal | Status |
|---|---|
| One simple desktop workspace | Implemented alpha; actual desktop UI tested |
| Hardware-aware model suggestions | Implemented conservative rules/size estimates, not benchmarks |
| Every online image/video model | Not achievable as a universal promise; 789-entry snapshot + live feeds + bounded HF discovery |
| Existing local model folders | Scanned without copying; engine registration remains separate |
| Free and paid OpenCode text models | Dynamic discovery verified; cloud request needs consent and provider availability |
| Prompt-driven editing | Local rules verified; online/local LLM adapters implemented with validated plans |
| Local image generation | Actual HTTP generation verified |
| Local video generation | LTX-2.3 CLI adapter; engine absent, end-to-end unknown |
| Automatic subtitles | Offline adapter; engine absent. SRT/manual captions and rendered subtitles tested |
| Transitions, images, audio, export | Real FFmpeg tests pass for the implemented subset |
| Proactive perfect anatomy/realistic motion | Not guaranteed; technical checks only and human review explicitly required |
| All CapCut/ChatCut Pro capabilities | Not implemented; major gaps documented rather than presented as finished |

The UI design is an independent charcoal/lime desktop editor. No landing page, stock footage, claimed customer proof or reference-product artwork was used. Marketing-page hero/section checkers are not applicable to the application shell; actual responsive Electron layouts were tested instead.
