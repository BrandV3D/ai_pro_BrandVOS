"use strict";
const { app, BrowserWindow, dialog, ipcMain, net, protocol, shell } = require("electron");
const crypto = require("node:crypto");
const fs = require("node:fs/promises");
const fsSync = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const { pathToFileURL } = require("node:url");

// Brand V OS is served from brandvos://os/ so its apps can use fetch() and Web Workers
// on their own files (Chromium blocks both for file:// pages).
const APP_ROOT = path.join(__dirname, "app");
const START_URL = "brandvos://os/index.html";
protocol.registerSchemesAsPrivileged([
  { scheme: "brandvos", privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }
]);

function serveAppFile(request) {
  const url = new URL(request.url);
  let relative;
  try {
    relative = decodeURIComponent(url.pathname);
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  const filePath = path.normalize(path.join(APP_ROOT, relative));
  if (url.host !== "os" || !filePath.startsWith(APP_ROOT + path.sep) || !fsSync.existsSync(filePath)) {
    return new Response("Not found", { status: 404 });
  }
  return net.fetch(pathToFileURL(filePath).toString());
}

function isExternal(url) {
  return /^(https?|mailto):/i.test(url);
}

// ---------- Native apps from the host computer (Mac, Windows or Linux) ----------
// Brand V OS can install and launch apps made for the system it is running on.
// The renderer never passes a raw path to launch: it can only launch apps the user
// added through a file dialog or chose from a scan of the computer's app folders.
const PLATFORM = process.platform;
const HOST = {
  darwin: { label: "Mac", system: "macOS", apps: ["app"], installers: ["dmg", "pkg", "mpkg"] },
  win32: { label: "Windows", system: "Windows", apps: ["exe", "lnk", "appref-ms"], installers: ["exe", "msi", "msix", "msixbundle", "appx", "appxbundle"] },
  linux: { label: "Linux", system: "Linux", apps: ["appimage", "desktop"], installers: ["appimage", "deb", "rpm", "flatpakref"] }
}[PLATFORM] || { label: PLATFORM, system: PLATFORM, apps: [], installers: [] };
const FOREIGN_TYPES = [
  { label: "Mac", extensions: ["app", "dmg", "pkg", "mpkg"] },
  { label: "Windows", extensions: ["exe", "msi", "msix", "msixbundle", "appx", "appxbundle", "lnk", "appref-ms"] },
  { label: "Linux", extensions: ["appimage", "deb", "rpm", "flatpakref", "desktop"] }
];
let lastScan = new Map();

function extensionOf(filePath) {
  const match = /\.([^.\\/]+)$/.exec(filePath);
  return match ? match[1].toLowerCase() : "";
}

function appName(filePath) {
  return path.basename(filePath).replace(/\.(app|exe|lnk|appref-ms|appimage|desktop)$/i, "");
}

function checkCompatible(filePath, purpose) {
  const extension = extensionOf(filePath);
  const allowed = purpose === "app" ? HOST.apps : HOST.installers;
  if (allowed.includes(extension)) return;
  const owner = FOREIGN_TYPES.find((type) => type.label !== HOST.label && type.extensions.includes(extension));
  if (owner) {
    throw new Error(`${path.basename(filePath)} is made for ${owner.label}. Brand V OS is running on ${HOST.system}, so it can install and open ${HOST.label} software only. Install Brand V OS on a ${owner.label} computer to use ${owner.label} apps.`);
  }
  throw new Error(`Brand V OS can't use .${extension || "unknown"} files as ${purpose === "app" ? "apps" : "installers"} on ${HOST.system}.`);
}

function registryPath() {
  return path.join(app.getPath("userData"), "native-apps.json");
}

async function readRegistry() {
  try {
    const list = JSON.parse(await fs.readFile(registryPath(), "utf8"));
    return Array.isArray(list) ? list.filter((entry) => entry && entry.id && entry.path) : [];
  } catch {
    return [];
  }
}

async function writeRegistry(list) {
  await fs.mkdir(path.dirname(registryPath()), { recursive: true });
  await fs.writeFile(registryPath(), JSON.stringify(list, null, 2));
}

// ---------- Linux software ----------
const LINUX_APPS_DIR = path.join(os.homedir(), "Applications");
const LINUX_MENU_DIR = path.join(os.homedir(), ".local", "share", "applications");
const LINUX_ICON_DIR = path.join(os.homedir(), ".local", "share", "icons", "hicolor", "512x512", "apps");

function desktopQuote(value) {
  return `"${String(value).replace(/(["`$\\])/g, "\\$1")}"`;
}

