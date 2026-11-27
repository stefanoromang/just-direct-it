# Easy editor research — 26 November 2026

This is a bounded review of documented features, **not** a claim to have inspected every editor or a measured ranking of what most people use. Vendor pages do not supply comparable feature-usage telemetry. Priorities are analyst judgments based on overlap between beginner workflows and documented capabilities.

## Reviewed official sources

1. CapCut: https://www.capcut.com/tools/film-editor and https://www.capcut.com/tools/auto-video-editor — trimming, captions, speed, looks, layered media, templates, background tools. “Free” and Pro access varies by region/build; marketing claims are not a license to redistribute paid assets.
2. Microsoft Clipchamp: https://clipchamp.com/en/video-editor/ and https://support.microsoft.com/en-us/clipchamp/how-to-use-silence-removal — import, automatic drafts, captions, voice/audio cleanup, pause removal. Its cloud recognition differs from our local route.
3. Shotcut: https://shotcut.org/features/ — undo/redo, playlist/storyboard-like media management, trimming, subtitles, audio fades/ducking, filters, proxy editing, export presets and shortcuts.
4. OpenShot: https://www.openshot.org/features/ — approachable timeline, titles, transitions, effects, recording and keyframes.
5. iMovie: https://support.apple.com/imovie and linked user guides — beginner movie building, arrangement, effects, audio and sharing. The marketing URL redirected to support; no unseen iMovie behavior is asserted.
6. DaVinci Resolve: https://www.blackmagicdesign.com/products/davinciresolve/edit — source trims, insertion, titles, dynamic zoom, audio, subtitles, export presets, markers, advanced compositing. Studio-only AI features are not assumed free.

Kdenlive's requested `/en/features/` URL returned 404; it was not counted as reviewed evidence. Other editors were not exhaustively investigated.

## Product decisions

- Default to a numbered workflow and large storyboard scenes; keep technical model/engine panels optional.
- Use a clear label beside every common action, 44px minimum targets, readable text and stable keyboard focus.
- Undo/redo must precede destructive-feeling edits. Originals stay unchanged.
- Captions should process audio only, preserve real timestamps, work offline with built-in speech components, and remain editable. Never invent word timings. The user's final editor-only direction superseded the initially considered one-time setup/download UI.
- Caption style/position/size belong to the project; source captions stay reusable.
- Common clip changes (speed, rotate, mirror, framing, fades, volume, basic cleanup) need direct controls, not prompts or a node graph.
- No paywall, watermark, premium-asset theft, LLM connection or cloud generation. Local compute/storage is still required. Generative tools and model management were removed at the user's explicit request.
- The 100-item feature inventory is an explicit product checklist with honest availability/status, **not 100 newly completed professional editing systems**. Complex tracking, segmentation and generative repair remain separate engineering work.

## Scope and compatibility

Changes reach project validation/migration, source/preview timing, renderer controls, final video/audio filters, captions, desktop IPC and tests. New options have old-project defaults. No original media or previous project file is deleted. Incompatible future project fields must not be silently discarded by older released apps.
