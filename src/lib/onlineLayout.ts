// How the Online catalogues lay out their cards for each top bar view mode.
// Waterfall has no online equivalent and is shown as the grid.
export type OnlineLayout = "grid" | "list" | "cards";

export const ONLINE_GAP = 12;

const MIN_COLUMN_WIDTH: Record<OnlineLayout, number> = { grid: 220, cards: 360, list: 0 };

export function onlineLayout(viewMode: string): OnlineLayout {
  return viewMode === "list" || viewMode === "cards" ? viewMode : "grid";
}

export function onlineColumns(width: number, layout: OnlineLayout): number {
  if (layout === "list") return 1;
  return Math.max(1, Math.floor((width + ONLINE_GAP) / (MIN_COLUMN_WIDTH[layout] + ONLINE_GAP)));
}