// Adds a launcher to the Linux app menu (any desktop: GNOME, KDE, XFCE…).
async function writeLinuxLauncher({ id, name, exec, icon, comment, wmClass }) {
  await fs.mkdir(LINUX_MENU_DIR, { recursive: true });
  const lines = [
    "[Desktop Entry]",
    "Type=Application",
    `Name=${name.replace(/[\r\n]/g, " ")}`,
    comment ? `Comment=${comment}` : null,
    `Exec=${desktopQuote(exec)} %U`,
    icon ? `Icon=${icon}` : null,
    wmClass ? `StartupWMClass=${wmClass}` : null,
    "Terminal=false",
    "Categories=Utility;"
  ].filter(Boolean);
  const file = path.join(LINUX_MENU_DIR, `${id}.desktop`);
  await fs.writeFile(file, lines.join("\n") + "\n", { mode: 0o755 });
  return file;
}

// Copies an AppImage into ~/Applications, makes it runnable and adds it to the app menu.
async function installAppImage(filePath) {
  await fs.mkdir(LINUX_APPS_DIR, { recursive: true });
  const target = path.dirname(path.resolve(filePath)) === LINUX_APPS_DIR ? filePath : path.join(LINUX_APPS_DIR, path.basename(filePath));
  if (target !== filePath) await fs.copyFile(filePath, target);
  await fs.chmod(target, 0o755);
  const name = appName(target);
  const id = "brandvos-" + name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  await writeLinuxLauncher({ id, name, exec: target }).catch((error) => console.error("Could not add the app menu launcher:", error));
  return registerEntry({ name, path: target, kind: "app" });
}

function hasCommand(command) {
  return (process.env.PATH || "").split(path.delimiter).some((dir) => fsSync.existsSync(path.join(dir, command)));
}

// Installs a Flatpak from a .flatpakref file for this user (no admin password needed).
function installFlatpakRef(filePath) {
  return new Promise((resolve, reject) => {
    const child = spawn("flatpak", ["install", "--user", "--noninteractive", "-y", "--from", filePath], { stdio: ["ignore", "ignore", "pipe"] });
    let errorText = "";
    child.stderr.on("data", (chunk) => { errorText += chunk; });
    child.once("error", reject);
    child.once("close", (code) => (code === 0 ? resolve() : reject(new Error(`Flatpak couldn't install ${path.basename(filePath)}: ${errorText.trim().split("\n").pop() || `exit code ${code}`}`))));
  });
}

// When Brand V OS runs as an AppImage, offer once to add it to the Linux app menu.
async function offerLinuxSelfInstall(win) {
  const appImage = process.env.APPIMAGE;
  if (PLATFORM !== "linux" || !appImage) return;
  const launcher = path.join(LINUX_MENU_DIR, "brandvos.desktop");
  const declined = path.join(app.getPath("userData"), "linux-install-declined");
  if (fsSync.existsSync(launcher) || fsSync.existsSync(declined)) return;
  const { response } = await dialog.showMessageBox(win, {
    type: "question",
    buttons: ["Install", "Not now", "Don't ask again"],
    defaultId: 0,
    cancelId: 1,
    title: "Install Brand V OS",
    message: "Install Brand V OS on this computer?",
    detail: `Brand V OS will be copied to ${LINUX_APPS_DIR} and added to your app menu, so you can open it like any other app.`
  });
  if (response === 2) return fs.writeFile(declined, "");
  if (response !== 0) return;
  try {
    await fs.mkdir(LINUX_APPS_DIR, { recursive: true });
    const target = path.join(LINUX_APPS_DIR, "BrandVOS-2026.AppImage");
    if (path.resolve(appImage) !== target) await fs.copyFile(appImage, target);
    await fs.chmod(target, 0o755);
    await fs.mkdir(LINUX_ICON_DIR, { recursive: true });
    await fs.copyFile(path.join(APP_ROOT, "images", "brand", "brandv-logo-512.png"), path.join(LINUX_ICON_DIR, "brandvos.png"));
    await writeLinuxLauncher({ id: "brandvos", name: "Brand V OS 2026", exec: target, icon: "brandvos", comment: "Brand V OS desktop", wmClass: "brandvos" });
    await dialog.showMessageBox(win, { type: "info", message: "Brand V OS is installed.", detail: "Find it in your app menu. You can delete the file you downloaded." });
  } catch (error) {
    console.error("Linux install failed:", error);
    dialog.showErrorBox("Brand V OS couldn't be installed", error.message);
  }
}

async function registerEntry(entry) {
  const list = await readRegistry();
  const existing = list.find((item) => item.path === entry.path);
  if (existing) return existing;
  const record = { id: crypto.randomUUID(), name: entry.name, path: entry.path, kind: entry.kind, addedAt: new Date().toISOString() };
  list.push(record);
  await writeRegistry(list);
  return record;
}

