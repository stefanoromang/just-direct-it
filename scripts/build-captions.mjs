import { mkdtemp, mkdir, writeFile, readFile, rm, cp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { downloadFile, hashFile } = require('../desktop/download.cjs');
const { BUNDLED_SPEECH } = require('../desktop/captions.cjs');
const version = 'v1.8.4';
const response = await fetch(`https://codeload.github.com/ggml-org/whisper.cpp/tar.gz/refs/tags/${version}`);
if (!response.ok) throw new Error('Could not download pinned whisper.cpp source.');
const source = Buffer.from(await response.arrayBuffer());
const sourceDigest = createHash('sha256').update(source).digest('hex');
if (sourceDigest !== 'b26f30e52c095ccb75da40b168437736605eb280de57381887bf9e2b65f31e66') throw new Error('Pinned caption-engine source checksum changed. Build stopped.');
const temp = await mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || tmpdir(), 'jdi-whisper-build-'));
const output = path.resolve(`engine/${{ darwin: 'mac', win32: 'win', linux: 'linux' }[process.platform]}-${process.arch}`);
try {
  await mkdir(output, { recursive: true });
  const archive = path.join(temp, 'source.tar.gz'); await writeFile(archive, source);
  execFileSync('tar', ['-xzf', archive, '-C', temp], { stdio: 'inherit' });
  const sourceDir = path.join(temp, 'whisper.cpp-' + version.slice(1)), build = path.join(temp, 'build');
  const cmake = process.env.JDI_CMAKE || 'cmake';
  execFileSync(cmake, ['-S', sourceDir, '-B', build, '-DCMAKE_BUILD_TYPE=Release', '-DBUILD_SHARED_LIBS=OFF', '-DGGML_NATIVE=OFF', '-DGGML_METAL=OFF', '-DGGML_OPENMP=OFF', '-DWHISPER_BUILD_TESTS=OFF', '-DWHISPER_BUILD_SERVER=OFF'], { stdio: 'inherit' });
  execFileSync(cmake, ['--build', build, '--config', 'Release', '--target', 'whisper-cli', '-j', '4'], { stdio: 'inherit' });
  const name = process.platform === 'win32' ? 'whisper-cli.exe' : 'whisper-cli';
  const candidates = [path.join(build, 'bin', name), path.join(build, 'bin/Release', name)];
  let binary;
  for (const p of candidates) try { binary = await readFile(p); break; } catch {}
  if (!binary) throw new Error('Built caption engine missing.');
  await writeFile(path.join(output, name), binary, { mode: 0o755 });
  await cp(path.join(sourceDir, 'LICENSE'), path.join(output, 'whisper-LICENSE.txt'));
  await cp(path.resolve('assets/licenses/speech-LICENSE.txt'),path.join(output,'speech-LICENSE.txt'));
  await writeFile(path.join(output, 'whisper-manifest.json'), JSON.stringify({ source: 'https://github.com/ggml-org/whisper.cpp', version, sourceSHA256: createHash('sha256').update(source).digest('hex'), binarySHA256: createHash('sha256').update(binary).digest('hex'), backend: 'portable CPU; native tuning/Metal/OpenMP disabled' }, null, 2));
  const speech = path.join(output, BUNDLED_SPEECH.file);
  try { if (await hashFile(speech) !== BUNDLED_SPEECH.sha256) throw new Error('Existing bundled speech file is corrupt; refusing to overwrite it.'); }
  catch (e) { if (e.code !== 'ENOENT') throw e; await downloadFile({ url: `https://huggingface.co/ggerganov/whisper.cpp/resolve/main/${BUNDLED_SPEECH.file}`, destination: speech, size: BUNDLED_SPEECH.size, sha256: BUNDLED_SPEECH.sha256 }); }
  console.log(`Caption engine built: ${output}/${name}`);
} finally { await rm(temp, { recursive: true, force: true }); }
