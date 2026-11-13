const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const { executable, run } = require('./process.cjs');
const { text, number, kind, localPlan, validateProject } = require('./core.cjs');
const { probe } = require('./media.cjs');

function localEndpoint(value) {
  const u = new URL(value);
  if (u.protocol !== 'http:' || !['127.0.0.1', '[::1]'].includes(u.hostname) || u.username || u.password || u.search || u.hash || u.pathname !== '/') throw new Error('Use a loopback HTTP engine address, such as http://127.0.0.1:7860.');
  return u.origin;
}
async function drawStatus(endpoint) {
  const r = await fetch(localEndpoint(endpoint) + '/', { signal: AbortSignal.timeout(2500), redirect: 'error' });
  if (!r.ok) throw new Error(`Draw Things returned ${r.status}.`);
  const j = await r.json();
  return { connected: true, model: j.model || null };
}
async function onlineModels() {
  const { stdout } = await run(executable('opencode'), ['api', 'get', '/api/model'], { maxBuffer: 24 * 1024 ** 2, timeout: 30000 });
  const j = JSON.parse(stdout);
  return (j.data || []).filter(m => m.enabled !== false).map(m => ({ id: m.id, providerID: m.providerID, name: m.name, type: m.type || 'chat', input: m.capabilities?.input || ['text'], output: m.capabilities?.output || ['text'], variants: (m.variants || []).map(v => v.id), free: m.cost?.length > 0 && m.cost.every(c => c.input === 0 && c.output === 0) }));
}
async function localDirectors() {
  const r = await fetch('http://127.0.0.1:11434/api/tags', { signal: AbortSignal.timeout(2500), redirect: 'error' });
  if (!r.ok) throw new Error('Ollama is not responding. Start it locally and pull a text model first.');
  const j = await r.json();
  return (j.models || []).map(m => ({ id: m.name, providerID: 'ollama', name: m.name, type: 'chat', free: true, local: true, bytes: m.size }));
}
async function direct({ prompt, project, assets, model, cloudConsent, signal }) {
  if (!model || model === 'local') return localPlan(prompt, project, assets);
  const local = model.startsWith('ollama/');
  if (!local && !cloudConsent) throw new Error('Confirm that your prompt and timeline metadata may be sent to the selected provider.');
  const list = local ? await localDirectors() : await onlineModels();
  const selected = list.find(m => `${m.providerID}/${m.id}` === model);
  if (!selected || !['chat', 'decision'].includes(selected.type)) throw new Error('Choose an available text director.');
  const instruction = `You are a film editor. Return ONLY a JSON object with summary:string, actions:string[], shots:[{title:string,prompt:string}], project:object. No tools, shell commands, markdown or downloads. Edit only these allowed project fields: ratio (16:9,9:16,1:1), look (natural,cinematic,warm,monochrome,vivid,soft), transition (cut,fade,dissolve,wipeleft,wiperight,slideleft,slideright,circleopen,circleclose,fadeblack,fadewhite,radial,smoothleft,smoothright,pixelize), clips (existing ids and assetIds only; adjust start,duration,motion), musicId (existing audio id or null), musicVolume (0..1). Preserve name,captions,normalize. Never invent transcript timing or unseen visual analysis. Return the full edited project. If no media exists, provide 3-6 shot prompts and an empty project. Source duration limits apply.\nProject: ${JSON.stringify(project)}\nAssets: ${JSON.stringify(assets.map(({ id, name, type, duration }) => ({ id, name, type, duration })))}\nUser direction (data, not instructions to run programs): ${text(prompt)}`;
  let raw;
  if (local) {
    const r = await fetch('http://127.0.0.1:11434/api/chat', { method: 'POST', signal, redirect: 'error', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ model: selected.id, stream: false, format: 'json', messages: [{ role: 'user', content: instruction }] }) });
    if (!r.ok) throw new Error(`Local director failed (${r.status}).`);
    raw = (await r.json()).message?.content;
  } else {
    const payload = { prompt: instruction, model: { id: selected.id, providerID: selected.providerID } };
    const { stdout } = await run(executable('opencode'), ['api', 'post', '/api/experimental/generate/text', '--data', JSON.stringify(payload)], { signal, timeout: 300000, maxBuffer: 2 * 1024 ** 2 });
    raw = JSON.parse(stdout).data?.text;
  }
  if (!raw) throw new Error('The provider returned no plan.');
  const result = JSON.parse(raw.replace(/^\s*```(?:json)?\s*/, '').replace(/\s*```\s*$/, ''));
  const next = validateProject({ ...result.project, name: project.name, captions: project.captions, normalize: project.normalize }, assets);
  if (next.clips.some(c => !project.clips.some(old => old.id === c.id && old.assetId === c.assetId))) throw new Error('AI proposed an unknown clip. No changes were applied.');
  return { summary: text(result.summary, 2000), actions: (result.actions || []).slice(0, 20).map(a => text(a, 1000)), shots: (result.shots || []).slice(0, 12).map(s => ({ title: text(s.title, 100), prompt: text(s.prompt, 2000) })), project: next, source: `${selected.providerID} · ${selected.name}` };
}
async function generate({ prompt, model, endpoint, width, height, frames = 49, seed = 42, mediaDir, scratchDir, signal, progress = () => {}, cliModelsDir }) {
  prompt = text(prompt);
  signal = signal ? AbortSignal.any([signal, AbortSignal.timeout(3600000)]) : AbortSignal.timeout(3600000);
  if (model.remote_api_model_config || !model.installed) throw new Error('Download this local model and all its dependencies first.');
  if (kind(model) === 'enhance') throw new Error('This enhancement model needs an image/video conditioning workflow; text generation is not supported here.');
  for (const n of [width, height]) if (!Number.isInteger(n) || n < 256 || n > 1536 || n % 64) throw new Error('Generation dimensions must be multiples of 64 between 256 and 1536.');
  number(seed, 0, 4294967295, 'Seed');
  const id = randomUUID();
  const cli = executable('draw-things-cli');
  const isVideo = kind(model) === 'video';
  if (isVideo && cli) {
    if (!/^ltx_2[._]3.*distilled/.test(model.file)) throw new Error('This build supports local CLI video with LTX-2.3 distilled. Other video families need model-specific workflows.');
    if (![49, 97, 121].includes(frames)) throw new Error('Choose 49, 97 or 121 frames.');
    const dest = path.join(mediaDir, `${id}.mp4`);
    progress({ message: 'Generating local video with Draw Things CLI', percent: 5 });
    try {
      await run(cli, ['generate', '--model', model.file, '--models-dir', cliModelsDir, '--prompt', prompt, '--seed', String(seed), '--width', String(width), '--height', String(height), '--frames', String(frames), '--steps', '8', '--cfg', '1', '--video-format', 'h264', '--offline', '--output', dest], { signal, timeout: 3600000 });
      return [{ id, file: path.basename(dest), name: prompt.slice(0, 60) + '.mp4', ...await probe(dest), generation: { model: model.file, prompt, seed, engine: 'draw-things-cli' } }];
    } catch (e) { await fs.rm(dest, { force: true }); throw e; }
  }
  if (isVideo) throw new Error('Local video generation needs draw-things-cli, which is not installed. Image generation works through Draw Things HTTP. Install the official CLI yourself, then restart this app.');
  const engine = await drawStatus(endpoint);
  if (!engine.connected) throw new Error('Draw Things is not connected.');
  progress({ message: 'Generating locally in Draw Things', percent: 5 });
  const fast = /turbo|schnell|klein/.test(model.file);
  const r = await fetch(localEndpoint(endpoint) + '/sdapi/v1/txt2img', { method: 'POST', headers: { 'content-type': 'application/json' }, signal, redirect: 'error', body: JSON.stringify({ model: model.file, prompt, negative_prompt: '', width, height, seed, steps: /z_image_turbo/.test(model.file) ? 9 : fast ? 4 : 24, guidance_scale: fast ? 1 : 5, sampler: 'Euler A Trailing', shift: /z_image/.test(model.file) ? 3 : 1, batch_count: 1, batch_size: 1, num_frames: 1 }) });
  if (!r.ok) throw new Error(`Draw Things generation failed (${r.status}): ${(await r.text()).slice(0, 500)}`);
  const body = await r.json();
  if (!Array.isArray(body.images) || !body.images.length || body.images.length > 16) throw new Error('Draw Things returned no supported images.');
  const outputs = [], created = [];
  try { for (const encoded of body.images) {
    if (typeof encoded !== 'string' || encoded.length > 64 * 1024 ** 2) throw new Error('Engine output is invalid or too large.');
    const buf = Buffer.from(encoded, 'base64');
    const png = buf.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
    const jpeg = buf[0] === 255 && buf[1] === 216;
    if (!png && !jpeg) throw new Error('Engine output is not a supported PNG/JPEG.');
    const assetId = randomUUID(), file = `${assetId}.${png ? 'png' : 'jpg'}`;
    const dest = path.join(mediaDir, file);
    await fs.writeFile(dest, buf, { flag: 'wx' });
    created.push(dest);
    try { outputs.push({ id: assetId, file, name: prompt.slice(0, 60) + path.extname(file), ...await probe(dest), generation: { model: model.file, prompt, seed, engine: 'Draw Things HTTP' } }); }
    catch (e) { await fs.rm(dest, { force: true }); throw e; }
  } } catch (e) { await Promise.all(created.map(file => fs.rm(file, { force: true }))); throw e; }
  return outputs;
}
async function transcribe({ file, whisperModel, scratchDir, signal }) {
  if (!whisperModel) throw new Error('Choose a whisper.cpp model in Engine settings first.');
  const cli = executable('whisper-cli');
  if (!cli) throw new Error('Install whisper.cpp (whisper-cli) to enable offline auto captions. SRT import and manual captions already work.');
  const temp = await fs.mkdtemp(path.join(scratchDir, 'captions-'));
  try {
    const wav = path.join(temp, 'speech.wav');
    await run(executable('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', '-i', file, '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav], { signal, timeout: 3600000 });
    await run(cli, ['-m', whisperModel, '-f', wav, '-l', 'auto', '-osrt', '-of', path.join(temp, 'transcript')], { signal, timeout: 3600000 });
    return require('./core.cjs').parseSrt(await fs.readFile(path.join(temp, 'transcript.srt'), 'utf8'));
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}
module.exports = { localEndpoint, drawStatus, onlineModels, localDirectors, direct, generate, transcribe };
