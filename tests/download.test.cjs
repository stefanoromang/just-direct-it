const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { downloadFile } = require('../desktop/download.cjs');
const tempRoot = process.env.OPENCODE_TMP_DIR || require('node:os').tmpdir();
test('download checks SHA-256, refuses clobber, cleans failed/cancelled partials', async () => {
  const dir = await fs.mkdtemp(path.join(tempRoot, 'jdi-download-'));
  const contents = Buffer.from('verified model fixture');
  const sha256 = createHash('sha256').update(contents).digest('hex');
  const fetcher = async () => new Response(contents, { headers: { 'content-length': String(contents.length) } });
  const destination = path.join(dir, 'model.safetensors');
  try {
    await downloadFile({ url: 'fixture', destination, sha256, size: contents.length, fetcher });
    assert.deepEqual(await fs.readFile(destination), contents);
    await assert.rejects(downloadFile({ url: 'fixture', destination, sha256, size: contents.length, fetcher }), /exists/);
    await assert.rejects(downloadFile({ url: 'fixture', destination: path.join(dir, 'bad.bin'), sha256: '0'.repeat(64), size: contents.length, fetcher }), /integrity/);
    await assert.rejects(downloadFile({ url: 'fixture', destination: path.join(dir, 'too-big.bin'), sha256, size: 1, fetcher }), /exceeds/);
    const controller = new AbortController(); controller.abort();
    await assert.rejects(downloadFile({ url: 'fixture', destination: path.join(dir, 'cancel.bin'), sha256, size: contents.length, fetcher, signal: controller.signal }));
    assert.deepEqual(await fs.readdir(dir), ['model.safetensors']);
  } finally { await fs.rm(dir, { recursive: true, force: true }); }
});
