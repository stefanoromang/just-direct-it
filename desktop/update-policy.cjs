const { verify } = require('node:crypto');
const path = require('node:path');
const REPOSITORY = 'stefanoromang/just-direct-it';
const CHECK_INTERVAL = 24 * 60 * 60 * 1000;
const MAX_ASSET_BYTES = 2 * 1024 ** 3;
function parts(version) {
  if (typeof version !== 'string' || !/^\d+\.\d+\.\d+$/.test(version)) throw new Error('Invalid release version.');
  const n = version.split('.').map(Number);
  if (n.some(x => !Number.isSafeInteger(x))) throw new Error('Invalid release version.');
  return n;
}
function newer(candidate, current) {
  const a = parts(candidate), b = parts(current);
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] > b[i];
  return false;
}
function due(lastSuccess, now = Date.now()) {
  const last = Date.parse(lastSuccess);
  return !Number.isFinite(last) || last > now || now - last >= CHECK_INTERVAL;
}
function verifyManifest(envelope, publicKey) {
  if (!envelope || typeof envelope.manifest !== 'string' || envelope.manifest.length > 100000 || typeof envelope.signature !== 'string' || envelope.signature.length > 200) throw new Error('Invalid update envelope.');
  const bytes = Buffer.from(envelope.manifest, 'base64');
  if (!verify(null, bytes, publicKey, Buffer.from(envelope.signature, 'base64'))) throw new Error('Release signature is invalid. Update blocked.');
  const manifest = JSON.parse(bytes);
  parts(manifest.version);
  if (manifest.schema !== 1 || manifest.repository !== REPOSITORY || !Array.isArray(manifest.assets) || manifest.assets.length < 1 || manifest.assets.length > 20) throw new Error('Invalid Just Direct it release manifest.');
  const seen = new Set();
  for (const a of manifest.assets) {
    const os = { darwin: 'mac', win32: 'win', linux: 'linux' }[a.platform];
    const extensions = { darwin: ['zip'], win32: ['exe'], linux: ['deb', 'AppImage'] }[a.platform] || [];
    if (!os || !['arm64', 'x64'].includes(a.arch) || !extensions.includes(a.format) || a.name !== `Just-Direct-it-${manifest.version}-${os}-${a.arch}.${a.format}` || !/^[a-f0-9]{64}$/.test(a.sha256) || !Number.isSafeInteger(a.size) || a.size <= 0 || a.size > MAX_ASSET_BYTES || seen.has(a.name)) throw new Error('Invalid release asset.');
    seen.add(a.name);
  }
  return manifest;
}
function assetUrl(version, name) { parts(version); if (!/^[\w.-]+$/.test(name)) throw new Error('Invalid release filename.'); return `https://github.com/${REPOSITORY}/releases/download/v${version}/${name}`; }
function insideHome(target, home) { const p = path.relative(home, target); return p !== '' && p !== '..' && !p.startsWith('..' + path.sep) && !path.isAbsolute(p); }
function selectAsset(manifest, platform, arch, appImage = false) {
  const format = platform === 'darwin' ? 'zip' : platform === 'win32' ? 'exe' : appImage ? 'AppImage' : 'deb';
  const a = manifest.assets.find(a => a.platform === platform && a.arch === arch && a.format === format);
  if (!a) throw new Error('No compatible update is published for this installation.');
  return a;
}
module.exports = { REPOSITORY, CHECK_INTERVAL, MAX_ASSET_BYTES, newer, due, verifyManifest, assetUrl, insideHome, selectAsset };
