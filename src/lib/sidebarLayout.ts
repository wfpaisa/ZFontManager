export const BROWSE_IDS = [
  "library",
  "favorites",
  "lastImported",
  "activated",
  "activatedSession",
  "deactivated",
  "system",
] as const;
export const SECTION_IDS = ["collections", "tags", "folders"] as const;
export const FOOTER_IDS = ["online", "trash", "about", "shortcuts"] as const;
export const SIDEBAR_IDS: string[] = [...BROWSE_IDS, ...SECTION_IDS, ...FOOTER_IDS];
export const SIDEBAR_DEFAULT_WIDTH = 248;
export const SIDEBAR_MIN_WIDTH = 188;
export const SIDEBAR_MAX_WIDTH = 420;

// The detail panel on the right. Its limits live here so the drag handle and
// the saved preference can't disagree about them.
export const PANEL_DEFAULT_WIDTH = 348;
export const PANEL_MIN_WIDTH = 300;
// At most this share of the window, so the list behind it never disappears.
export const PANEL_MAX_RATIO = 0.7;

export function clampPanelWidth(w: number, viewportWidth: number): number {
  const max = Math.max(PANEL_MIN_WIDTH, Math.floor(viewportWidth * PANEL_MAX_RATIO));
  return Math.round(Math.min(max, Math.max(PANEL_MIN_WIDTH, w)));
}

export function clampSidebarWidth(w: number): number {
  return Math.round(Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, w)));
}

export function normalizeOrder(raw: unknown, ids: readonly string[]): string[] {
  const list = Array.isArray(raw) ? raw.filter((n): n is string => typeof n === "string") : [];
  const known = list.filter((id, i) => ids.includes(id) && list.indexOf(id) === i);
  return [...known, ...ids.filter((id) => !known.includes(id))];
}

export function mergeOrder(full: string[], visibleNext: string[]): string[] {
  const visible = new Set(visibleNext);
  const queue = [...visibleNext];
  return full.map((id) => (visible.has(id) ? queue.shift()! : id));
}

export function moveItem<T>(list: T[], from: number, to: number): T[] {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}
