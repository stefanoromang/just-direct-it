const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('studio', {
  call: (action, data) => ipcRenderer.invoke('studio', action, data),
});
