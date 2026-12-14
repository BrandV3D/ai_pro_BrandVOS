const test = require("node:test");
const assert = require("node:assert/strict");
const { waveformPeaks, meterLevel } = require("../audio-visuals.js");

test("waveform peaks reflect both channels and silence", () => {
  const channels = [
    new Float32Array([0, .25, 0, 0, 0, 0, 0, 0]),
    new Float32Array([0, 0, 0, -.75, 0, 0, 0, 0])
  ];
  const buffer = { length: 8, numberOfChannels: 2, getChannelData: (index) => channels[index] };
  assert.deepEqual(Array.from(waveformPeaks(buffer, 4)), [.25, .75, 0, 0]);
});

test("output meters measure RMS on a bounded decibel scale", () => {
  assert.equal(meterLevel(new Float32Array(8)), 0);
  assert.equal(meterLevel(new Float32Array([1, -1])), 1);
  assert.ok(Math.abs(meterLevel(new Float32Array([.1, -.1])) - 2 / 3) < 1e-6);
});
