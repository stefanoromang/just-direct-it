const { test } = require('node:test');
const assert = require('node:assert/strict');

test('studio scene positions match real transition and speed timing', async () => {
  const { timelineScenes, effects, looks, transitions } = await import('../src/studio.mjs');
  const p={transition:'fade',transitionDuration:.4,clips:[{duration:4,speed:2},{duration:3,speed:1}]};
  assert.deepEqual(timelineScenes(p).map(s=>[s.start,s.length]),[[0,2],[1.6,3]]);
  assert.deepEqual(timelineScenes({...p,transition:'cut'}).map(s=>s.start),[0,2]);
  const { TRANSITIONS, LOOKS }=require('../desktop/core.cjs');
  assert.deepEqual(transitions.map(t=>t[0]),TRANSITIONS);
  assert.deepEqual(looks.map(l=>l[0]),Object.keys(LOOKS));
  assert.equal(effects.length,7);
});
