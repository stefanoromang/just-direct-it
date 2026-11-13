const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { inventory } = require('../desktop/models.cjs');
const core = require('../desktop/core.cjs');
const { generate, onlineModels, direct } = require('../desktop/engines.cjs');
const tempRoot = '/private/var/folders/sc/gbz1866d7b30rzfgf283fcj00000gn/T/opencode';
(async () => {
  const temp = await fs.mkdtemp(path.join(tempRoot, 'jdi-live-'));
  try {
    const c = require('../assets/catalog.json');
    const scan = await inventory(c, [path.join(os.homedir(), 'Library/Containers/com.liuliu.draw-things/Data/Documents/Models')], core.hardware());
    const model = scan.models.find(m => m.file === 'flux_2_klein_4b_q8p.ckpt' && m.installed);
    assert.ok(model, 'The live check requires the installed FLUX.2 klein model.');
    const start = Date.now();
    const outputs = await generate({ prompt: 'A single red ceramic cup on a wooden table, soft window light, simple product photograph.', model, endpoint: 'http://127.0.0.1:7860', width: 256, height: 256, seed: 42, mediaDir: temp, scratchDir: temp, signal: AbortSignal.timeout(300000), progress: p => console.log(p.message) });
    assert.equal(outputs.length, 1); assert.equal(outputs[0].width, 256); assert.equal(outputs[0].height, 256);
    console.log(`PASS: real Draw Things HTTP PNG generation, ${((Date.now() - start) / 1000).toFixed(1)}s.`);
    const list = await onlineModels(), free = list.find(m => m.free && m.type === 'chat' && /flash/i.test(m.id));
    assert.ok(free); console.log(`Checking one free-tier director: ${free.providerID}/${free.id}`);
    const project = { name: 'Engine test', clips: [], captions: [], transition: 'cut', look: 'natural', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true };
    const plan = await direct({ prompt: 'Plan three shots of ocean waves in morning light. Use a cinematic look.', project, assets: [], model: `${free.providerID}/${free.id}`, cloudConsent: true, signal: AbortSignal.timeout(300000) });
    assert.ok(plan.summary); assert.ok(plan.shots.length > 0); assert.equal(plan.project.clips.length, 0);
    console.log(`PASS: live OpenCode discovery (${list.length} total, ${list.filter(m => m.free).length} free) and validated free-tier director JSON.`);
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
})().catch(e => { console.error(e.message); process.exitCode = 1; });
