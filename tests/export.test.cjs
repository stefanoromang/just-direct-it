const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { executable, run } = require('../desktop/process.cjs');
const { importAsset, exportProject } = require('../desktop/media.cjs');
const tempRoot = process.env.OPENCODE_TMP_DIR || require('node:os').tmpdir();
test('real FFmpeg export preserves audio, transitions and captions; cleans render scratch', { skip: !executable('ffmpeg') || !executable('ffprobe'), timeout: 120000 }, async () => {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jdi-render-'));
  try {
    for (const name of ['media', 'scratch', 'out']) await fs.mkdir(path.join(dir, name));
    const source = path.join(dir, 'source.mp4');
    await run(executable('ffmpeg'), ['-hide_banner', '-loglevel', 'error', '-nostdin', '-n', '-f', 'lavfi', '-i', 'testsrc2=size=320x180:rate=30', '-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '2', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-c:a', 'aac', source]);
    const asset = await importAsset(source, path.join(dir, 'media'));
    const project = { name: 'Render check', clips: [{ id: 'one', assetId: asset.id, start: 0, duration: 1 }, { id: 'two', assetId: asset.id, start: 1, duration: 1 }], captions: [{ start: 0, end: 0.5, text: 'Caption integrity check' }], transition: 'fade', look: 'cinematic', ratio: '16:9', musicId: null, musicVolume: 0.25, normalize: true };
    const result = await exportProject({ project, assets: [asset], mediaDir: path.join(dir, 'media'), scratchDir: path.join(dir, 'scratch'), outputDir: path.join(dir, 'out'), resolution: 720 });
    assert.equal(result.width, 1280); assert.equal(result.height, 720); assert.equal(result.hasAudio, true); assert.ok(Math.abs(result.duration - 1.6667) < 0.15); assert.equal(result.codec, 'h264');
    assert.deepEqual(await fs.readdir(path.join(dir, 'scratch')), []);
    assert.match(await fs.readFile(result.path.replace(/\.mp4$/, '.srt'), 'utf8'), /Caption integrity check/);
    const soft = await exportProject({ project: { ...project, transition: 'cut' }, assets: [asset], mediaDir: path.join(dir, 'media'), scratchDir: path.join(dir, 'scratch'), outputDir: path.join(dir, 'out'), resolution: 720, burnCaptions: false });
    const probe = JSON.parse((await run(executable('ffprobe'), ['-v', 'error', '-show_streams', '-of', 'json', soft.path])).stdout);
    assert.ok(probe.streams.some(s => s.codec_type === 'subtitle'));
    assert.notEqual(soft.path, result.path);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