async function readDesktopEntry(file) {
  const text = await fs.readFile(file, "utf8");
  const start = text.indexOf("[Desktop Entry]");
  if (start < 0) return null;
  const rest = text.slice(start + 15);
  const section = rest.split(/\n\[/)[0];
  const get = (key) => (section.match(new RegExp(`^${key}=(.*)$`, "m")) || [])[1]?.trim();
  if (get("Type") && get("Type") !== "Application") return null;
  if (/^true$/i.test(get("NoDisplay") || "") || /^true$/i.test(get("Hidden") || "")) return null;
  const exec = get("Exec");
  if (!exec) return null;
  return { name: get("Name") || appName(file), exec: exec.replace(/%[fFuUdDnNickvm]/g, "").trim() };
}

async function listDirectory(dir) {
  try {
    return await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return [];
  }
}

async function scanHostApps() {
  const found = new Map();
  const add = (entry) => {
    if (!found.has(entry.path)) found.set(entry.path, entry);
  };
  if (PLATFORM === "darwin") {
    const roots = ["/Applications", "/Applications/Utilities", "/System/Applications", "/System/Applications/Utilities", path.join(os.homedir(), "Applications")];
    for (const root of roots) {
      for (const item of await listDirectory(root)) {
        if (item.name.endsWith(".app")) add({ name: appName(item.name), path: path.join(root, item.name), kind: "app" });
      }
    }
  } else if (PLATFORM === "win32") {
    const roots = [
      path.join(process.env.ProgramData || "C:\\ProgramData", "Microsoft", "Windows", "Start Menu", "Programs"),
      path.join(process.env.APPDATA || path.join(os.homedir(), "AppData", "Roaming"), "Microsoft", "Windows", "Start Menu", "Programs")
    ];
    const walk = async (dir, depth) => {
      for (const item of await listDirectory(dir)) {
        const full = path.join(dir, item.name);
        if (item.isDirectory() && depth < 2) await walk(full, depth + 1);
        else if (/\.(lnk|appref-ms)$/i.test(item.name) && !/uninstall/i.test(item.name)) add({ name: appName(item.name), path: full, kind: "app" });
      }
    };
    for (const root of roots) await walk(root, 0);
  } else if (PLATFORM === "linux") {
    const home = os.homedir();
    const roots = [
      "/usr/share/applications",
      "/usr/local/share/applications",
      path.join(home, ".local", "share", "applications"),
      "/var/lib/flatpak/exports/share/applications",
      path.join(home, ".local", "share", "flatpak", "exports", "share", "applications"),
      "/var/lib/snapd/desktop/applications"
    ];
    for (const item of await listDirectory(LINUX_APPS_DIR)) {
      if (/\.appimage$/i.test(item.name)) add({ name: appName(item.name), path: path.join(LINUX_APPS_DIR, item.name), kind: "app" });
    }
    for (const root of roots) {
      for (const item of await listDirectory(root)) {
        if (!item.name.endsWith(".desktop")) continue;
        const full = path.join(root, item.name);
        const entry = await readDesktopEntry(full).catch(() => null);
        if (entry) add({ name: entry.name, path: full, kind: "desktop" });
      }
    }
  }
  const apps = [...found.values()].sort((a, b) => a.name.localeCompare(b.name)).slice(0, 600);
  lastScan = new Map(apps.map((entry) => [entry.path, entry]));
  return apps;
}

function spawnDetached(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { detached: true, stdio: "ignore" });
    child.once("error", reject);
    child.once("spawn", () => {
      child.unref();
      resolve();
    });
  });
}

async function openOnHost(entry) {
  if (!fsSync.existsSync(entry.path)) throw new Error(`${entry.name} is no longer at ${entry.path}. Remove it and add it again.`);
  if (entry.kind === "desktop") {
    const desktop = await readDesktopEntry(entry.path);
    if (!desktop) throw new Error(`Brand V OS can't read the launcher for ${entry.name}.`);
    return spawnDetached("/bin/sh", ["-c", desktop.exec]);
  }
  if (PLATFORM === "linux" && extensionOf(entry.path) === "appimage") {
    await fs.chmod(entry.path, 0o755).catch(() => {});
    return spawnDetached(entry.path, []);
  }
  const error = await shell.openPath(entry.path);
  if (error) throw new Error(error);
}

function handle(channel, fn) {
  ipcMain.handle(channel, async (event, ...args) => {
    try {
      return { ok: true, value: await fn(event, ...args) };
    } catch (error) {
      console.error(`${channel} failed:`, error);
      return { ok: false, error: error.message || String(error) };
    }
  });
}

