const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { Library } = require("../desktop/library.cjs");

test("library persists up to 100 tracks, deduplicates, and removes entries", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aura-library-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const libraryPath = path.join(dir, "library.json");
  const files = Array.from({ length: 101 }, (_, index) => path.join(dir, `${index}.wav`));
  await Promise.all(files.map((file) => fs.writeFile(file, "audio")));
  const library = new Library(libraryPath);
  await library.load();
  const result = await library.add([...files, files[0]]);
  assert.deepEqual(result, { added: 100, duplicates: 1, rejected: 0, overflow: 1 });
  const first = (await library.list())[0];
  assert.equal(first.available, true);
  assert.equal(first.size, 5);
  const restored = new Library(libraryPath);
  await restored.load();
  assert.equal((await restored.list()).length, 100);
  await fs.unlink(files[0]);
  assert.equal((await restored.list())[0].available, false);
  await restored.remove(first.id);
  assert.equal((await restored.list()).length, 99);
  const reopened = new Library(libraryPath);
  await reopened.load();
  assert.equal((await reopened.list()).length, 99);
});

test("desktop library accepts MP3 tracks", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aura-library-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const audio = path.join(dir, "track.MP3");
  await fs.writeFile(audio, "audio");
  const library = new Library(path.join(dir, "library.json"));
  await library.load();
  assert.deepEqual(await library.add([audio]), { added: 1, duplicates: 0, rejected: 0, overflow: 0 });
  assert.equal((await library.list())[0].name, "track.MP3");
});

test("corrupt libraries fail explicitly and are not overwritten", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aura-library-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, "library.json");
  await fs.writeFile(file, "not json");
  const library = new Library(file);
  await assert.rejects(library.load());
  assert.equal(await fs.readFile(file, "utf8"), "not json");
});

test("failed writes leave the existing in-memory library unchanged", async (t) => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aura-library-test-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const audio = path.join(dir, "audio.wav");
  await fs.writeFile(audio, "audio");
  const library = new Library(dir);
  await assert.rejects(library.add([audio]));
  assert.deepEqual(library.entries, []);
});
