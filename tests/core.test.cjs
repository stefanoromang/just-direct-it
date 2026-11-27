const { test } = require('node:test');
const assert = require('node:assert/strict');
const core = require('../desktop/core.cjs');
const { dimensions, overlapFor, durationOf } = require('../desktop/media.cjs');
const assets = [{ id: 'v1', name: 'A', type: 'video', duration: 8 }, { id: 'i1', name: 'B', type: 'image', duration: 5 }];
const project = { name: 'Film', clips: [{ id: 'c1', assetId: 'v1', start: 0, duration: 5 }], captions: [], transition: 'cut', look: 'natural', ratio: '16:9', musicId: null, musicVolume: .25, normalize: true };
test('project boundary rejects out-of-source trims, unknown media, injected filters and invalid times', () => {
  assert.equal(core.validateProject(project, assets).clips.length, 1);
  for (const p of [{ ...project, look: 'null;movie=/etc/passwd' }, { ...project, clips: [{ id: 'c', assetId: 'v1', start: 7, duration: 3 }] }, { ...project, clips: [{ id: 'c', assetId: 'unknown', start: 0, duration: 3 }] }, { ...project, clips: [{ id: 'c', assetId: 'v1', start: NaN, duration: 3 }] }, { ...project, captions: [{ start: 2, end: 1, text: 'bad' }] }]) assert.throws(() => core.validateProject(p, assets));
  for (const f of ['../bad', '..', '/absolute', 'name\0.bin']) assert.throws(() => core.filename(f));
});
test('SRT round trip, silence and malformed input', () => {
  const captions = [{ start: 1.25, end: 4.5, text: 'Hello\nworld' }];
  assert.deepEqual(core.parseSrt(core.srt(captions)), captions); assert.deepEqual(core.parseSrt(''), []);
  assert.throws(() => core.parseSrt('not a subtitle')); assert.equal(core.timestamp(3661.012), '01:01:01,012');
});
test('export geometry is even and crossfade duration matches the timeline', () => {
  assert.deepEqual(dimensions('16:9',1080),[1920,1080]); assert.deepEqual(dimensions('9:16',1080),[608,1080]); assert.deepEqual(dimensions('4:5',1080),[864,1080]);
  const p={...project,transition:'fade',clips:[{duration:3},{duration:2}]}; assert.equal(overlapFor(p),.4);assert.equal(durationOf(p),4.6);
});
