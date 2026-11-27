const fs = require('node:fs/promises');
const { createReadStream, createWriteStream } = require('node:fs');
const { createHash, randomUUID } = require('node:crypto');
const { Transform, Readable } = require('node:stream');
const { pipeline } = require('node:stream/promises');
async function hashFile(file) {
  const hash = createHash('sha256'); for await (const chunk of createReadStream(file)) hash.update(chunk); return hash.digest('hex');
}
async function downloadFile({ url, destination, sha256, size, signal, progress = () => {}, fetcher = fetch }) {
  if (!/^[a-f0-9]{64}$/.test(sha256)) throw new Error('A trusted SHA-256 checksum is required.');
  try { await fs.lstat(destination); throw new Error('Destination exists; no existing file will be overwritten.'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  const partial = `${destination}.${randomUUID()}.part`;
  try {
    const r = await fetcher(url, { signal, redirect: 'follow' }); if (!r.ok || !r.body) throw new Error(`Download failed (${r.status}).`);
    const expected = size || Number(r.headers.get('content-length')); if (!Number.isSafeInteger(expected) || expected <= 0 || expected > 256 * 1024 ** 3) throw new Error('Missing or unsafe download size.');
    const hash = createHash('sha256'); let bytes = 0;
    const meter = new Transform({ transform(chunk, _encoding, cb) { bytes += chunk.length; if (bytes > expected) return cb(new Error('Download exceeds its expected size.')); hash.update(chunk); progress(bytes, expected); cb(null, chunk); } });
    await pipeline(Readable.fromWeb(r.body), meter, createWriteStream(partial, { flags: 'wx' }), { signal });
    if (bytes !== expected || hash.digest('hex') !== sha256) throw new Error('Download integrity check failed. The incomplete download was removed.');
    await fs.link(partial, destination); return destination;
  } finally { await fs.rm(partial, { force: true }); }
}
module.exports = { downloadFile, hashFile };
