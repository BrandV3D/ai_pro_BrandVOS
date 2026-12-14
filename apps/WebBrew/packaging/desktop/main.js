"use strict";
const { app, BrowserWindow, Menu, clipboard, dialog, ipcMain, net, protocol, session, shell } = require("electron");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const path = require("node:path");
const { pathToFileURL, fileURLToPath } = require("node:url");

const HTML_FILTERS = [{ name: "HTML documents", extensions: ["html", "htm"] }];
const APP_INDEX = path.join(__dirname, "www", "index.html");
const APP_INDEX_URL = pathToFileURL(APP_INDEX).href;

// Local HTML files are shown through webbrew-local://files/<path>, so the preview frame can stay
// sandboxed. Only folders that held a file you opened are served.
const LOCAL_SCHEME = "webbrew-local";
const LOCAL_PREFIX = `${LOCAL_SCHEME}://files`;
protocol.registerSchemesAsPrivileged([
  { scheme: LOCAL_SCHEME, privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true } },
]);
let allowedRoots = [];

function rootsFile() {
  return path.join(app.getPath("userData"), "local-folders.json");
}

function loadAllowedRoots() {
  try {
    const saved = JSON.parse(fsSync.readFileSync(rootsFile(), "utf8"));
    if (Array.isArray(saved)) allowedRoots = saved.filter((root) => typeof root === "string");
  } catch {
    allowedRoots = [];
  }
}

function allowFolderOf(filePath) {
  const root = path.dirname(path.resolve(filePath));
  allowedRoots = [root, ...allowedRoots.filter((existing) => existing !== root)].slice(0, 100);
  try {
    fsSync.writeFileSync(rootsFile(), JSON.stringify(allowedRoots));
  } catch (error) {
    console.warn("WebBrew could not remember the opened folder.", error);
  }
}

function isAllowedPath(filePath) {
  const resolved = path.resolve(filePath);
  return allowedRoots.some((root) => resolved === root || resolved.startsWith(root.endsWith(path.sep) ? root : root + path.sep));
}

function localUrlForPath(filePath) {
  const resolved = path.resolve(filePath);
  allowFolderOf(resolved);
  const urlPath = pathToFileURL(resolved).pathname; // already percent-encoded, starts with "/"
  return `${LOCAL_PREFIX}${urlPath}`;
}

function pathForLocalUrl(url) {
  const parsed = new URL(url);
  if (parsed.protocol !== `${LOCAL_SCHEME}:` || parsed.hostname !== "files") return null;
  return fileURLToPath(`file://${parsed.pathname}`);
}

function isLocalUrl(url) {
  return typeof url === "string" && url.startsWith(`${LOCAL_PREFIX}/`);
}

function registerLocalProtocol() {
  protocol.handle(LOCAL_SCHEME, async (request) => {
    // Web pages shown in WebBrew may not probe your local files.
    if (request.referrer && /^https?:/i.test(request.referrer)) return new Response("Not allowed", { status: 403 });
    let filePath;
    try {
      filePath = pathForLocalUrl(request.url);
    } catch {
      filePath = null;
    }
    if (!filePath || !isAllowedPath(filePath)) return new Response("Not found", { status: 404 });
    try {
      return await net.fetch(pathToFileURL(filePath).href);
    } catch {
      return new Response("Not found", { status: 404 });
    }
  });
}

// Identify as regular Chrome (without the Electron and app tokens) so sites such as Google
// treat WebBrew like a normal browser.
app.userAgentFallback = app.userAgentFallback.replace(/\s(Electron|webbrew|WebBrew)\/\S+/g, "");

const GOOGLE_SIGN_IN_URL = "https://accounts.google.com/ServiceLogin?continue=https%3A%2F%2Fmyaccount.google.com%2F";
let googleWindow = null;

function isGoogleAccountCookie(cookie) {
  return /(^|\.)google\.com$/.test(cookie.domain.replace(/^\./, "")) && ["SID", "__Secure-1PSID", "__Secure-3PSID"].includes(cookie.name);
}

async function googleStatus() {
  const cookies = await session.defaultSession.cookies.get({});
  return { signedIn: cookies.some(isGoogleAccountCookie) };
}