handle("native:info", () => ({ platform: PLATFORM, label: HOST.label, system: HOST.system, appTypes: HOST.apps, installerTypes: HOST.installers }));
handle("native:list", () => readRegistry());
handle("native:scan", () => scanHostApps());
handle("native:add-scanned", async (_event, filePath) => {
  const entry = lastScan.get(filePath);
  if (!entry) throw new Error("Find installed apps again, then choose the app.");
  return registerEntry(entry);
});
handle("native:add-file", async (event) => {
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: `Add an installed ${HOST.label} app`,
    properties: ["openFile"],
    filters: [{ name: `${HOST.label} apps`, extensions: HOST.apps }, { name: "All files", extensions: ["*"] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  checkCompatible(filePath, "app");
  if (extensionOf(filePath) === "desktop") {
    const desktop = await readDesktopEntry(filePath);
    if (!desktop) throw new Error("That launcher file can't be used.");
    return registerEntry({ name: desktop.name, path: filePath, kind: "desktop" });
  }
  return registerEntry({ name: appName(filePath), path: filePath, kind: "app" });
});
handle("native:run-installer", async (event) => {
  const result = await dialog.showOpenDialog(BrowserWindow.fromWebContents(event.sender), {
    title: `Run a ${HOST.label} installer`,
    properties: ["openFile"],
    filters: [{ name: `${HOST.label} installers`, extensions: HOST.installers }, { name: "All files", extensions: ["*"] }]
  });
  if (result.canceled || !result.filePaths[0]) return null;
  const filePath = result.filePaths[0];
  checkCompatible(filePath, "installer");
  // An AppImage is both the installer and the app: install it into ~/Applications, add it and open it.
  if (extensionOf(filePath) === "appimage") {
    const entry = await installAppImage(filePath);
    await openOnHost(entry);
    return { name: entry.name, added: true };
  }
  // A .flatpakref installs straight through Flatpak when it is available.
  if (extensionOf(filePath) === "flatpakref" && hasCommand("flatpak")) {
    await installFlatpakRef(filePath);
    return { name: path.basename(filePath, ".flatpakref"), added: false, installed: true };
  }
  // .deb and .rpm packages open in the system's software installer, which asks for the admin password.
  const error = await shell.openPath(filePath);
  if (error) throw new Error(error);
  return { name: path.basename(filePath), added: false };
});
handle("native:launch", async (_event, id) => {
  const entry = (await readRegistry()).find((item) => item.id === id);
  if (!entry) throw new Error("That app isn't in Brand V OS anymore.");
  await openOnHost(entry);
  return true;
});
handle("native:remove", async (_event, id) => {
  const list = (await readRegistry()).filter((item) => item.id !== id);
  await writeRegistry(list);
  return list;
});
// Native apps that ship inside Brand V OS (looked up in the installed app, or in the project when run from source).
const BUILTIN_NATIVE = {
  aura: { name: "AURA", darwin: [["resources", "native/mac/AURA.app"], ["source", "../../apps/AURA/dist/AURA.app"]] }
};
handle("native:launch-builtin", async (_event, id) => {
  const definition = BUILTIN_NATIVE[id];
  if (!definition) throw new Error("That app isn't part of Brand V OS.");
  const candidates = definition[PLATFORM];
  if (!candidates) throw new Error(`${definition.name} is available for Mac only right now.`);
  for (const [base, relative] of candidates) {
    const full = base === "resources" ? path.join(process.resourcesPath, relative) : path.join(__dirname, relative);
    if (!fsSync.existsSync(full)) continue;
    const error = await shell.openPath(full);
    if (error) throw new Error(error);
    return true;
  }
  throw new Error(`${definition.name} isn't included in this copy of Brand V OS.`);
});
handle("native:icon", async (_event, id) => {
  const entry = (await readRegistry()).find((item) => item.id === id);
  if (!entry || entry.kind === "desktop") return null;
  const icon = await app.getFileIcon(entry.path, { size: "large" });
  return icon.isEmpty() ? null : icon.toDataURL();
});

// ---------- Window ----------
// The bootable edition starts Brand V OS with BRANDVOS_KIOSK=1: one full-screen window, no window frame.
const KIOSK = process.env.BRANDVOS_KIOSK === "1";

function createWindow() {
  const win = new BrowserWindow({
    kiosk: KIOSK,
    frame: !KIOSK,
    width: 1440,
    height: 900,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#0b1322",
    title: "Brand V OS 2026",
    icon: path.join(__dirname, "app", "images", "brand", "brandv-logo-512.png"),
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // Web links (for example the Browser and Maps apps) open in the system browser.
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (isExternal(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  win.webContents.on("will-navigate", (event, url) => {
    if (isExternal(url)) {
      event.preventDefault();
      shell.openExternal(url);
    }
  });

  win.once("ready-to-show", () => {
    win.show();
    if (!KIOSK) offerLinuxSelfInstall(win);
  });
  win.loadURL(START_URL);
}

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [win] = BrowserWindow.getAllWindows();
    if (win) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
  app.whenReady().then(() => {
    protocol.handle("brandvos", serveAppFile);
    createWindow();
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow();
    });
  });
  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
