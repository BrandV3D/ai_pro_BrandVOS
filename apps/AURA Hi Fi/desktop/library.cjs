const fs = require("node:fs/promises");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const LIMIT = 100;
const EXTENSIONS = new Set([".dsf", ".dff", ".mp3", ".wav", ".wave", ".flac", ".aif", ".aiff", ".aifc", ".m4a", ".mp4", ".alac"]);

class Library {
  constructor(filePath) {
    this.filePath = filePath;
    this.entries = [];
  }

  async load() {
    let data;
    try {
      data = await fs.readFile(this.filePath, "utf8");
    } catch (error) {
      if (error.code === "ENOENT") return;
      throw error;
    }
    const entries = JSON.parse(data);
    if (!Array.isArray(entries) || entries.length > LIMIT ||
        entries.some((entry) => !entry || !/^[0-9a-f-]{36}$/i.test(entry.id) ||
          typeof entry.path !== "string" || !path.isAbsolute(entry.path) ||
          !EXTENSIONS.has(path.extname(entry.path).toLowerCase())) ||
        new Set(entries.map((entry) => entry.id)).size !== entries.length ||
        new Set(entries.map((entry) => entry.path)).size !== entries.length) {
      throw new Error("The saved library is invalid. No tracks were loaded.");
    }
    this.entries = entries;
  }

  async save(entries) {
    const temp = `${this.filePath}.${randomUUID()}.tmp`;
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      await fs.writeFile(temp, JSON.stringify(entries, null, 2), { flag: "wx" });
      await fs.rename(temp, this.filePath);
      this.entries = entries;
    } catch (error) {
      await fs.unlink(temp).catch((cleanupError) => {
        if (cleanupError.code !== "ENOENT") console.error("Could not remove temporary library file:", cleanupError);
      });
      throw error;
    }
  }

  async add(paths) {
    const entries = [...this.entries];
    let duplicates = 0, rejected = 0, overflow = 0;
    for (const candidate of paths) {
      if (!path.isAbsolute(candidate) || !EXTENSIONS.has(path.extname(candidate).toLowerCase())) {
        rejected++;
        continue;
      }
      const normalized = path.normalize(candidate);
      if (entries.some((entry) => entry.path === normalized)) {
        duplicates++;
        continue;
      }
      if (entries.length >= LIMIT) {
        overflow++;
        continue;
      }
      const stat = await fs.stat(normalized);
      if (!stat.isFile()) { rejected++; continue; }
      entries.push({ id: randomUUID(), path: normalized });
    }
    const added = entries.length - this.entries.length;
    if (added) await this.save(entries);
    return { added, duplicates, rejected, overflow };
  }

  async remove(id) {
    if (!this.entries.some((entry) => entry.id === id)) throw new Error("Track is no longer in the library.");
    await this.save(this.entries.filter((entry) => entry.id !== id));
  }

  async list() {
    return Promise.all(this.entries.map(async (entry) => {
      const result = { id: entry.id, name: path.basename(entry.path), available: false };
      try {
        const stat = await fs.stat(entry.path);
        if (stat.isFile()) {
          result.available = true;
          result.size = stat.size;
          result.lastModified = stat.mtimeMs;
          result.url = `aura-audio://track/${entry.id}`;
        }
      } catch (error) {
        if (error.code !== "ENOENT" && error.code !== "ENOTDIR") {
          result.error = error.message;
        }
      }
      return result;
    }));
  }
}

module.exports = { Library, LIMIT, EXTENSIONS };
