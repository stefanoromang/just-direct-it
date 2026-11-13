const fs = require('node:fs/promises');
const { createReadStream, createWriteStream } = require('node:fs');
const { createHash, randomUUID } = require('node:crypto');
const path = require('node:path');
const { Transform, Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
const { filename, dependencies, kind, fit } = require('./core.cjs');

async function json(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error(`Catalog request failed (${r.status}).`);
  if (Number(r.headers.get('content-length')) > 12 * 1024 ** 2) throw new Error('Catalog is too large.');
  const body = await r.text();
  if (body.length > 12 * 1024 ** 2) throw new Error('Catalog is too large.');
  return JSON.parse(body);
}
function builtinFacts(source) {
  const records = [];
  const begin = source.indexOf('public static let builtinSpecifications');
  if (begin < 0) throw new Error('Draw Things catalog format changed; keep the previous catalog.');
  let pos = begin;
  while ((pos = source.indexOf('Specification(', pos)) !== -1) {
    let depth = 1, quoted = false, escaped = false, end = pos + 14;
    for (; end < source.length && depth; end++) {
      const c = source[end];
      if (quoted) { if (escaped) escaped = false; else if (c === '\\') escaped = true; else if (c === '"') quoted = false; }
      else if (c === '"') quoted = true;
      else if (c === '(') depth++;
      else if (c === ')') depth--;
    }
    const block = source.slice(pos, end);
    const str = key => block.match(new RegExp(`\\b${key}:\\s*"([^"\\n]+)"`))?.[1];
    const file = str('file'), name = str('name'), version = block.match(/\bversion:\s*\.([\w]+)/)?.[1];
    if (file && name && version) {
      const m = { name, file, version, source: 'Draw Things built-in metadata', note: str('note') || '', hugging_face_link: str('huggingFaceLink') || '' };
      for (const [from, to] of Object.entries({ textEncoder: 'text_encoder', autoencoder: 'autoencoder', clipEncoder: 'clip_encoder', t5Encoder: 't5_encoder', imageEncoder: 'image_encoder', diffusionMapping: 'diffusion_mapping' })) if (str(from)) m[to] = str(from);
      for (const [from, to] of [['stageModels', 'stage_models'], ['additionalClipEncoders', 'additional_clip_encoders']]) {
        const a = block.match(new RegExp(`\\b${from}:\\s*\\[([^\\]]+)\\]`));
        if (a) m[to] = [...a[1].matchAll(/"([^"\n]+)"/g)].map(x => x[1]);
      }
      if (!block.includes('remoteApiModelConfig:')) records.push(m);
    }
    pos = end;
    if (records.length > 5000) throw new Error('Unexpected catalog size.');
  }
  if (records.length < 3) throw new Error('Built-in model metadata could not be read.');
  const hashes = Object.fromEntries([...source.slice(0, begin).matchAll(/"([^"\n]+\.ckpt)":\s*"([a-f0-9]{64})"/g)].map(m => [m[1], m[2]]));
  return { models: records, hashes };
}
async function refreshCatalog() {
  const base = 'https://models.drawthings.ai/';
  const [curated, community, metadata, curatedHash, communityHash, sourceResponse] = await Promise.all([
    json(base + 'models.json'), json(base + 'uncurated_models.json'), json(base + 'file_sizes_metadata.json'), json(base + 'models_sha256.json'), json(base + 'uncurated_models_sha256.json'),
    fetch('https://raw.githubusercontent.com/drawthingsai/draw-things-community/main/Libraries/ModelZoo/Sources/ModelZoo.swift', { signal: AbortSignal.timeout(30000) }),
  ]);
  if (!sourceResponse.ok || ![curated, community, metadata].every(Array.isArray)) throw new Error('Invalid upstream catalog.');
  const facts = builtinFacts(await sourceResponse.text());
  const models = new Map();
  for (const m of [...facts.models, ...community.map(m => ({ ...m, source: 'Draw Things community' })), ...curated.map(m => ({ ...m, source: 'Draw Things curated' }))]) {
    if (m.remote_api_model_config || !m.name || !m.file) continue;
    try { filename(m.file); dependencies(m); } catch { continue; }
    models.set(m.file, m);
  }
  return { updated: new Date().toISOString(), models: [...models.values()], sizes: Object.fromEntries(metadata.filter(m => Number.isSafeInteger(m.size) && m.size > 0).map(m => [m.file, m.size])), hashes: { ...facts.hashes, ...communityHash, ...curatedHash } };
}
async function hashFile(file) {
  const hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  return hash.digest('hex');
}
async function downloadFile({ url, destination, sha256, size, signal, progress = () => {}, fetcher = fetch }) {
  if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error('A trusted SHA-256 checksum is required.');
  try { await fs.lstat(destination); throw new Error('Destination exists; no existing file will be overwritten.'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const partial = `${destination}.${randomUUID()}.part`;
  try {
    const r = await fetcher(url, { signal, redirect: 'follow' });
    if (!r.ok || !r.body) throw new Error(`Download failed (${r.status}).`);
    const expected = size || Number(r.headers.get('content-length'));
    if (!Number.isSafeInteger(expected) || expected <= 0 || expected > 256 * 1024 ** 3) throw new Error('Missing or unsafe download size.');
    const hash = createHash('sha256'); let bytes = 0;
    const meter = new Transform({ transform(chunk, _encoding, cb) { bytes += chunk.length; if (bytes > expected) return cb(new Error('Download exceeds its expected size.')); hash.update(chunk); progress(bytes, expected); cb(null, chunk); } });
    await pipeline(Readable.fromWeb(r.body), meter, createWriteStream(partial, { flags: 'wx' }), { signal });
    if (bytes !== expected || hash.digest('hex') !== sha256) throw new Error('Model integrity check failed. The incomplete download was removed.');
    await fs.link(partial, destination);
    return destination;
  } finally { await fs.rm(partial, { force: true }); }
}
async function inventory(catalog, folders, hardware) {
  const files = new Map();
  for (const folder of folders) {
    try { for (const ent of await fs.readdir(folder, { withFileTypes: true })) if (ent.isFile() && /\.(ckpt|safetensors|gguf|bin)$/i.test(ent.name)) { const p = path.join(folder, ent.name); const s = await fs.stat(p); files.set(ent.name, { path: p, bytes: s.size }); } } catch (e) { if (e.code !== 'ENOENT') throw e; }
  }
  const sizes = { ...catalog.sizes, ...Object.fromEntries([...files].map(([file, info]) => [file, info.bytes])) };
  const models = catalog.models.map(m => {
    const deps = dependencies(m); const complete = deps.every(f => files.get(f)?.bytes > 0);
    return { ...m, kind: kind(m), installed: complete, present: files.has(m.file), missing: deps.filter(f => !files.has(f)), fit: fit(m, hardware, sizes) };
  });
  return { models, sizes, files: [...files].map(([file, info]) => ({ file, ...info, recognized: models.some(m => m.file === file) })) };
}
module.exports = { json, builtinFacts, refreshCatalog, downloadFile, hashFile, inventory };
