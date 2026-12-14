import { test } from "node:test";
import assert from "node:assert/strict";
import { familySlug, githubFolderUrl, googleFontsUrl } from "../src/lib/onlineLinks.ts";

test("the GitHub folder is the licence directory plus the id without dashes", () => {
  assert.equal(familySlug("noto-sans"), "notosans");
  assert.equal(githubFolderUrl("ofl", "42dot-sans"), "https://github.com/google/fonts/tree/main/ofl/42dotsans");
  assert.equal(githubFolderUrl("apache", "roboto"), "https://github.com/google/fonts/tree/main/apache/roboto");
});

test("the Google Fonts specimen address joins words with a plus", () => {
  assert.equal(googleFontsUrl("42dot Sans"), "https://fonts.google.com/specimen/42dot+Sans");
  assert.equal(googleFontsUrl("Roboto"), "https://fonts.google.com/specimen/Roboto");
  assert.equal(googleFontsUrl("M PLUS 1p"), "https://fonts.google.com/specimen/M+PLUS+1p");
});

test("characters that are not safe in an address are escaped", () => {
  assert.equal(googleFontsUrl("Barlow & Co"), "https://fonts.google.com/specimen/Barlow+%26+Co");
});
