const { app, safeStorage } = require('electron');
const { generateKeyPairSync } = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { executable } = require('../desktop/process.cjs');
app.setName('Just Direct it');
app.whenReady().then(async () => {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('OS encrypted storage unavailable; signing key was not created.');
  const publicPath = path.join(__dirname, '../desktop/update-public-key.pem');
  const recovery = path.join(app.getPath('userData'), 'release-signing-key.enc');
  await fs.mkdir(path.dirname(recovery), { recursive: true, mode: 0o700 });
  let privateKey, publicKey;
  try {
    privateKey = safeStorage.decryptString(await fs.readFile(recovery));
    publicKey = require('node:crypto').createPublicKey(privateKey).export({ type: 'spki', format: 'pem' });
    if (await fs.readFile(publicPath, 'utf8') !== publicKey) throw new Error('Existing public and recovery keys differ. No key was replaced.');
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
    try { await fs.access(publicPath); throw new Error('Public key exists without recovery; refusing a new trust key.'); } catch (x) { if (x.code !== 'ENOENT') throw x; }
    ({ privateKey, publicKey } = generateKeyPairSync('ed25519', { privateKeyEncoding: { type: 'pkcs8', format: 'pem' }, publicKeyEncoding: { type: 'spki', format: 'pem' } }));
    await fs.writeFile(recovery, safeStorage.encryptString(privateKey), { flag: 'wx', mode: 0o600 });
    await fs.writeFile(publicPath, publicKey, { flag: 'wx' });
  }
  const gh = executable('gh'); if (!gh) throw new Error('GitHub CLI not found.');
  await new Promise((resolve, reject) => {
    const child = spawn(gh, ['secret', 'set', 'JDI_RELEASE_SIGNING_KEY', '--repo', 'stefanoromang/just-direct-it'], { stdio: ['pipe', 'ignore', 'pipe'] });
    let error = ''; child.stderr.on('data', d => { error += d; }); child.on('error', reject);
    child.on('close', code => code === 0 ? resolve() : reject(new Error(error || 'GitHub secret upload failed.')));
    child.stdin.end(privateKey);
  });
  console.log(`Release key provisioned to GitHub Actions; public key saved. OS-encrypted recovery: ${recovery}`);
  app.quit();
}).catch(e => { console.error(e.message); app.exit(1); });
