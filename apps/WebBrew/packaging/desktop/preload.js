"use strict";
// Gives the WebBrew page a small, safe bridge to desktop-only features.
const { contextBridge, ipcRenderer, webUtils } = require("electron");

contextBridge.exposeInMainWorld("webbrewDesktop", {
  platform: process.platform,
  openExternal: (url) => ipcRenderer.invoke("webbrew:open-external", url),
  onFullscreen: (callback) => ipcRenderer.on("webbrew:fullscreen", (_event, on) => callback(Boolean(on))),
  openFileDialog: () => ipcRenderer.invoke("webbrew:open-file-dialog"),
  savePage: (url, title) => ipcRenderer.invoke("webbrew:save-page", { url, title }),
  fileUrlFor: (file) => {
    const filePath = webUtils.getPathForFile(file);
    return filePath ? ipcRenderer.invoke("webbrew:path-to-url", filePath) : Promise.resolve(null);
  },
  onOpenUrl: (callback) => {
    ipcRenderer.on("webbrew:open-url", (_event, url, title, newTab) => callback(url, title, Boolean(newTab)));
    ipcRenderer.send("webbrew:renderer-ready");
  },
  googleSignIn: () => ipcRenderer.invoke("webbrew:google-sign-in"),
  googleStatus: () => ipcRenderer.invoke("webbrew:google-status"),
  googleSignOut: () => ipcRenderer.invoke("webbrew:google-sign-out"),
  onSaveCurrent: (callback) => ipcRenderer.on("webbrew:save-current", () => callback()),
});
