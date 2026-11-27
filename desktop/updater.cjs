const fs = require('node:fs/promises');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { randomUUID } = require('node:crypto');
const { downloadFile, hashFile } = require('./download.cjs');
const { REPOSITORY, CHECK_INTERVAL, newer, due, verifyManifest, selectAsset, assetUrl, insideHome } = require('./update-policy.cjs');
const { executable } = require('./process.cjs');
const quote = s => `'${s.replaceAll("'", "'\\''")}'`;
const psquote = s => `'${s.replaceAll("'", "''")}'`;
async function readJson(response, limit) {
  if (!response.ok || !response.body) throw new Error(`Update request failed (${response.status}).`);
  let size = 0; const chunks = [];
  for await (const chunk of response.body) { size += chunk.length; if (size > limit) throw new Error('Update metadata exceeded its size limit.'); chunks.push(chunk); }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
function installScript({ platform, format, target, file, digest, pendingPath, log, pid, token, version }) {
  if (!Number.isInteger(pid) || pid < 1 || !/^[a-f0-9]{64}$/.test(digest) || !/^[a-f0-9-]+$/.test(token)) throw new Error('Invalid update helper arguments.');
  if (platform === 'win32') return `$ErrorActionPreference='Stop'
Wait-Process -Id ${pid} -Timeout 180 -ErrorAction SilentlyContinue
if (Get-Process -Id ${pid} -ErrorAction SilentlyContinue) { exit 1 }
if ((Get-FileHash -LiteralPath ${psquote(file)} -Algorithm SHA256).Hash.ToLowerInvariant() -ne '${digest}') { throw 'Update integrity check failed' }
$p=Start-Process -FilePath ${psquote(file)} -ArgumentList '/S' -Wait -PassThru
if ($p.ExitCode -ne 0) { exit $p.ExitCode }
Remove-Item -LiteralPath ${psquote(pendingPath)} -ErrorAction SilentlyContinue
Remove-Item -LiteralPath ${psquote(file)} -ErrorAction SilentlyContinue
`;
  const staging = `${target}.update-${token}`, backup = `${target}.previous-${token}`;
  const check = platform === 'darwin' ? `actual=$(/usr/bin/shasum -a 256 ${quote(file)} | /usr/bin/awk '{print $1}')` : `actual=$(/usr/bin/sha256sum ${quote(file)} | /usr/bin/cut -d ' ' -f 1)`;
  let install;
  if (platform === 'darwin') install = `mkdir -m 700 ${quote(staging)}
/usr/bin/ditto -x -k ${quote(file)} ${quote(staging)}
candidate=${quote(path.join(staging, 'Just Direct it.app'))}
[ -d "$candidate" ] && [ ! -L "$candidate" ]
[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleIdentifier' "$candidate/Contents/Info.plist")" = 'ai.collectiviq.justdirectit' ]
[ "$(/usr/libexec/PlistBuddy -c 'Print :CFBundleShortVersionString' "$candidate/Contents/Info.plist")" = ${quote(version)} ]
mv ${quote(target)} ${quote(backup)}
if mv "$candidate" ${quote(target)}; then
  /bin/rm -rf ${quote(backup)}
  rmdir ${quote(staging)}
else
  mv ${quote(backup)} ${quote(target)}
  exit 1
fi
/usr/bin/open ${quote(target)}`;
  else if (format === 'AppImage') install = `cp ${quote(file)} ${quote(staging)}
chmod 755 ${quote(staging)}
mv ${quote(staging)} ${quote(target)}
${quote(target)} >/dev/null 2>&1 &`;
  else if (format === 'deb') install = `/usr/bin/pkexec /usr/bin/dpkg --install ${quote(file)}
${quote(target)} >/dev/null 2>&1 &`;
  else throw new Error('Unsupported update installation.');
  return `#!/bin/sh
set -eu
exec >>${quote(log)} 2>&1
i=0
while kill -0 ${pid} 2>/dev/null; do
  i=$((i+1)); [ "$i" -lt 180 ] || exit 1; sleep 1
done
${check}
[ "$actual" = '${digest}' ] || exit 1
${install}
rm -f ${quote(pendingPath)} ${quote(file)}
`;
}
class Updater {
  constructor(app, canInstall, requestInstall) {
    this.app = app; this.canInstall = canInstall; this.requestInstall = requestInstall;
    this.dir = path.join(app.getPath('userData'), 'updates');
    this.state = { status: 'idle', message: 'Checks daily while open and catches up on launch. Verified updates install automatically after 60 seconds idle; work is saved first.', lastChecked: null, nextCheck: null, version: app.getVersion() };
    this.busy = false; this.pending = null; this.installing = false; this.retryAfter = 0;
  }
  emit(status, message) { Object.assign(this.state, { status, message }); }
  async key() { return fs.readFile(path.join(__dirname, 'update-public-key.pem')); }
  async persist(name, data) {
    const file = path.join(this.dir, name), temp = file + '.' + randomUUID() + '.tmp';
    try { await fs.writeFile(temp, JSON.stringify(data), { flag: 'wx', mode: 0o600 }); await fs.rename(temp, file); } finally { await fs.rm(temp, { force: true }); }
  }
  async start() {
    await fs.mkdir(this.dir, { recursive: true, mode: 0o700 });
    if (!this.app.isPackaged || process.env.JDI_DISABLE_UPDATES === '1') { this.emit('development', 'App updates are disabled in source/test runs.'); return; }
    try { const s = JSON.parse(await fs.readFile(path.join(this.dir, 'schedule.json'), 'utf8')); this.state.lastChecked = s.lastChecked; this.state.nextCheck = new Date(Date.parse(s.lastChecked) + CHECK_INTERVAL).toISOString(); } catch (e) { if (e.code !== 'ENOENT') this.emit('error', 'Update schedule unreadable; checking again.'); }
    try {
      const saved = JSON.parse(await fs.readFile(path.join(this.dir, 'pending.json'), 'utf8'));
      const manifest = verifyManifest(saved.envelope, await this.key());
      const asset = selectAsset(manifest, process.platform, process.arch, Boolean(process.env.APPIMAGE));
      if (newer(manifest.version, this.app.getVersion())) { const file = path.join(this.dir, asset.name); await this.verifyFile(file, asset); this.pending = { envelope: saved.envelope, file, asset, version: manifest.version }; this.emit('ready', `Version ${manifest.version} is verified; waiting for safe idle installation.`); }
      else { await fs.rm(path.join(this.dir, 'pending.json'), { force: true }); await fs.rm(path.join(this.dir, asset.name), { force: true }); }
    } catch (e) { if (e.code !== 'ENOENT') this.emit('error', `Saved update rejected: ${e.message}`); }
    this.timer = setInterval(() => this.tick().catch(e => this.emit('error', e.message)), 60000); this.timer.unref();
    this.first = setTimeout(() => this.tick().catch(e => this.emit('error', e.message)), 10000); this.first.unref();
  }
  async tick() {
    if (this.installing || !this.app.isPackaged || Date.now() < this.retryAfter) return;
    if (!this.pending && due(this.state.lastChecked)) await this.check();
    if (this.pending && this.canInstall()) await this.requestInstall();
  }
  async check() {
    if (!this.app.isPackaged) throw new Error('Run the installed app for application updates.');
    if (this.busy || this.pending) return { ...this.state };
    this.busy = true; this.emit('checking', 'Checking the official Just Direct it GitHub release…');
    try {
      const response = await fetch(`https://api.github.com/repos/${REPOSITORY}/releases/latest`, { headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'Just-Direct-it' }, signal: AbortSignal.timeout(30000) });
      if (response.status === 404) this.emit('current', 'No published release is available yet.');
      else {
        const release = await readJson(response, 1024 ** 2);
        if (!/^v\d+\.\d+\.\d+$/.test(release.tag_name) || release.draft || release.prerelease) throw new Error('Invalid stable release metadata.');
        const version = release.tag_name.slice(1);
        if (!newer(version, this.app.getVersion())) this.emit('current', 'You have the latest published version.');
        else {
          const signed = await fetch(assetUrl(version, 'update-manifest.json'), { signal: AbortSignal.timeout(30000) });
          const envelope = await readJson(signed, 150000), manifest = verifyManifest(envelope, await this.key());
          if (manifest.version !== version) throw new Error('Signed manifest and release version differ.');
          const asset = selectAsset(manifest, process.platform, process.arch, Boolean(process.env.APPIMAGE));
          await this.installLocation(asset);
          this.emit('downloading', `Downloading verified application update ${version}…`);
          const file = path.join(this.dir, asset.name);
          try { await this.verifyFile(file, asset); }
          catch (e) { if (e.code !== 'ENOENT') await fs.rm(file, { force: true }); await downloadFile({ url: assetUrl(version, asset.name), destination: file, sha256: asset.sha256, size: asset.size, signal: AbortSignal.timeout(30 * 60 * 1000) }); }
          await this.persist('pending.json', { envelope }); this.pending = { envelope, asset, file, version };
          this.emit('ready', `Version ${version} is verified. It will install automatically once active work finishes and the app is idle.`);
        }
      }
      this.state.lastChecked = new Date().toISOString(); this.state.nextCheck = new Date(Date.now() + CHECK_INTERVAL).toISOString();
      await this.persist('schedule.json', { lastChecked: this.state.lastChecked });
    } catch (e) { this.retryAfter = Date.now() + 60 * 60 * 1000; this.emit('error', e.message); throw e; }
    finally { this.busy = false; }
    return { ...this.state };
  }
  async verifyFile(file, asset) {
    const s = await fs.lstat(file);
    if (!s.isFile() || s.isSymbolicLink() || s.size !== asset.size || await hashFile(file) !== asset.sha256) throw new Error('Update file integrity check failed.');
  }
  async installLocation(asset) {
    if (process.getuid?.() === 0) throw new Error('Do not run the editor or updater as root.');
    const home = await fs.realpath(this.app.getPath('home'));
    const exe = await fs.realpath(process.platform === 'linux' && process.env.APPIMAGE ? process.env.APPIMAGE : this.app.getPath('exe'));
    const marker = exe.lastIndexOf('.app/Contents/');
    const target = process.platform === 'darwin' ? marker >= 0 ? exe.slice(0, marker + 4) : null : exe;
    if (!target) throw new Error('Cannot locate the macOS application bundle.');
    if (process.platform === 'linux' && asset.format === 'deb') {
      if (!executable('pkexec') || !executable('dpkg')) throw new Error('Debian automatic installation needs PolicyKit and dpkg. Use the AppImage for per-user updates.');
      return target;
    }
    if (!insideHome(target, home)) throw new Error('Automatic updates need a user-writable installation inside your home folder. Move the Mac app to ~/Applications; use a per-user Windows install or AppImage.');
    await fs.access(target, require('node:fs').constants.W_OK); await fs.access(path.dirname(target), require('node:fs').constants.W_OK);
    return target;
  }
  async prepareInstall() {
    if (!this.pending || this.installing) return false;
    const manifest = verifyManifest(this.pending.envelope, await this.key());
    const asset = selectAsset(manifest, process.platform, process.arch, Boolean(process.env.APPIMAGE));
    if (!newer(manifest.version, this.app.getVersion())) throw new Error('Update must be newer than this application.');
    const target = await this.installLocation(asset), file = path.join(this.dir, asset.name);
    await this.verifyFile(file, asset);
    const script = installScript({ platform: process.platform, format: asset.format, target, file, digest: asset.sha256, pendingPath: path.join(this.dir, 'pending.json'), log: path.join(this.dir, 'install.log'), pid: process.pid, token: randomUUID(), version: manifest.version });
    const helper = path.join(this.dir, `install-update-${randomUUID()}.${process.platform === 'win32' ? 'ps1' : 'sh'}`);
    await fs.writeFile(helper, script, { mode: 0o700, flag: 'wx' });
    const child = process.platform === 'win32' ? spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', helper], { detached: true, stdio: 'ignore', windowsHide: true }) : spawn('/bin/sh', [helper], { detached: true, stdio: 'ignore' });
    await new Promise((resolve, reject) => { child.once('spawn', resolve); child.once('error', reject); }); child.unref();
    this.installing = true; return true;
  }
  stop() { clearInterval(this.timer); clearTimeout(this.first); }
}
module.exports = { Updater, installScript, readJson };
