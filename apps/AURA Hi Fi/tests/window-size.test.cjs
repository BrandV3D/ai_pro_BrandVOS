const test = require("node:test");
const assert = require("node:assert/strict");
const { playerWindowSize } = require("../desktop/window-size.cjs");

test("window fits the display while preserving the reference proportions", () => {
  for (const workArea of [
    { width: 1440, height: 900 },
    { width: 1024, height: 768 },
    { width: 4000, height: 400 },
    { width: 5000, height: 2000 }
  ]) {
    const size = playerWindowSize(workArea);
    assert.ok(size.width <= workArea.width && size.height <= workArea.height);
    assert.ok(size.width <= 3220);
    assert.ok(Math.abs(size.height - size.width * 682 / 3220) <= .5);
    assert.equal(size.zoom, size.width / 1280);
  }
});
