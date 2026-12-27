import test from "node:test";
import assert from "node:assert/strict";
import { heat } from "../lib/heat.mjs";
import { sgYear } from "../lib/config.mjs";

test("popular map with common mods is cold", () => assert.equal(heat(20_000_000, ["HD", "DT"]), 0));
test("an obscure map alone gets hot", () => assert.equal(heat(10_000, ["HD", "DT"]), 80));
test("FL alone gets hot", () => assert.equal(heat(20_000_000, ["FL"]), 75));
test("obscure plus FL is hottest", () => assert.equal(heat(10_000, ["FL"]), 95));
test("fewer map plays never cools a play", () => {
  let last = 101;
  for (const n of [0, 1e3, 1e4, 1e5, 1e6, 1e7, 1e8]) { const h = heat(n, ["HR"]); assert.ok(h <= last); last = h; }
});
test("a custom rate adds heat, the default rate does not", () => {
  assert.ok(heat(1e6, ["DT"], 1.3) > heat(1e6, ["DT"]));
  assert.equal(heat(1e6, ["DT"], 1.5), heat(1e6, ["DT"]));
});
test("the year follows Singapore time", () => {
  assert.equal(sgYear("2025-12-31T16:00:00Z"), 2026);
  assert.equal(sgYear("2026-12-31T16:00:00Z"), 2027);
});
