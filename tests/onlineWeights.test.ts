import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultFile, onlineStyles, startStyle, styleLabel } from "../src/lib/onlineWeights.ts";
import type { OnlineFile } from "../src/lib/ipc.ts";

const file = (filename: string, style: string, weight: number): OnlineFile => ({
  name: "X",
  style,
  weight,
  filename,
  postScriptName: "",
  fullName: "",
  copyright: "",
});

const statics = [
  file("X-Bold.ttf", "normal", 700),
  file("X-Regular.ttf", "normal", 400),
  file("X-BoldItalic.ttf", "italic", 700),
  file("X-Light.ttf", "normal", 300),
  file("X-Italic.ttf", "italic", 400),
];

test("style names follow the usual typographic ones", () => {
  assert.equal(styleLabel(400, false), "Regular");
  assert.equal(styleLabel(600, false), "SemiBold");
  assert.equal(styleLabel(400, true), "Italic");
  assert.equal(styleLabel(700, true), "Bold Italic");
  assert.equal(styleLabel(450, false), "450");
});

test("a static family lists one row per file, upright first and light to heavy", () => {
  const rows = onlineStyles(statics, [100, 900], false);
  assert.deepEqual(
    rows.map((r) => r.label),
    ["Light", "Regular", "Bold", "Italic", "Bold Italic"],
  );
  assert.ok(rows.every((r) => !r.variable));
  assert.equal(rows[2].file.filename, "X-Bold.ttf");
});

test("a variable family lists a row per catalogue weight for each of its files", () => {
  const v = [file("V-Italic[wght].ttf", "italic", 400), file("V[wght].ttf", "normal", 400)];
  const rows = onlineStyles(v, [700, 400, 400, 100], true);
  assert.deepEqual(
    rows.map((r) => r.label),
    ["Thin", "Regular", "Bold", "Thin Italic", "Italic", "Bold Italic"],
  );
  assert.ok(rows.every((r) => r.variable));
  assert.equal(rows[2].file.filename, "V[wght].ttf");
  assert.equal(rows[2].weight, 700);
});

test("a variable family without catalogue weights falls back to its file's weight", () => {
  const rows = onlineStyles([file("V[wght].ttf", "normal", 400)], null, true);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].variable, false);
});

test("a file listed twice gives one row", () => {
  assert.equal(onlineStyles([file("A.ttf", "normal", 400), file("A.ttf", "normal", 400)], null, false).length, 1);
});

test("the start row is regular upright, or the closest upright weight", () => {
  assert.equal(startStyle(onlineStyles(statics, null, false))?.label, "Regular");
  assert.equal(startStyle(onlineStyles([file("a", "normal", 700), file("b", "normal", 200)], null, false))?.weight, 200);
  assert.equal(startStyle(onlineStyles([file("i", "italic", 500)], null, false))?.label, "Medium Italic");
  assert.equal(startStyle([]), null);
});

test("the default preview file is the regular upright one", () => {
  assert.equal(defaultFile(statics)?.filename, "X-Regular.ttf");
});