// Signs in to Google inside WebBrew: the sign-in page opens in a WebBrew window that shares the
// app's session, so you stay signed in to Google sites you visit in WebBrew.
function googleSignIn() {
  if (googleWindow) {
    googleWindow.focus();
    return new Promise((resolve) => googleWindow.once("closed", () => googleStatus().then(resolve)));
  }
  return new Promise((resolve) => {
    const win = new BrowserWindow({
      parent: mainWindow || undefined,
      width: 480,
      height: 720,
      minWidth: 380,
      minHeight: 560,
      title: "Sign in to Google · WebBrew",
      backgroundColor: "#ffffff",
      autoHideMenuBar: true,
      webPreferences: { contextIsolation: true, nodeIntegration: false, sandbox: true },
    });
    googleWindow = win;
    // Keep Google's own pop-ups (for example "Learn more") in this window.
    win.webContents.setWindowOpenHandler(({ url }) => {
      if (isWebUrl(url)) win.loadURL(url);
      return { action: "deny" };
    });
    win.webContents.on("did-navigate", (_event, url) => {
      // Google sends you to your account page once you're signed in.
      if (/^https:\/\/myaccount\.google\.com\//.test(url)) setTimeout(() => !win.isDestroyed() && win.close(), 600);
    });
    win.on("closed", () => {
      googleWindow = null;
      googleStatus().then(resolve);
    });
    win.loadURL(GOOGLE_SIGN_IN_URL);
  });
}

async function googleSignOut() {
  const cookies = await session.defaultSession.cookies.get({});
  const googleCookies = cookies.filter((cookie) => /(^|\.)(google\.com|youtube\.com)$/.test(cookie.domain.replace(/^\./, "")));
  await Promise.all(googleCookies.map((cookie) => {
    const host = cookie.domain.replace(/^\./, "");
    return session.defaultSession.cookies.remove(`http${cookie.secure ? "s" : ""}://${host}${cookie.path || "/"}`, cookie.name).catch(() => {});
  }));
  await session.defaultSession.clearStorageData({ origin: "https://accounts.google.com" }).catch(() => {});
  return googleStatus();
}

let mainWindow = null;
let rendererReady = false;
const pendingOpens = [];

function isWebUrl(url) {
  return /^https?:\/\//i.test(url);
}

function isHtmlPath(filePath) {
  return /\.x?html?$/i.test(filePath);
}

function safeFileName(title, url) {
  let name = (title || "").trim();
  if (!name) {
    try {
      const parsed = new URL(url);
      name = path.basename(parsed.pathname) || parsed.hostname || "page";
    } catch {
      name = "page";
    }
  }
  name = name.replace(/[\\/:*?"<>|\u0000-\u001f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, 120) || "page";
  return isHtmlPath(name) ? name : `${name}.html`;
}

// Opens a URL as a tab inside WebBrew (queued until the page has loaded).
// Opens a URL inside WebBrew (in a new tab when newTab is true), queued until the page is ready.
function openInWebBrew(url, title, newTab = false) {
  if (!mainWindow) {
    pendingOpens.push([url, title, newTab]);
    createWindow();
    return;
  }
  if (!rendererReady) {
    pendingOpens.push([url, title, newTab]);
    return;
  }
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
  mainWindow.webContents.send("webbrew:open-url", url, title, newTab);
}

function openHtmlPath(filePath) {
  if (!filePath || !isHtmlPath(filePath)) return;
  openInWebBrew(localUrlForPath(filePath), path.basename(filePath));
}

async function showOpenDialog() {
  const result = await dialog.showOpenDialog(mainWindow, {
    title: "Open HTML document",
    properties: ["openFile"],
    filters: [...HTML_FILTERS, { name: "All files", extensions: ["*"] }],
  });
  if (result.canceled || !result.filePaths[0]) return null;
  return localUrlForPath(result.filePaths[0]);
}

// Saves a page's HTML to disk. Web pages are fetched with WebBrew's own session; local files are copied.
async function savePage(url, title) {
  if (!isWebUrl(url) && !isLocalUrl(url)) {
    return { ok: false, message: "Only web pages and local HTML files can be saved." };
  }
  const result = await dialog.showSaveDialog(mainWindow, {
    title: "Save page as HTML",
    defaultPath: path.join(app.getPath("downloads"), safeFileName(title, url)),
    filters: HTML_FILTERS,
  });
  if (result.canceled || !result.filePath) return { ok: false, canceled: true };
  try {
    if (isLocalUrl(url)) {
      const source = pathForLocalUrl(url);
      if (!source || !isAllowedPath(source)) return { ok: false, message: "That file isn’t available to save." };
      await fs.copyFile(source, result.filePath);
    } else {
      const response = await net.fetch(url);
      if (!response.ok) return { ok: false, message: `The site answered with an error (${response.status}).` };
      await fs.writeFile(result.filePath, Buffer.from(await response.arrayBuffer()));
    }
    return { ok: true, path: result.filePath, name: path.basename(result.filePath) };
  } catch (error) {
    console.error("WebBrew could not save the page.", error);
    return { ok: false, message: "Could not save the page. Check your connection and folder permissions." };
  }
}

function notify(message) {
  if (!mainWindow) return;
  mainWindow.webContents.executeJavaScript(`window.showToast && showToast(${JSON.stringify(message)})`).catch(() => {});
}

async function saveFromMenu(url, title) {
  const result = await savePage(url, title);
  if (result.ok) notify(`Saved ${result.name}.`);
  else if (!result.canceled) notify(result.message);
}

function buildContextMenu(webContents, params, isGuest = false) {
  const items = [];
  // In the built-in browser view the whole page is the site; in the app window only the preview frame is.
  const frame = isGuest ? { url: webContents.getURL() } : params.frame;
  const inPage = frame && (isGuest || frame !== webContents.mainFrame) && (isWebUrl(frame.url) || isLocalUrl(frame.url));
  const link = params.linkURL;

  if (link && (isWebUrl(link) || isLocalUrl(link))) {
    items.push(
      { label: "Open Link in New WebBrew Tab", click: () => openInWebBrew(link, params.linkText, true) },
      { label: "Open Link in Default Browser", enabled: isWebUrl(link), click: () => shell.openExternal(link) },
      { label: "Save Link As HTML…", click: () => saveFromMenu(link, params.linkText) },
      { label: "Copy Link Address", click: () => clipboard.writeText(link) },
      { type: "separator" },
    );
  }
  if (params.mediaType === "image" && params.srcURL) {
    items.push(
      { label: "Save Image As…", click: () => webContents.downloadURL(params.srcURL) },
      { label: "Copy Image", click: () => webContents.copyImageAt(params.x, params.y) },
      { label: "Copy Image Address", click: () => clipboard.writeText(params.srcURL) },
      { type: "separator" },
    );
  }
  if (params.isEditable) {
    items.push({ role: "cut" }, { role: "copy" }, { role: "paste" }, { role: "selectAll" }, { type: "separator" });
  } else if (params.selectionText.trim()) {
    const text = params.selectionText.trim();
    items.push(
      { role: "copy" },
      { label: `Search Google for “${text.length > 30 ? `${text.slice(0, 30)}…` : text}”`, click: () => openInWebBrew(`https://www.google.com/search?q=${encodeURIComponent(text)}`) },
      { type: "separator" },
    );
  }
  if (inPage) {
    if (isGuest) items.push({ label: "Reload Page", click: () => webContents.reload() }, { type: "separator" });
    items.push(
      { label: "Save Page As HTML…", click: () => saveFromMenu(frame.url, "") },
      { label: "Open Page in Default Browser", enabled: isWebUrl(frame.url), click: () => shell.openExternal(frame.url) },
      { label: "Copy Page Address", click: () => clipboard.writeText(frame.url) },
      { type: "separator" },
    );
  }
  items.push({ label: "Open HTML File…", click: () => showOpenDialog().then((url) => url && openInWebBrew(url)) });
  return Menu.buildFromTemplate(items);
}

function buildAppMenu() {
  const isMac = process.platform === "darwin";
  const template = [
    ...(isMac ? [{ role: "appMenu" }] : []),
    {
      label: "File",
      submenu: [
        { label: "Open HTML File…", accelerator: "CmdOrCtrl+O", click: () => showOpenDialog().then((url) => url && openInWebBrew(url)) },
        { label: "Save Page As HTML…", accelerator: "CmdOrCtrl+S", click: () => mainWindow?.webContents.send("webbrew:save-current") },
        { type: "separator" },
        isMac ? { role: "close" } : { role: "quit" },
      ],
    },
    { role: "editMenu" },
    { role: "viewMenu" },
    { role: "windowMenu" },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  rendererReady = false;
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: "#07151a",
    title: "WebBrew",
    icon: path.join(__dirname, "www", "Icon", "WebBrewIcon.png"),
    autoHideMenuBar: true,
    // One window, no separate title bar: WebBrew's tab row doubles as the title bar.
    titleBarStyle: process.platform === "darwin" ? "hiddenInset" : "hidden",
    ...(process.platform === "darwin"
      ? { trafficLightPosition: { x: 18, y: 17 } }
      : { titleBarOverlay: { color: "#141a1d", symbolColor: "#edf2ef", height: 48 } }),
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webviewTag: true,
      preload: path.join(__dirname, "preload.js"),
    },
  });
  const win = mainWindow;

  // Links that would open a new window ("New window", Steam links, and so on) open as WebBrew tabs.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isWebUrl(url)) openInWebBrew(url, "", true);
    return { action: "deny" };
  });
  // Lock down the built-in browser view: no preload or Node access, and only web pages.
  win.webContents.on("will-attach-webview", (event, webPreferences, params) => {
    delete webPreferences.preload;
    webPreferences.nodeIntegration = false;
    webPreferences.contextIsolation = true;
    webPreferences.sandbox = true;
    if (params.src && !isWebUrl(params.src)) event.preventDefault();
  });
  // Never let the app window itself navigate away (for example when a file is dropped on it).
  win.webContents.on("will-navigate", (event, url) => {
    if (url.split("#")[0] === APP_INDEX_URL) return;
    event.preventDefault();
    if (isWebUrl(url)) openInWebBrew(url, "", true);
    else if (/^file:\/\//i.test(url)) openHtmlPath(fileURLToPath(url));
  });
  win.webContents.on("context-menu", (_event, params) => {
    buildContextMenu(win.webContents, params).popup({ window: win });
  });
  win.webContents.on("did-start-loading", () => {
    if (!win.webContents.isLoadingMainFrame()) return;
    rendererReady = false;
  });
  win.on("enter-full-screen", () => win.webContents.send("webbrew:fullscreen", true));
  win.on("leave-full-screen", () => win.webContents.send("webbrew:fullscreen", false));
  win.on("closed", () => {
    if (mainWindow === win) mainWindow = null;
  });

  win.loadFile(APP_INDEX);
}

