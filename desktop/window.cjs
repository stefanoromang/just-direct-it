function loadEditor(window, url, timeout = 30000) {
  const contents = window.webContents;
  return new Promise((resolve, reject) => {
    const finish = error => {
      clearTimeout(timer);
      contents.removeListener('did-finish-load', loaded);
      contents.removeListener('did-fail-load', failed);
      contents.removeListener('destroyed', destroyed);
      if (error) reject(error); else resolve();
    };
    const loaded = () => finish(contents.getURL() === url ? null : new Error('The editor loaded an unexpected page.'));
    const failed = (_event, code, description, _url, mainFrame) => {
      if (mainFrame && code !== -3) finish(new Error(`Could not load the editor (${code}): ${description}`));
    };
    const destroyed = () => finish(new Error('The editor window closed before loading finished.'));
    const timer = setTimeout(() => finish(new Error('The editor did not finish loading. Restart the app.')), timeout);
    contents.on('did-finish-load', loaded);
    contents.on('did-fail-load', failed);
    contents.on('destroyed', destroyed);
    // A reload cancels the old navigation; only a completed trusted page counts as success.
    Promise.resolve().then(() => window.loadURL(url)).catch(error => {
      if (error.code !== 'ERR_ABORTED' && error.errno !== -3) finish(error);
    });
  });
}
module.exports = { loadEditor };
