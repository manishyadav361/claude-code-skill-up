import assert from "node:assert/strict";
import { test } from "node:test";
import { gain, keyStop, nearestStop, position } from "../src/lib/returns.ts";

// Expected texts were read from the original calculator.
test("shows the same gain as the original", () => {
  assert.equal(gain(100_000), "₹6,500 – ₹7,000");
  assert.equal(gain(1_234_567), "₹80,247 – ₹86,420");
});

test("shows no gain outside the allowed amounts", () => {
  assert.equal(gain(100), "—");
  assert.equal(gain(99_999_999), "—");
});

test("places the handle between stops", () => {
  assert.equal(position(100_000), 8);
  assert.equal(Number(position(1_234_567).toFixed(6)), 13.469134);
  assert.equal(position(1), 0);
});

test("snaps to stops by dragging and by keys", () => {
  assert.equal(nearestStop(4.5), 40_000);
  assert.equal(keyStop("ArrowRight", 8.4), 150_000);
  assert.equal(keyStop("ArrowLeft", 8.4), 100_000);
  assert.equal(keyStop("End", 0), 5_000_000);
  assert.equal(keyStop("a", 0), undefined);
});
