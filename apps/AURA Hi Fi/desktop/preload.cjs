const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("desktopLibrary", {
  list: () => ipcRenderer.invoke("library:list"),
  add: () => ipcRenderer.invoke("library:add"),
  remove: (id) => ipcRenderer.invoke("library:remove", id)
});

contextBridge.exposeInMainWorld("desktopWindow", { platform: process.platform });
