import { test } from "node:test";
import assert from "node:assert/strict";
import type { OnlineFamily } from "../src/lib/ipc.ts";
import {
  effectiveOnlineSort,
  hasGoogleRanks,
  onlineSortModes,
  parseOnlineSort,
  sortOnline,
} from "../src/lib/onlineSort.ts";

function fam(family: string, over: Partial<OnlineFamily> = {}): OnlineFamily {
  return {
    id: family.toLowerCase(),
    family,
    category: "sans-serif",
    weights: [400],
    styles: ["normal"],
    subsets: ["latin"],
    variable: false,
    license: "OFL-1.1",
    lastModified: "",
    popularity: 0,
    trending: 0,
    dateAdded: "",
    ...over,
  };
}

const names = (l: OnlineFamily[]) => l.map((f) => f.family);

const list = [
  fam("Lobster", { popularity: 147, trending: 773, dateAdded: "2010-05-17" }),
  fam("Inter", { popularity: 5, trending: 1488, dateAdded: "2020-01-24" }),
  fam("Roboto", { popularity: 2, trending: 1302, dateAdded: "2013-01-08" }),
  fam("Unranked"),
];

test("trending and popular put rank 1 first and unranked families last", () => {
  assert.deepEqual(names(sortOnline(list, "trending")), ["Lobster", "Roboto", "Inter", "Unranked"]);
  assert.deepEqual(names(sortOnline(list, "popular")), ["Roboto", "Inter", "Lobster", "Unranked"]);
});

test("newest puts the latest date first and families without a date last", () => {
  assert.deepEqual(names(sortOnline(list, "newest")), ["Inter", "Roboto", "Lobster", "Unranked"]);
});

test("name and styles keep their old behaviour", () => {
  assert.deepEqual(names(sortOnline(list, "name")), ["Inter", "Lobster", "Roboto", "Unranked"]);
  const many = [fam("A"), fam("B", { weights: [400, 700], styles: ["normal", "italic"] })];
  assert.deepEqual(names(sortOnline(many, "styles")), ["B", "A"]);
});

test("sorting does not touch the list it was given", () => {
  const before = names(list);
  sortOnline(list, "popular");
  assert.deepEqual(names(list), before);
});

test("without Google's ranks only name and styles are offered", () => {
  const bare = [fam("A"), fam("B")];
  assert.equal(hasGoogleRanks(bare), false);
  assert.deepEqual(onlineSortModes(bare), ["name", "styles"]);
  assert.equal(effectiveOnlineSort("trending", bare), "name");
  assert.equal(effectiveOnlineSort("styles", bare), "styles");
  assert.equal(effectiveOnlineSort("trending", list), "trending");
});

test("an unknown saved order becomes trending", () => {
  assert.equal(parseOnlineSort("size"), "trending");
  assert.equal(parseOnlineSort(undefined), "trending");
  assert.equal(parseOnlineSort("newest"), "newest");
});
