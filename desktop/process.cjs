const { spawn } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
function executable(name) {
  const dirs = [path.join(os.homedir(), '.local/bin'), path.join(os.homedir(), '.opencode/bin'), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', ...(process.env.PATH || '').split(path.delimiter)];
  const names = process.platform === 'win32' ? [name + '.exe', name + '.cmd', name] : [name];
  for (const dir of dirs) for (const candidate of names) { const p = path.join(dir, candidate); try { fs.accessSync(p, fs.constants.X_OK); return p; } catch {} }
  return null;
}
function run(command, args, { signal, timeout = 120000, maxBuffer = 4 * 1024 ** 2, onStderr, cwd } = {}) {
  if (!command) return Promise.reject(new Error('Required engine is not installed. Open Engine settings for setup.'));
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, shell: false, windowsHide: true, signal, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '', stderr = '', error;
    let killTimer;
    const terminate = () => { child.kill('SIGTERM'); killTimer ||= setTimeout(() => child.kill('SIGKILL'), 5000); };
    const timer = setTimeout(() => { error = new Error('Engine timed out.'); terminate(); }, timeout);
    child.stdout.on('data', d => { stdout += d; if (Buffer.byteLength(stdout) > maxBuffer) { error = new Error('Engine response exceeded the output limit.'); child.kill(); } });
    child.stderr.on('data', d => { stderr = (stderr + d).slice(-12000); onStderr?.(String(d)); });
    child.on('error', e => { error = e; if (e.name === 'AbortError') terminate(); });
    child.on('close', code => { clearTimeout(timer); clearTimeout(killTimer); if (error) reject(error); else if (code !== 0) reject(new Error(stderr.slice(-1800) || `Engine exited with code ${code}.`)); else resolve({ stdout, stderr }); });
  });
}
module.exports = { executable, run };
