// The Online catalogues show the same three arrangements as the library
// (grid, list, cards), picked with the same top bar switch.
// Waterfall has no online equivalent and is shown as the grid.
export type OnlineLayout = "grid" | "list" | "cards";

export function onlineLayout(viewMode: string): OnlineLayout {
  return viewMode === "list" || viewMode === "cards" ? viewMode : "grid";
}
