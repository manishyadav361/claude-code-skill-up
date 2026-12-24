import assert from "node:assert/strict";
import { test } from "node:test";
import { PNG } from "pngjs";
import { diff } from "./diff.mjs";

function picture(width, height, black = 0) {
  const png = new PNG({ width, height });
  png.data.fill(255);
  for (let pixel = 0; pixel < black; pixel++) png.data.fill(0, pixel * 4, pixel * 4 + 3);
  return PNG.sync.write(png);
}

test("the same picture does not differ", () => {
  assert.equal(diff(picture(10, 10), picture(10, 10)).ratio, 0);
});

test("changed pixels are counted", () => {
  assert.equal(diff(picture(10, 10), picture(10, 10, 5)).ratio, 0.05);
});

test("a different height counts as a difference", () => {
  assert.equal(diff(picture(10, 10), picture(10, 20)).ratio, 0.5);
});
