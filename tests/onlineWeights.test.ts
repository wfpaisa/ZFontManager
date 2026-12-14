import { test } from "node:test";
import assert from "node:assert/strict";
import { defaultFile, fileForWeight, startWeight, weightOptions } from "../src/lib/onlineWeights.ts";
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
];

test("static families offer the weights of their upright files, sorted", () => {
  assert.deepEqual(weightOptions(statics, [100, 900], false), [300, 400, 700]);
});

test("a family with only italic files still offers their weights", () => {
  assert.deepEqual(weightOptions([file("I.ttf", "italic", 500)], null, false), [500]);
});

test("variable families offer the catalogue's weights", () => {
  assert.deepEqual(weightOptions([file("V[wght].ttf", "normal", 400)], [900, 100, 500], true), [100, 500, 900]);
});

test("a variable family without catalogue weights falls back to its files", () => {
  assert.deepEqual(weightOptions([file("V[wght].ttf", "normal", 400)], null, true), [400]);
});

test("the start weight is regular, or the closest to it", () => {
  assert.equal(startWeight([300, 400, 700]), 400);
  assert.equal(startWeight([100, 600, 900]), 600);
  assert.equal(startWeight([200, 600]), 200);
  assert.equal(startWeight([]), 400);
});

test("each static weight has its own upright file", () => {
  assert.equal(fileForWeight(statics, 700, false)?.filename, "X-Bold.ttf");
  assert.equal(fileForWeight(statics, 300, false)?.filename, "X-Light.ttf");
  assert.equal(defaultFile(statics)?.filename, "X-Regular.ttf");
});

test("a variable family keeps its default file whatever the weight", () => {
  const v = [file("V-Italic[wght].ttf", "italic", 400), file("V[wght].ttf", "normal", 400)];
  assert.equal(fileForWeight(v, 800, true)?.filename, "V[wght].ttf");
});
