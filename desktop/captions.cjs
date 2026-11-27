const fs = require('node:fs/promises');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { executable, run } = require('./process.cjs');
const { parseSrt } = require('./core.cjs');
const { hashFile } = require('./download.cjs');
const BUNDLED_SPEECH = { file: 'ggml-base-q5_1.bin', size: 59707625, sha256: '422f1ae452ade6f30a004d7e5c6a43195e4433bc370bf23fac9cc591f01a8898' };
function captionDirectory() {
  const bundled = path.join(process.resourcesPath || '', 'caption-engine');
  const development = path.join(__dirname, '..', 'engine', `${{ darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform]}-${process.arch}`);
  return existsSync(path.join(bundled, BUNDLED_SPEECH.file)) ? bundled : development;
}
function captionExecutable() {
  const name = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
  const candidate = path.join(captionDirectory(), name); return existsSync(candidate) ? candidate : executable('whisper-cli');
}
function ready() { return Boolean(captionExecutable() && existsSync(path.join(captionDirectory(), BUNDLED_SPEECH.file))); }
let verified;
async function transcribe({ file, scratchDir, signal, language = 'auto' }) {
  const cli = captionExecutable(), speechFile = path.join(captionDirectory(), BUNDLED_SPEECH.file);
  if (!cli || !ready()) throw new Error('This build is missing its built-in caption components. Install a complete Just Direct it release.');
  if (!verified) { verified = hashFile(speechFile).then(hash => { if (hash !== BUNDLED_SPEECH.sha256) throw new Error('Built-in caption component failed its integrity check. Reinstall the complete app.'); }).catch(e => { verified = null; throw e; }); } await verified;
  if (!/^(auto|en|es|fr|de|it|pt|nl|ja|ko|zh|ar|hi|ru)$/.test(language)) throw new Error('Unsupported caption language.');
  const temp = await fs.mkdtemp(path.join(scratchDir, 'captions-'));
  try {
    const wav = path.join(temp, 'speech.wav');
    await run(executable('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', '-i', file, '-vn', '-ar', '16000', '-ac', '1', '-c:a', 'pcm_s16le', wav], { signal, timeout: 3600000 });
    await run(cli, ['-m', speechFile, '-f', wav, '-l', language, '-osrt', '-ml', '42', '-sow', '-of', path.join(temp, 'transcript')], { signal, timeout: 3600000 });
    return parseSrt(await fs.readFile(path.join(temp, 'transcript.srt'), 'utf8'));
  } finally { await fs.rm(temp, { recursive: true, force: true }); }
}
module.exports = { captionExecutable, captionDirectory, ready, transcribe, BUNDLED_SPEECH };
