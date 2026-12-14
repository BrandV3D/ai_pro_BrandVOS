const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const test = require("node:test");
const vm = require("node:vm");
const { createHash } = require("node:crypto");

const source = fs.readFileSync(path.join(__dirname, "..", "dsd-worker.js"), "utf8");

test("multi-batch DSD conversion preserves reference samples", async () => {
  const bytes = new Uint8Array(4 * 1024 * 1024);
  for (let i = 0; i < bytes.length; i++) bytes[i] = (i * 73 + 19) & 255;
  for (const [sampleRate, expectedFrames, expectedHash] of [
    [2822400, 262144, "83004ba759a36eda2fee36b87a4e599291cd2b29cd676daf06d16b043785c2ef"],
    [11289600, 65536, "dc79bed9b9577ee7dc10e3c2ebd6da8092ae06c3808f79c6c2d51bc6f58e48b3"]
  ]) {
    const messages = [];
    const context = { self: { postMessage: (message) => messages.push(message) }, Uint8Array, Float32Array, Float64Array, Math };
    vm.runInNewContext(`${source}\nrunDsdWorker()`, context);
    await context.self.onmessage({ data: {
      file: new Blob([bytes]), dataOffset: 0, blockSize: 4096, channels: 2,
      sampleCount: bytes.length / 2 * 8, sampleRate, pcmRate: 44100
    } });
    assert.equal(messages.at(-1).type, "done");
    const hash = createHash("sha256");
    let frames = 0;
    for (const message of messages.filter((item) => item.type === "audio")) {
      for (const samples of [message.left, message.right]) {
        hash.update(Buffer.from(samples.buffer, samples.byteOffset, samples.byteLength));
      }
      frames += message.left.length;
    }
    assert.equal(frames, expectedFrames);
    assert.equal(hash.digest("hex"), expectedHash);
  }
});

async function decodeTone(frequency, sampleRate = 2822400, filter = "standard") {
  const pcmRate = 44100;
  const blockSize = 4096;
  const blocks = 20;
  const bytes = new Uint8Array(blocks * blockSize * 2);
  let accumulator = 0;
  let previous = 0;
  for (let block = 0; block < blocks; block++) {
    for (let byte = 0; byte < blockSize; byte++) {
      let value = 0;
      for (let bit = 0; bit < 8; bit++) {
        const index = (block * blockSize + byte) * 8 + bit;
        const input = 0.4 * Math.sin(2 * Math.PI * frequency * index / sampleRate);
        accumulator += input - previous;
        previous = accumulator >= 0 ? 1 : -1;
        if (previous > 0) value |= 1 << bit;
      }
      bytes[block * blockSize * 2 + byte] = value;
      bytes[block * blockSize * 2 + blockSize + byte] = value;
    }
  }
  const messages = [];
  const context = {
    self: { postMessage: (message) => messages.push(message) },
    Uint8Array, Float32Array, Float64Array, Math
  };
  vm.runInNewContext(`${source}\nrunDsdWorker()`, context);
  await context.self.onmessage({
    data: {
      file: new Blob([bytes]),
      dataOffset: 0,
      blockSize,
      channels: 2,
      sampleCount: blocks * blockSize * 8,
      sampleRate,
      pcmRate,
      filter
    }
  });
  const error = messages.find((message) => message.type === "error");
  assert.equal(error, undefined, error?.message);
  const audio = messages.filter((message) => message.type === "audio").flatMap((message) => Array.from(message.left));
  assert.equal(audio.length, blocks * blockSize * 8 / (sampleRate / pcmRate));
  const steady = audio.slice(500);
  const rms = Math.sqrt(steady.reduce((sum, sample) => sum + sample * sample, 0) / steady.length);
  const alias = Math.abs(frequency - Math.round(frequency / pcmRate) * pcmRate);
  let real = 0;
  let imaginary = 0;
  for (let i = 0; i < steady.length; i++) {
    real += steady[i] * Math.cos(2 * Math.PI * alias * i / pcmRate);
    imaginary += steady[i] * Math.sin(2 * Math.PI * alias * i / pcmRate);
  }
  return { rms, amplitude: 2 * Math.hypot(real, imaginary) / steady.length };
}

test("DSD conversion preserves audible tones while rejecting ultrasonic noise", async () => {
  const audible = await decodeTone(1000);
  const ultrasonic = await decodeTone(80000);
  assert.ok(audible.rms > 0.25 && audible.rms < 0.32, `1 kHz RMS: ${audible.rms}`);
  assert.ok(ultrasonic.rms < audible.rms / 300, `80 kHz RMS: ${ultrasonic.rms}; 1 kHz RMS: ${audible.rms}`);
  assert.ok(ultrasonic.amplitude < audible.amplitude / 1000, `80 kHz alias: ${ultrasonic.amplitude}; 1 kHz tone: ${audible.amplitude}`);
});

test("soft DSD filter reduces high frequencies and rejects ultrasonic aliases", async () => {
  const standard = await decodeTone(19000);
  const soft = await decodeTone(19000, 2822400, "soft");
  const audible = await decodeTone(1000, 2822400, "soft");
  const ultrasonic = await decodeTone(80000, 2822400, "soft");
  assert.ok(soft.amplitude < standard.amplitude / 10, `standard: ${standard.amplitude}; soft: ${soft.amplitude}`);
  assert.ok(audible.rms > 0.25 && audible.rms < 0.32, `1 kHz RMS: ${audible.rms}`);
  assert.ok(ultrasonic.amplitude < audible.amplitude / 1000, `80 kHz alias: ${ultrasonic.amplitude}`);
});

