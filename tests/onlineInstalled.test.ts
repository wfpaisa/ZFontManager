import { test } from "node:test";
import assert from "node:assert/strict";
import { googleInstalledNames, isGoogleInstalled, isNerdInstalled, nerdInstalledNames } from "../src/lib/onlineInstalled.ts";

test("a Google family is installed when a font has its name, whatever the case", () => {
  const names = googleInstalledNames([{ family: "Akronim" }, { family: "Open Sans" }]);
  assert.equal(isGoogleInstalled(names, "akronim"), true);
  assert.equal(isGoogleInstalled(names, "Open Sans"), true);
  assert.equal(isGoogleInstalled(names, "Open"), false);
});

test("a Nerd family is installed when a Nerd Font of its patched name is", () => {
  const names = nerdInstalledNames([{ family: "FiraCode Nerd Font" }, { family: "Fira Code" }]);
  assert.equal(isNerdInstalled(names, "FiraCode"), true);
  assert.equal(isNerdInstalled(names, "Hack"), false);
  assert.equal(isNerdInstalled(nerdInstalledNames([{ family: "Hack" }]), "Hack"), false);
});
