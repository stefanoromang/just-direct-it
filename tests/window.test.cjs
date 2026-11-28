const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { loadEditor } = require('../desktop/window.cjs');
const url = 'file:///Project%20with%20spaces/dist/index.html';

test('editor startup survives a superseded load and removes listeners', async () => {
  const contents = new EventEmitter();
  contents.getURL = () => url;
  contents.loadURL = async target => {
    assert.equal(target, url);
    contents.emit('did-fail-load', {}, -6, 'ERR_FILE_NOT_FOUND', 'file:///unused-frame', false);
    contents.emit('did-fail-load', {}, -3, 'ERR_ABORTED', url, true);
    setImmediate(() => contents.emit('did-finish-load'));
    throw Object.assign(new Error('cancelled by reload'), { code: 'ERR_ABORTED', errno: -3 });
  };
  await loadEditor({ webContents: contents, loadURL: contents.loadURL }, url);
  assert.deepEqual(contents.eventNames(), []);
});

test('editor startup rejects real failures, wrong pages, closed windows and stalled aborts', async () => {
  for (const scenario of ['missing', 'failed main frame', 'wrong page', 'closed', 'stalled']) {
    const contents = new EventEmitter();
    contents.getURL = () => 'https://untrusted.invalid/';
    contents.loadURL = async () => {
      if (scenario === 'missing') throw Object.assign(new Error('ERR_FILE_NOT_FOUND'), { code: 'ERR_FILE_NOT_FOUND' });
      if (scenario === 'failed main frame') contents.emit('did-fail-load', {}, -6, 'ERR_FILE_NOT_FOUND', url, true);
      if (scenario === 'wrong page') contents.emit('did-finish-load');
      if (scenario === 'closed') contents.emit('destroyed');
      if (scenario === 'stalled') throw Object.assign(new Error('ERR_ABORTED'), { errno: -3 });
    };
    await assert.rejects(loadEditor({ webContents: contents, loadURL: contents.loadURL }, url, 25), /ERR_FILE_NOT_FOUND|unexpected page|closed|did not finish/);
    assert.deepEqual(contents.eventNames(), []);
  }
});
