# Twenty additions in 0.4.0

These are twenty practical additions beyond the editor-only 0.3.0 work. No generator, LLM, model library or paid cloud feature is reintroduced. Not every item is a new rendering algorithm: the point is less effort in real editing.

| # | New tool | What it actually does |
|---|---|---|
| 1 | Media search | Filters your imported files by name without moving keyboard focus. |
| 2 | Media type filters | Shows videos, photos, audio, or everything. |
| 3 | Media sorting | Sorts the media shelf by import order, name or duration. |
| 4 | Source-only preview | Lets you inspect a media source separately from the movie sequence. |
| 5 | Multi-scene selection | Explicit checkboxes, plus Select all / Clear selection; no dragging required. |
| 6 | Batch removal | Reviews the selection, removes scenes from the movie, preserves originals, supports Undo. |
| 7 | Batch duplication | Inserts a deep copy after each selected scene; enforces the 100-scene limit. |
| 8 | Copy scene look | Copies picture/effect/framing settings, not trim points, source IDs, speed or sound. |
| 9 | Paste look to scenes | Applies that look to the selection (or current scene) in one undoable edit. |
| 10 | Compact storyboard | A persisted density choice for longer movies. |
| 11 | Loop preview | Repeats movie playback while the preview is playing. |
| 12 | Before / after | Shows the original picture without the preview’s transforms, grade or text. It is not a final-render difference comparison. |
| 13 | Safe-area guides | A preview-only text-safe rectangle; never appears in the export. |
| 14 | Save a still | Exports a PNG source frame at the selected scene/playhead. Does not burn in movie titles, grades or transitions. |
| 15 | Save movie audio | Exports the edited scenes and soundtrack as 48 kHz stereo PCM WAV, including enabled mixing/normalization. |
| 16 | Pre-export checks | Flags basic source registration, low-resolution sources, reverse-memory concerns, text overflow in time and caption timing. Not visual/anatomy certification. |
| 17 | Social export presets | YouTube/TV, Reels/Shorts, square and quick-review presets. Canvas change is a visible opt-in. |
| 18 | Pacing shortcuts | Caps scenes at 2, 4 or 6 output seconds without extending source footage. Does not guess semantic highlights. |
| 19 | Saved-project search | Filters saved timeline copies by their displayed name. |
| 20 | Caption timing check | Reports overlapping blocks and captions past the movie end without changing wording/timing. |

Caption/title positions do not automatically follow structural scene edits yet. The app calls this out; regenerate/retime captions after changing scene order or length.
