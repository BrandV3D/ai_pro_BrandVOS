// Copies the WebBrew web app into packaging/www for the desktop and Android builds.
import { cpSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, "..");
const out = join(here, "www");
const files = ["index.html", "app.js", "styles.css", "manifest.json", "sw.js", "Icon/WebBrewIcon.png"];

rmSync(out, { recursive: true, force: true });
for (const file of files) {
  mkdirSync(dirname(join(out, file)), { recursive: true });
  cpSync(join(root, file), join(out, file));
}
console.log(`Copied ${files.length} files to ${out}`);
