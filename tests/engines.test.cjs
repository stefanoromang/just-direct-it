const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const http = require('node:http');
const { once } = require('node:events');
const { generate } = require('../desktop/engines.cjs');
const { executable } = require('../desktop/process.cjs');
test('image engine validates responses and removes outputs if a batch is malformed', { skip: !executable('ffprobe') }, async () => {
  const dir = await fs.mkdtemp(path.join(process.env.OPENCODE_TMP_DIR || require('node:os').tmpdir(), 'jdi-engine-'));
  const image = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a8L8AAAAASUVORK5CYII=';
  let mode = 'valid', received;
  const server = http.createServer(async (req, res) => {
    res.setHeader('content-type', 'application/json');
    if (req.method === 'GET') return res.end(JSON.stringify({ model: 'flux_2_klein_4b_q8p.ckpt' }));
    let body = ''; for await (const chunk of req) body += chunk; received = JSON.parse(body);
    res.end(JSON.stringify({ images: mode === 'valid' ? [image] : [image, 'not an image'] }));
  });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const input = { prompt: 'Test', model: { name: 'FLUX.2 klein', file: 'flux_2_klein_4b_q8p.ckpt', version: 'flux2_4b', installed: true }, endpoint: `http://127.0.0.1:${server.address().port}`, width: 256, height: 256, seed: 42, mediaDir: dir };
  try {
    const output = await generate(input); assert.equal(output.length, 1); assert.equal(output[0].type, 'image'); assert.equal(received.num_frames, 1); assert.equal(received.model, input.model.file);
    await fs.rm(path.join(dir, output[0].file));
    mode = 'bad'; await assert.rejects(generate(input), /not a supported/); assert.deepEqual(await fs.readdir(dir), []);
    await assert.rejects(generate({ ...input, width: 257 }), /multiples of 64/);
    await assert.rejects(generate({ ...input, model: { ...input.model, installed: false } }), /dependencies/);
  } finally { server.closeAllConnections(); await new Promise(resolve => server.close(resolve)); await fs.rm(dir, { recursive: true, force: true }); }
});
