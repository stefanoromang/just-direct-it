const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../desktop/core.cjs');
const { localEndpoint } = require('../desktop/engines.cjs');
const { builtinFacts } = require('../desktop/models.cjs');
const { dimensions, overlapFor, durationOf } = require('../desktop/media.cjs');
const assets = [{ id: 'v1', name: 'A', type: 'video', duration: 8 }, { id: 'i1', name: 'B', type: 'image', duration: 5 }];
const project = { name: 'Film', clips: [{ id: 'c1', assetId: 'v1', start: 0, duration: 5 }], captions: [], transition: 'cut', look: 'natural', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true };
test('project boundary rejects out-of-source trims, unknown media, injected filters and invalid times', () => {
  assert.equal(core.validateProject(project, assets).clips.length, 1);
  for (const p of [ { ...project, look: 'null;movie=/etc/passwd' }, { ...project, clips: [{ id: 'c', assetId: 'v1', start: 7, duration: 3 }] }, { ...project, clips: [{ id: 'c', assetId: 'unknown', start: 0, duration: 3 }] }, { ...project, clips: [{ id: 'c', assetId: 'v1', start: NaN, duration: 3 }] }, { ...project, captions: [{ start: 2, end: 1, text: 'bad' }] } ]) assert.throws(() => core.validateProject(p, assets));
  for (const f of ['../bad', '..', '/absolute', 'name\0.bin']) assert.throws(() => core.filename(f));
});
test('local director edits only supported properties and keeps source range safe', () => {
  const result = core.localPlan('Cinematic, vertical, trim each shot to 3 seconds. Animate images.', project, assets);
  assert.equal(result.project.look, 'cinematic'); assert.equal(result.project.ratio, '9:16'); assert.equal(result.project.clips[0].duration, 3); assert.equal(project.clips[0].duration, 5);
  assert.doesNotThrow(() => core.validateProject(result.project, assets));
});
test('online director requires explicit consent before model lookup or provider calls', async () => {
  await assert.rejects(require('../desktop/engines.cjs').direct({ prompt: 'Edit this', project, assets, model: 'provider/paid', cloudConsent: false }), /Confirm/);
});
test('SRT round-trip and malformed input rejection', () => {
  const captions = [{ start: 1.25, end: 4.5, text: 'Hello\nworld' }];
  assert.deepEqual(core.parseSrt(core.srt(captions)), captions);
  assert.throws(() => core.parseSrt('not a subtitle'));
  assert.equal(core.timestamp(3661.012), '01:01:01,012');
});
test('loopback only engine boundary', () => {
  assert.equal(localEndpoint('http://127.0.0.1:7860'), 'http://127.0.0.1:7860');
  for (const e of ['https://127.0.0.1:7860', 'http://localhost:7860', 'http://example.com', 'http://127.0.0.1:7860/private', 'http://a:b@127.0.0.1:7860', 'http://127.0.0.1:7860/?x=1']) assert.throws(() => localEndpoint(e));
});
test('fit reports unknown metadata and non-Mac engine limits rather than promising compatibility', () => {
  const m = { file: 'model.ckpt', name: 'Image', version: 'flux1', text_encoder: 'text.ckpt' };
  assert.equal(core.fit(m, { platform: 'darwin', arch: 'arm64', memoryGB: 128 }, {}).status, 'unknown');
  assert.equal(core.fit(m, { platform: 'linux', arch: 'x64', memoryGB: 128 }, {}).status, 'engine-needed');
  assert.equal(core.fit(m, { platform: 'darwin', arch: 'arm64', memoryGB: 8 }, { 'model.ckpt': 10 * 2 ** 30, 'text.ckpt': 3 * 2 ** 30 }).status, 'heavy');
  assert.deepEqual(core.dependencies({ ...m, clip_encoder: 'text.ckpt' }), ['model.ckpt', 'text.ckpt']);
});
test('model type does not confuse an image architecture with video', () => {
  assert.equal(core.kind({ name: 'Anima', version: 'cosmos2.5_2b', note: 'A text-to-image model' }), 'image');
  assert.equal(core.kind({ name: 'LTX', version: 'ltx2_3' }), 'video');
  assert.equal(core.kind({ name: 'SeedVR2 7B' }), 'enhance');
});
test('metadata extractor treats source as inert data and handles nested calls', () => {
  const source = 'private static var fileSHA256 = ["a.ckpt": "' + 'a'.repeat(64) + '"]\npublic static let builtinSpecifications = [' + [1, 2, 3].map(i => `Specification(name: "Model ${i}", file: "m${i}.ckpt", version: .flux1, textEncoder: "text.ckpt", objective: .u(conditionScale: 1000), note: "a (parenthesis)")`).join(',') + ']';
  const result = builtinFacts(source); assert.equal(result.models.length, 3); assert.equal(result.hashes['a.ckpt'], 'a'.repeat(64)); assert.equal(result.models[0].text_encoder, 'text.ckpt');
  assert.throws(() => builtinFacts('format changed'));
});
test('export geometry is even and transition duration matches the timeline', () => {
  assert.deepEqual(dimensions('16:9', 1080), [1920, 1080]); assert.deepEqual(dimensions('9:16', 1080), [608, 1080]);
  const p = { ...project, transition: 'fade', clips: [{ duration: 3 }, { duration: 2 }] };
  assert.equal(overlapFor(p), 0.4); assert.equal(durationOf(p), 4.6);
});
