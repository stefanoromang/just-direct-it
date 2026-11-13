import { readdir, readFile, writeFile, stat, rename } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { createHash, sign, verify } from 'node:crypto';
import path from 'node:path';
const dir = process.argv[2] || 'release-assets';
const { version } = JSON.parse(await readFile('package.json', 'utf8'));
const key = process.env.JDI_RELEASE_SIGNING_KEY;
if (!key) throw new Error('Release signing key is missing; refusing unsigned publication.');
for (const name of await readdir(dir)) if (/-linux-(x86_64|amd64)\./.test(name)) {
  const target = name.replace(/-linux-(x86_64|amd64)\./, '-linux-x64.');
  try { await stat(path.join(dir, target)); throw new Error('Duplicate Linux asset.'); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  await rename(path.join(dir, name), path.join(dir, target));
}
const assets = [];
for (const name of (await readdir(dir)).sort()) {
  const m = name.match(/^Just-Direct-it-(\d+\.\d+\.\d+)-(mac|win|linux)-(arm64|x64)\.(zip|exe|deb|AppImage)$/);
  if (!m || m[1] !== version) continue;
  const file = path.join(dir, name), hash = createHash('sha256');
  for await (const chunk of createReadStream(file)) hash.update(chunk);
  assets.push({ platform: { mac: 'darwin', win: 'win32', linux: 'linux' }[m[2]], arch: m[3], format: m[4], name, size: (await stat(file)).size, sha256: hash.digest('hex') });
}
for (const [platform, arch, format] of [['darwin', 'arm64', 'zip'], ['darwin', 'x64', 'zip'], ['win32', 'x64', 'exe'], ['linux', 'x64', 'deb'], ['linux', 'x64', 'AppImage']]) if (!assets.some(a => a.platform === platform && a.arch === arch && a.format === format)) throw new Error(`Missing required release: ${platform}/${arch}/${format}`);
const manifest = Buffer.from(JSON.stringify({ schema: 1, repository: 'stefanoromang/just-direct-it', version, assets }));
const envelope = { manifest: manifest.toString('base64'), signature: sign(null, manifest, key).toString('base64') };
if (!verify(null, manifest, await readFile('desktop/update-public-key.pem'), Buffer.from(envelope.signature, 'base64'))) throw new Error('Release secret does not match the pinned app public key.');
await writeFile(path.join(dir, 'update-manifest.json'), JSON.stringify(envelope, null, 2), { flag: 'wx' });
await writeFile(path.join(dir, 'SHA256SUMS.txt'), assets.map(a => `${a.sha256}  ${a.name}`).join('\n') + '\n', { flag: 'wx' });
console.log(`Signed ${assets.length} artifacts for ${version}.`);