test("all DSD filters preserve audible tones and reject ultrasonic aliases", async () => {
  for (const filter of ["standard", "gentle", "balanced", "smooth", "warm", "soft", "mellow", "relaxed"]) {
    const audible = await decodeTone(1000, 2822400, filter);
    const ultrasonic = await decodeTone(80000, 2822400, filter);
    assert.ok(audible.rms > 0.25 && audible.rms < 0.32, `${filter}: 1 kHz RMS ${audible.rms}`);
    assert.ok(ultrasonic.amplitude < audible.amplitude / 1000, `${filter}: 80 kHz alias ${ultrasonic.amplitude}`);
  }
});

test("DSD filter choices provide distinct ordered high-frequency rolloffs", async () => {
  const filters = [
    ["standard", .25], ["gentle", .24], ["balanced", .23], ["smooth", .22],
    ["warm", .21], ["soft", .20], ["mellow", .19], ["relaxed", .18]
  ];
  for (let i = 0; i < filters.length - 1; i++) {
    const [wider, upper] = filters[i];
    const [narrower, lower] = filters[i + 1];
    const frequency = 44100 * (upper + lower);
    const a = await decodeTone(frequency, 2822400, wider);
    const b = await decodeTone(frequency, 2822400, narrower);
    assert.ok(a.amplitude > b.amplitude * 1.1, `${wider}: ${a.amplitude}, ${narrower}: ${b.amplitude}`);
  }
});

test("unknown DSD filters report an error", async () => {
  const messages = [];
  const context = { self: { postMessage: (message) => messages.push(message) }, Uint8Array, Float32Array, Float64Array, Math };
  vm.runInNewContext(`${source}\nrunDsdWorker()`, context);
  await context.self.onmessage({ data: { filter: "invalid" } });
  assert.match(messages[0].message, /Unknown DSD filter/);
});

test("DSD1024 preserves audible tones", async () => {
  const audible = await decodeTone(1000, 44100 * 1024);
  assert.ok(audible.rms > 0.25 && audible.rms < 0.32, `DSD1024 1 kHz RMS: ${audible.rms}`);
});

test("DSDIFF MSB-first interleaved audio matches DSF LSB-first blocks", async () => {
  const blockSize = 4096;
  const dsf = new Uint8Array(blockSize * 2);
  const dff = new Uint8Array(blockSize * 2);
  function reverse(value) {
    let result = 0;
    for (let i = 0; i < 8; i++) result = (result << 1) | ((value >> i) & 1);
    return result;
  }
  for (let i = 0; i < blockSize; i++) {
    dsf[i] = (i * 13 + 19) & 255;
    dsf[blockSize + i] = (i * 17 + 27) & 255;
    dff[i * 2] = reverse(dsf[i]);
    dff[i * 2 + 1] = reverse(dsf[blockSize + i]);
  }
  async function decode(bytes, container) {
    const messages = [];
    const context = { self: { postMessage: (message) => messages.push(message) }, Uint8Array, Float32Array, Float64Array, Math };
    vm.runInNewContext(`${source}\nrunDsdWorker()`, context);
    await context.self.onmessage({ data: {
      file: new Blob([bytes]), dataOffset: 0, blockSize, channels: 2,
      sampleCount: blockSize * 8, sampleRate: 2822400, pcmRate: 44100, container
    } });
    const error = messages.find((message) => message.type === "error");
    assert.equal(error, undefined, error?.message);
    return messages.find((message) => message.type === "audio");
  }
  const a = await decode(dsf, "dsf");
  const b = await decode(dff, "dff");
  assert.deepEqual(a.left, b.left);
  assert.deepEqual(a.right, b.right);
});

test("truncated DSF audio reports an error", async () => {
  const messages = [];
  const context = {
    self: { postMessage: (message) => messages.push(message) },
    Uint8Array, Float32Array, Float64Array, Math
  };
  vm.runInNewContext(`${source}\nrunDsdWorker()`, context);
  await context.self.onmessage({
    data: {
      file: new Blob([new Uint8Array(100)]),
      dataOffset: 0,
      blockSize: 4096,
      channels: 2,
      sampleCount: 32768,
      sampleRate: 2822400,
      pcmRate: 44100
    }
  });
  assert.match(messages[0].message, /truncated/);
});

test("URL-backed DSD uses byte ranges and reports HTTP failures", async () => {
  const messages = [];
  const ranges = [];
  const context = {
    self: { postMessage: (message) => messages.push(message) },
    Uint8Array, Float32Array, Float64Array, Math,
    fetch: async (_url, options) => {
      ranges.push(options.headers.Range);
      return { status: 206, arrayBuffer: async () => new Uint8Array(8192).buffer };
    }
  };
  vm.runInNewContext(`${source}\nrunDsdWorker()`, context);
  const data = {
    file: { url: "aura-audio://track/test" }, dataOffset: 100, blockSize: 4096,
    channels: 2, sampleCount: 32768, sampleRate: 2822400, pcmRate: 44100
  };
  await context.self.onmessage({ data });
  assert.deepEqual(ranges, ["bytes=100-8291"]);
  assert.equal(messages.at(-1).type, "done");
  messages.length = 0;
  context.fetch = async () => ({ status: 404 });
  await context.self.onmessage({ data });
  assert.match(messages[0].message, /HTTP 404/);
});
