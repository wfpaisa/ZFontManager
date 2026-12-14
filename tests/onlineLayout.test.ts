import { test } from "node:test";
import assert from "node:assert/strict";
import { onlineLayout } from "../src/lib/onlineLayout.ts";

test("list and cards follow the top bar view mode, anything else is the grid", () => {
  assert.equal(onlineLayout("list"), "list");
  assert.equal(onlineLayout("cards"), "cards");
  assert.equal(onlineLayout("grid"), "grid");
  assert.equal(onlineLayout("waterfall"), "grid");
});
