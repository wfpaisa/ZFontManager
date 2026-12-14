import { test } from "node:test";
import assert from "node:assert/strict";
import { onlineColumns, onlineLayout } from "../src/lib/onlineLayout.ts";

test("list and cards follow the top bar view mode, anything else is the grid", () => {
  assert.equal(onlineLayout("list"), "list");
  assert.equal(onlineLayout("cards"), "cards");
  assert.equal(onlineLayout("grid"), "grid");
  assert.equal(onlineLayout("waterfall"), "grid");
});

test("the list is always one column", () => {
  assert.equal(onlineColumns(2000, "list"), 1);
  assert.equal(onlineColumns(100, "list"), 1);
});

test("cards are wider than grid tiles, so fewer fit in the same width", () => {
  assert.equal(onlineColumns(1000, "grid"), 4);
  assert.equal(onlineColumns(1000, "cards"), 2);
});

test("a narrow pane still gets one column", () => {
  assert.equal(onlineColumns(50, "grid"), 1);
  assert.equal(onlineColumns(50, "cards"), 1);
});
