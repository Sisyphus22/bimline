// The page's only way to the computer: window.bimlineHost (see src/ui/host.js).
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('bimlineHost', {
  openFile: () => ipcRenderer.invoke('open-file'),
  saveFile: (bytes, suggestedName, path) => ipcRenderer.invoke('save-file', bytes, suggestedName, path ?? null),
  autosaveWrite: (text) => ipcRenderer.invoke('autosave-write', text),
  autosaveRead: () => ipcRenderer.invoke('autosave-read'),
  autosaveClear: () => ipcRenderer.invoke('autosave-clear'),
  initialFile: () => ipcRenderer.invoke('initial-file'),
  onBeforeClose: (fn) => ipcRenderer.on('before-close', () => fn()),
  closeNow: () => ipcRenderer.invoke('close-now'),
});
