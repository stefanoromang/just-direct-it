const { test } = require('node:test');
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign, createHash } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const policy = require('../desktop/update-policy.cjs');
const { Updater, installScript, readJson } = require('../desktop/updater.cjs');
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const data = Buffer.from('verified release fixture');
const hash = createHash('sha256').update(data).digest('hex');
const asset = { platform: process.platform, arch: process.arch, format: process.platform === 'darwin' ? 'zip' : process.platform === 'win32' ? 'exe' : 'deb', size: data.length, sha256: hash };
asset.name = `Just-Direct-it-0.3.0-${{ darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform]}-${process.arch}.${asset.format}`;
function envelope(changes = {}) {
  const bytes = Buffer.from(JSON.stringify({ schema: 1, repository: policy.REPOSITORY, version: '0.3.0', assets: [asset], ...changes }));
  return { manifest: bytes.toString('base64'), signature: sign(null, bytes, privateKey).toString('base64') };
}
test('update signature, repository, asset bounds, platform selection and anti-rollback version rules', () => {
  assert.equal(policy.verifyManifest(envelope(), publicKey).version, '0.3.0');
  const tampered = envelope(); tampered.manifest = Buffer.from('{}').toString('base64');
  assert.throws(() => policy.verifyManifest(tampered, publicKey), /signature/);
  assert.throws(() => policy.verifyManifest(envelope({ repository: 'attacker/repo' }), publicKey));
  assert.throws(() => policy.verifyManifest(envelope({ assets: [{ ...asset, name: '../../evil.exe' }] }), publicKey));
  assert.throws(() => policy.verifyManifest(envelope({ assets: [{ ...asset, size: policy.MAX_ASSET_BYTES + 1 }] }), publicKey));
  assert.throws(() => policy.verifyManifest(envelope({ assets: [asset, asset] }), publicKey));
  assert.equal(policy.newer('0.3.0', '0.2.9'), true); assert.equal(policy.newer('0.2.0', '0.2.0'), false); assert.equal(policy.newer('0.1.0', '0.2.0'), false);
  assert.throws(() => policy.newer('bad', '0.2.0'));
  assert.throws(() => policy.assetUrl('0.3.0', '../bad'));
  assert.equal(policy.selectAsset({ assets: [asset] }, process.platform, process.arch).name, asset.name);
});
test('checks are due daily, catch up after two weeks, and recover from future/corrupt timestamps', () => {
  const now = Date.UTC(2026, 10, 13);
  assert.equal(policy.due(null, now), true);
  assert.equal(policy.due(new Date(now - 23 * 3600000).toISOString(), now), false);
  assert.equal(policy.due(new Date(now - 24 * 3600000).toISOString(), now), true);
  assert.equal(policy.due(new Date(now - 14 * 86400000).toISOString(), now), true);
  assert.equal(policy.due(new Date(now + 86400000).toISOString(), now), true);
  assert.equal(policy.insideHome(path.join(os.homedir(), 'Applications/App'), os.homedir()), true);
  assert.equal(policy.insideHome('/opt/app', os.homedir()), false);
});
test('bounded metadata parsing blocks oversized update envelopes', async () => {
  await assert.rejects(readJson(new Response('x'.repeat(100)), 10), /size limit/);
  await assert.rejects(readJson(new Response('', { status: 502 }), 100), /502/);
});
test('update downloads are verified, persist readiness, wait for idle, and do not mark network failures successful', async () => {
  const dir = await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || os.tmpdir(), 'jdi-updater-'));
  const fetch = global.fetch; let idle = false, requested = 0;
  const app = { isPackaged: true, getPath: () => dir, getVersion: () => '0.2.0' };
  const updater = new Updater(app, () => idle, async () => { requested++; });
  updater.key = async () => publicKey; updater.installLocation = async () => '/fake/app';
  try {
    await fs.mkdir(updater.dir, { recursive: true });
    global.fetch = async url => String(url).endsWith('/latest') ? Response.json({ tag_name: 'v0.3.0', draft: false, prerelease: false }) : String(url).endsWith('update-manifest.json') ? Response.json(envelope()) : new Response(data, { headers: { 'content-length': String(data.length) } });
    await updater.check(); assert.equal(updater.state.status, 'ready');
    assert.deepEqual(await fs.readFile(path.join(updater.dir, asset.name)), data);
    assert.ok(JSON.parse(await fs.readFile(path.join(updater.dir, 'pending.json'), 'utf8')).envelope);
    await updater.tick(); assert.equal(requested, 0);
    idle = true; await updater.tick(); assert.equal(requested, 1);
    await fs.writeFile(path.join(updater.dir, asset.name), 'tampered'); await assert.rejects(updater.verifyFile(path.join(updater.dir, asset.name), asset), /integrity/);
    updater.pending = null; updater.state.lastChecked = null;
    global.fetch = async () => new Response('', { status: 502 });
    await assert.rejects(updater.check(), /502/); assert.equal(updater.state.lastChecked, null); assert.equal(updater.state.status, 'error'); assert.ok(updater.retryAfter > Date.now());
  } finally { global.fetch = fetch; updater.stop(); await fs.rm(dir, { recursive: true, force: true }); }
});
test('installer scripts quote paths, recheck hashes and use OS approval for system Debian updates', () => {
  const base = { target: "/Users/me/O'Brien App.app", file: "/Users/me/O'Brien.zip", digest: hash, pendingPath: '/Users/me/pending.json', log: '/Users/me/install.log', pid: 123, token: 'abc-123', version: '0.3.0' };
  const mac = installScript({ ...base, platform: 'darwin', format: 'zip' }); assert.match(mac, /shasum -a 256/); assert.match(mac, /PlistBuddy/); assert.match(mac, /O'\\''Brien/); assert.match(mac, /previous-abc-123/);
  const deb = installScript({ ...base, platform: 'linux', format: 'deb' }); assert.match(deb, /pkexec \/usr\/bin\/dpkg --install/); assert.match(deb, /sha256sum/);
  const win = installScript({ ...base, platform: 'win32', format: 'exe' }); assert.match(win, /Get-FileHash/); assert.match(win, /O''Brien/); assert.match(win, /Wait-Process/);
  assert.throws(() => installScript({ ...base, platform: 'darwin', digest: 'bad' }));
});
test('POSIX installer actually replaces an AppImage fixture and refuses a tampered package', { skip: process.platform === 'win32' }, async () => {
  const dir = await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || os.tmpdir(), "jdi-install-O'Brien-"));
  const { run } = require('../desktop/process.cjs');
  const file = path.join(dir, 'next.AppImage'), target = path.join(dir, 'current.AppImage'), pendingPath = path.join(dir, 'pending.json');
  const next = Buffer.from('#!/bin/sh\nexit 0\n'), digest = createHash('sha256').update(next).digest('hex');
  try {
    await fs.writeFile(file, next); await fs.writeFile(target, 'old'); await fs.writeFile(pendingPath, '{}');
    const helper = path.join(dir, 'apply.sh');
    const script = installScript({ platform: 'linux', format: 'AppImage', target, file, digest, pendingPath, log: path.join(dir, 'install.log'), pid: 2147483647, token: 'abc-123', version: '0.3.0' }).replace('/usr/bin/sha256sum', process.platform === 'darwin' ? '/usr/bin/shasum -a 256' : '/usr/bin/sha256sum');
    await fs.writeFile(helper, script);
    await run('/bin/sh', [helper]); assert.deepEqual(await fs.readFile(target), next); await assert.rejects(fs.access(pendingPath)); await assert.rejects(fs.access(file));
    await fs.writeFile(file, 'tampered'); await fs.writeFile(pendingPath, '{}');
    await assert.rejects(run('/bin/sh', [helper])); assert.deepEqual(await fs.readFile(target), next); assert.equal(await fs.readFile(pendingPath, 'utf8'), '{}');
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
