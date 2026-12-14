import type { OnlineFamily } from "./ipc";

// The orders the Google Fonts site offers, plus the style count we had before.
export type OnlineSort = "trending" | "popular" | "newest" | "name" | "styles";

export const ONLINE_SORTS: readonly OnlineSort[] = ["trending", "popular", "newest", "name", "styles"];

export const DEFAULT_ONLINE_SORT: OnlineSort = "trending";

/** Google's ranks come from a second request. Without them only name and styles can sort. */
export function hasGoogleRanks(families: readonly OnlineFamily[] | null): boolean {
  return !!families && families.some((f) => f.popularity > 0);
}

export function onlineSortModes(families: readonly OnlineFamily[] | null): readonly OnlineSort[] {
  return hasGoogleRanks(families) ? ONLINE_SORTS : ONLINE_SORTS.filter((m) => m === "name" || m === "styles");
}

export function parseOnlineSort(value: unknown): OnlineSort {
  return ONLINE_SORTS.includes(value as OnlineSort) ? (value as OnlineSort) : DEFAULT_ONLINE_SORT;
}

/** The saved choice, or name when this catalogue can't do it. */
export function effectiveOnlineSort(stored: OnlineSort, families: readonly OnlineFamily[] | null): OnlineSort {
  return onlineSortModes(families).includes(stored) ? stored : "name";
}

const byName = (a: OnlineFamily, b: OnlineFamily) => a.family.localeCompare(b.family);

// A rank of 0 means Google didn't say, so those families go last.
const rank = (n: number) => (n > 0 ? n : Number.POSITIVE_INFINITY);

/** Sorts a copy of the list. Ties and unranked families fall back to name. */
export function sortOnline(list: readonly OnlineFamily[], mode: OnlineSort): OnlineFamily[] {
  const out = [...list];
  switch (mode) {
    case "trending":
      out.sort((a, b) => rank(a.trending) - rank(b.trending) || byName(a, b));
      break;
    case "popular":
      out.sort((a, b) => rank(a.popularity) - rank(b.popularity) || byName(a, b));
      break;
    case "newest":
      // YYYY-MM-DD compares correctly as text; an empty date sorts last.
      out.sort((a, b) => (a.dateAdded === b.dateAdded ? 0 : !a.dateAdded ? 1 : !b.dateAdded ? -1 : a.dateAdded < b.dateAdded ? 1 : -1) || byName(a, b));
      break;
    case "styles": {
      const count = (f: OnlineFamily) => f.weights.length * f.styles.length;
      out.sort((a, b) => count(b) - count(a) || byName(a, b));
      break;
    }
    default:
      out.sort(byName);
  }
  return out;
}
