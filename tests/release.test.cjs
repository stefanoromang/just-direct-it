const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const { generateKeyPairSync, verify } = require('node:crypto');
const { spawn } = require('node:child_process');
test('release assembly normalizes Debian amd64 and AppImage x86_64 and signs every platform', async () => {
  const dir = await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || os.tmpdir(), 'jdi-release-'));
  const { publicKey, privateKey } = generateKeyPairSync('ed25519', { publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  try {
    await fs.mkdir(path.join(dir, 'desktop')); await fs.mkdir(path.join(dir, 'release-assets'));
    await fs.writeFile(path.join(dir, 'package.json'), '{"version":"0.2.1"}'); await fs.writeFile(path.join(dir, 'desktop/update-public-key.pem'), publicKey);
    for (const suffix of ['mac-arm64.zip', 'mac-x64.zip', 'win-x64.exe', 'linux-amd64.deb', 'linux-x86_64.AppImage']) await fs.writeFile(path.join(dir, 'release-assets', `Just-Direct-it-0.2.1-${suffix}`), 'fixture');
    await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, [path.resolve(__dirname, '../scripts/sign-release.mjs')], { cwd: dir, env: { ...process.env, JDI_RELEASE_SIGNING_KEY: privateKey }, stdio: ['ignore', 'ignore', 'pipe'] });
      let stderr = ''; child.stderr.on('data', d => { stderr += d; }); child.on('error', reject); child.on('close', code => code === 0 ? resolve() : reject(new Error(stderr)));
    });
    const signed = JSON.parse(await fs.readFile(path.join(dir, 'release-assets/update-manifest.json'), 'utf8'));
    assert.equal(verify(null, Buffer.from(signed.manifest, 'base64'), publicKey, Buffer.from(signed.signature, 'base64')), true);
    const manifest = JSON.parse(Buffer.from(signed.manifest, 'base64'));
    assert.equal(manifest.assets.length, 5); assert.ok(manifest.assets.some(a => a.name === 'Just-Direct-it-0.2.1-linux-x64.deb'));
    assert.ok(manifest.assets.some(a => a.name === 'Just-Direct-it-0.2.1-linux-x64.AppImage'));
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
