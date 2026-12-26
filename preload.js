const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('rainy', {
  info: () => ipcRenderer.invoke('info'),
  play: () => ipcRenderer.send('play'),
  check: () => ipcRenderer.send('check'),
  download: senha => ipcRenderer.invoke('download', senha),
  onUpdate: fn => ipcRenderer.on('update', (_, s) => fn(s)),
  backup: (code, tag) => ipcRenderer.invoke('backup', code, tag),   // grava o save em .txt
  openBackups: () => ipcRenderer.invoke('open-backups'),
  quit: () => ipcRenderer.send('quit'),
});
