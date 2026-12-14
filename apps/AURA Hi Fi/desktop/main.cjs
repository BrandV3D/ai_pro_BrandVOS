const { app, BrowserWindow, session, dialog, ipcMain, protocol, screen } = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { Readable } = require("node:stream");
const { Library, EXTENSIONS } = require("./library.cjs");
const { playerWindowSize } = require("./window-size.cjs");

protocol.registerSchemesAsPrivileged([{
  scheme: "aura-audio",
  privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true }
}]);

let library;
let queue = Promise.resolve();
function serialize(operation) {
  const result = queue.then(operation);
  queue = result.catch((error) => console.error("Library operation failed:", error));
  return result;
}

function createWindow() {
  const { width, height, zoom } = playerWindowSize(screen.getPrimaryDisplay().workAreaSize);
  const window = new BrowserWindow({
    width,
    height,
    useContentSize: true,
    titleBarStyle: "hidden",
    ...(process.platform === "win32" ? {
      titleBarOverlay: { color: "#252a32", symbolColor: "#cbd8e8", height: 32 }
    } : {}),
    ...(process.platform === "darwin" ? { trafficLightPosition: { x: 14, y: 12 } } : {}),
    transparent: true,
    resizable: false,
    maximizable: false,
    show: false,
    title: "AURA HIFI",
    icon: path.join(__dirname, "..", "assets", "aura-logo.png"),
    backgroundColor: "#00000000",
    autoHideMenuBar: true,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      preload: path.join(__dirname, "preload.cjs")
    }
  });

  window.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
  window.webContents.on("will-navigate", (event) => event.preventDefault());
  window.webContents.on("did-finish-load", () => {
    window.webContents.setZoomFactor(zoom);
    window.show();
  });
  window.loadFile(path.join(__dirname, "..", "index.html"));
}

app.whenReady().then(async () => {
  library = new Library(path.join(app.getPath("userData"), "library.json"));
  let loadError = null;
  try {
    await library.load();
  } catch (error) {
    console.error("Could not load library:", error);
    loadError = error.message;
  }
  protocol.handle("aura-audio", async (request) => {
    const errorResponse = (message, status) => new Response(message, {
      status, headers: { "Access-Control-Allow-Origin": "*" }
    });
    const url = new URL(request.url);
    const entry = url.hostname === "track" && library.entries.find((item) => `/${item.id}` === url.pathname);
    if (!entry || !["GET", "HEAD"].includes(request.method)) return errorResponse("Not found", 404);
    try {
      const stat = await fs.promises.stat(entry.path);
      if (!stat.isFile()) return errorResponse("Track not found", 404);
      const range = request.headers.get("range");
      let start = 0, end = stat.size - 1;
      if (range) {
        const match = /^bytes=(\d+)-(\d+)$/.exec(range);
        if (!match) return errorResponse("Invalid range", 416);
        start = Number(match[1]);
        end = Math.min(Number(match[2]), end);
        if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start > end) {
          return errorResponse("Invalid range", 416);
        }
      }
      const headers = {
        "Content-Type": "application/octet-stream",
        "Content-Length": String(stat.size ? end - start + 1 : 0),
        "Accept-Ranges": "bytes",
        "Access-Control-Allow-Origin": "*"
      };
      if (range) headers["Content-Range"] = `bytes ${start}-${end}/${stat.size}`;
      const body = request.method === "HEAD" || !stat.size ? null : Readable.toWeb(fs.createReadStream(entry.path, { start, end }));
      return new Response(body, { status: range ? 206 : 200, headers });
    } catch (error) {
      console.error("Could not open library track:", error);
      return errorResponse("Could not read track", 404);
    }
  });
  ipcMain.handle("library:list", () => serialize(async () => {
    if (loadError) throw new Error(`Could not load the saved library: ${loadError}`);
    return library.list();
  }));
  ipcMain.handle("library:add", (event) => serialize(async () => {
    if (loadError) throw new Error(`Library is unavailable: ${loadError}`);
    const owner = BrowserWindow.fromWebContents(event.sender);
    if (!owner) throw new Error("The player window is unavailable.");
    const selected = await dialog.showOpenDialog(owner, {
      title: "Add tracks to library",
      properties: ["openFile", "multiSelections"],
      filters: [{ name: "Supported audio files", extensions: [...EXTENSIONS].map((extension) => extension.slice(1)) }]
    });
    if (selected.canceled) return null;
    const result = await library.add(selected.filePaths);
    return { ...result, tracks: await library.list() };
  }));
  ipcMain.handle("library:remove", (_event, id) => serialize(async () => {
    if (loadError) throw new Error(`Library is unavailable: ${loadError}`);
    if (typeof id !== "string") throw new Error("Invalid track ID.");
    await library.remove(id);
    return library.list();
  }));
  session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) => callback(false));
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
