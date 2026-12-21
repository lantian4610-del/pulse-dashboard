const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('desktop', {
  getSettings: () => ipcRenderer.invoke('get-settings'),
  setSettings: (patch) => ipcRenderer.invoke('set-settings', patch),
  fetch: (opts) => ipcRenderer.invoke('fetch', opts),
  readNews: () => ipcRenderer.invoke('read-news'),
  getTodos: () => ipcRenderer.invoke('get-todos'),
  saveTodos: (todos) => ipcRenderer.invoke('save-todos', todos),
  getDataPath: () => ipcRenderer.invoke('get-data-path'),
  minimize: () => ipcRenderer.invoke('minimize'),
  quit: () => ipcRenderer.invoke('quit'),
  toggleFullscreen: () => ipcRenderer.invoke('toggle-fullscreen'),
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  isElectron: true,
})