// The page says it is ready as soon as it can receive files, without waiting for embedded sites to load.
ipcMain.on("webbrew:renderer-ready", (event) => {
  if (!mainWindow || event.sender !== mainWindow.webContents) return;
  rendererReady = true;
  while (pendingOpens.length) {
    const [url, title, newTab] = pendingOpens.shift();
    mainWindow.webContents.send("webbrew:open-url", url, title, Boolean(newTab));
  }
});
ipcMain.handle("webbrew:open-external", (_event, url) => {
  if (typeof url === "string" && isWebUrl(url)) shell.openExternal(url);
});

// Pages inside the built-in browser view: pop-ups become WebBrew tabs, and right-click gets WebBrew's menu.
app.on("web-contents-created", (_event, contents) => {
  if (contents.getType() !== "webview") return;
  contents.setWindowOpenHandler(({ url }) => {
    if (isWebUrl(url)) openInWebBrew(url, "", true);
    return { action: "deny" };
  });
  contents.on("will-navigate", (event, url) => {
    if (isWebUrl(url)) return;
    event.preventDefault();
    if (/^(mailto|tel):/i.test(url)) shell.openExternal(url);
  });
  contents.on("context-menu", (_event, params) => {
    buildContextMenu(contents, params, true).popup({ window: mainWindow || undefined });
  });
});
ipcMain.handle("webbrew:open-file-dialog", () => showOpenDialog());
ipcMain.handle("webbrew:google-sign-in", () => googleSignIn());
ipcMain.handle("webbrew:google-status", () => googleStatus());
ipcMain.handle("webbrew:google-sign-out", () => googleSignOut());
ipcMain.handle("webbrew:save-page", (_event, { url, title } = {}) => savePage(String(url || ""), String(title || "")));
ipcMain.handle("webbrew:path-to-url", (_event, filePath) => (typeof filePath === "string" && isHtmlPath(filePath) ? localUrlForPath(filePath) : null));

// macOS: "Open With WebBrew" and double-clicked .html files (can arrive before the app is ready).
app.on("open-file", (event, filePath) => {
  event.preventDefault();
  if (app.isReady()) openHtmlPath(filePath);
  else if (isHtmlPath(filePath)) pendingOpens.push([filePath, path.basename(filePath)]);
});

// Windows: files are passed on the command line; a second launch hands its files to the running app.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", (_event, argv) => {
    argv.slice(1).filter(isHtmlPath).forEach(openHtmlPath);
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
  app.whenReady().then(() => {
    buildAppMenu();
    loadAllowedRoots();
    registerLocalProtocol();
    // Files that arrived before launch finished are stored as paths; turn them into local URLs now.
    for (const item of pendingOpens) if (!item[0].includes("://")) item[0] = localUrlForPath(item[0]);
    process.argv.slice(1).filter((arg) => isHtmlPath(arg) && !arg.startsWith("-")).forEach((arg) => {
      pendingOpens.push([localUrlForPath(arg), path.basename(arg)]);
    });
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
}

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});
