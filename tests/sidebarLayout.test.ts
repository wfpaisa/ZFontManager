import { test } from "node:test";
import assert from "node:assert/strict";
import {
  BROWSE_IDS,
  clampPanelWidth,
  clampSidebarWidth,
  mergeOrder,
  moveItem,
  normalizeOrder,
  PANEL_MAX_RATIO,
  PANEL_MIN_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
} from "../src/lib/sidebarLayout.ts";

test("a saved order keeps its sequence and gains any rows it doesn't know yet", () => {
  assert.deepEqual(normalizeOrder(["system", "library"], BROWSE_IDS), [
    "system",
    "library",
    "favorites",
    "lastImported",
    "activated",
    "activatedSession",
    "deactivated",
  ]);
});

test("unknown, duplicate and non-string entries in a saved order are dropped", () => {
  assert.deepEqual(normalizeOrder(["tags", "tags", 4, "nope", "folders"], ["collections", "tags", "folders"]), [
    "tags",
    "folders",
    "collections",
  ]);
  assert.deepEqual(normalizeOrder("garbage", ["a", "b"]), ["a", "b"]);
});

test("reordering only the visible rows leaves hidden rows where they were", () => {
  const full = ["a", "b", "c", "d", "e"];
  assert.deepEqual(mergeOrder(full, ["d", "a", "e"]), ["d", "b", "c", "a", "e"]);
});

test("moving an item shifts the ones in between", () => {
  assert.deepEqual(moveItem(["a", "b", "c", "d"], 0, 2), ["b", "c", "a", "d"]);
  assert.deepEqual(moveItem(["a", "b", "c", "d"], 3, 1), ["a", "d", "b", "c"]);
  assert.deepEqual(moveItem(["a", "b"], 1, 1), ["a", "b"]);
});

test("the sidebar width stays inside its limits", () => {
  assert.equal(clampSidebarWidth(10), SIDEBAR_MIN_WIDTH);
  assert.equal(clampSidebarWidth(9999), SIDEBAR_MAX_WIDTH);
  assert.equal(clampSidebarWidth(300.6), 301);
});

test("the detail panel can be dragged up to 70% of the window and no narrower than 300 px", () => {
  assert.equal(PANEL_MAX_RATIO, 0.7);
  assert.equal(clampPanelWidth(5000, 1920), 1344);
  assert.equal(clampPanelWidth(1000, 1920), 1000);
  assert.equal(clampPanelWidth(10, 1920), PANEL_MIN_WIDTH);
});

test("in a small window the panel keeps its 300 px minimum", () => {
  assert.equal(clampPanelWidth(5000, 400), PANEL_MIN_WIDTH);
  assert.equal(clampPanelWidth(500, 1000), 500);
  assert.equal(clampPanelWidth(900, 1000), 700);
});
