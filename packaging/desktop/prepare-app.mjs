// Copies the Brand V OS web files into packaging/desktop/app for the installers.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..", "..");
const out = join(here, "app");
const entries = ["index.html", "images", "icons", "examples", "music", "photos", "videos", "media", "README.md", "LICENSE", "NOTICE"];

// Full-size originals that the page only shows as thumbnails. They stay in the project but are left
// out of the installers unless the page being packaged still uses them (the 1.0.0 page does).
const page = readFileSync(join(root, "index.html"), "utf8") + (process.env.BRANDVOS_PAGE ? readFileSync(process.env.BRANDVOS_PAGE, "utf8") : "");
const originals = ["images/M/m.jpeg", "images/W/w.jpeg", "images/orb/Space.jpeg", "images/orb/orb.jpeg", "images/orb/orb detailed.jpeg", "images/minmaxfullscreen.jpeg"];
const skipped = new Set(originals.filter((file) => !page.includes(file)).map((file) => join(root, file)));
const keep = (src) => basename(src) !== ".DS_Store" && !skipped.has(src);

rmSync(out, { recursive: true, force: true });
for (const entry of entries) {
  const from = join(root, entry);
  if (!existsSync(from)) continue;
  cpSync(from, join(out, entry), { recursive: true, filter: keep });
}
const appIconDir = join(out, "OS Icon");
mkdirSync(appIconDir, { recursive: true });
for (const icon of ["BrandVOS_ICON.png", "BrandVOS_ICON512.png"]) {
  const from = join(root, "OS Icon", icon);
  if (!existsSync(from)) throw new Error(`Missing Brand V OS icon: ${from}`);
  cpSync(from, join(appIconDir, icon));
}
// Included apps: only the files each app needs at run time (no build folders, installers or node_modules).
const preworkx = (name, extra = []) => [`PreWorkx/PreWorkx ${name}`, ["index.html", "PreWorkx_Logo.png", `PreWorkx_${name.replace(/ /g, "_")}_Logo_Apps.png`, ...extra]];
const includedApps = [
  ["The Bible", ["index.html", "app.js", "audio.js", "styles.css", "data", "AppIcon/AppIconICON.png", "img/BibleImages", "img/Bible_IMG", "img/Books"]],
  ["AURA Hi Fi", ["index.html", "assets", "audio-codecs.bundle.js", "audio-visuals.js", "dsd-worker.js", "APACHE-2.0.txt", "THIRD-PARTY-NOTICES.txt"]],
  preworkx("Audio Editor", ["RecordSetting_btn.png", "Splash.jpeg", "vendor"]),
  preworkx("Code Editor"),
  preworkx("Image Editor"),
  preworkx("Vector Editor"),
  preworkx("Video Editor")
];
for (const [folder, files] of includedApps) {
  for (const file of files) {
    if (file.startsWith("..")) continue;
    const from = join(root, "apps", folder, file);
    if (!existsSync(from)) {
      console.warn(`Missing ${folder}/${file}`);
      continue;
    }
    cpSync(from, join(out, "apps", folder, file), { recursive: true, filter: (src) => basename(src) !== ".DS_Store" });
  }
}
console.log(`Copied Brand V OS into ${out}`);
