"use strict";
// Exposes a small, fixed set of host-computer actions to the Brand V OS page.
// Installed .bvs apps run in sandboxed frames and cannot reach this bridge.
const { contextBridge, ipcRenderer } = require("electron");

async function call(channel, ...args) {
  const result = await ipcRenderer.invoke(channel, ...args);
  if (!result || !result.ok) throw new Error(result?.error || "That didn't work.");
  return result.value;
}

contextBridge.exposeInMainWorld("brandvosHost", {
  info: () => call("native:info"),
  list: () => call("native:list"),
  scan: () => call("native:scan"),
  addScanned: (filePath) => call("native:add-scanned", String(filePath)),
  addFromFile: () => call("native:add-file"),
  runInstaller: () => call("native:run-installer"),
  launch: (id) => call("native:launch", String(id)),
  remove: (id) => call("native:remove", String(id)),
  icon: (id) => call("native:icon", String(id)),
  launchBuiltin: (id) => call("native:launch-builtin", String(id))
});
