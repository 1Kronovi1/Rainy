const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rainy', {
  info: () => ipcRenderer.invoke('info'),
  play: () => ipcRenderer.send('play'),
  check: () => ipcRenderer.send('check'),
  download: () => ipcRenderer.send('download'),
  onUpdate: fn => ipcRenderer.on('update', (_, s) => fn(s)),
});
