import { test } from "node:test";
import assert from "node:assert/strict";
import { coverGeometry } from "../src/lib/coverGrid.ts";

test("a narrow pane still gets one column", () => {
  assert.equal(coverGeometry(0).cols, 1);
  assert.equal(coverGeometry(100).cols, 1);
});

test("columns grow with the width, 220 px tiles and a 14 px gap", () => {
  assert.equal(coverGeometry(300).cols, 1);
  assert.equal(coverGeometry(540).cols, 2);
  assert.equal(coverGeometry(1000).cols, 4);
});

test("tiles are 4:3 plus the footer and the gap", () => {
  // one column in a 300 px pane: tile is 260 wide, 260 * 0.75 + 58 + 14
  assert.equal(coverGeometry(300).rowHeight, 267);
});
