// Geometry of the "cards" view: cover tiles in rows, as many per row as fit.
// Shared by the library (CardView) and the Online catalogues so the two look alike.
export const COVER_MIN_TILE = 220;
export const COVER_GAP = 14;
export const COVER_PAD = 20;
const COVER_FOOTER = 58;

export interface CoverGeometry {
  cols: number;
  rowHeight: number;
}

export function coverGeometry(width: number): CoverGeometry {
  const inner = Math.max(COVER_MIN_TILE, width - COVER_PAD * 2);
  const cols = Math.max(1, Math.floor((inner + COVER_GAP) / (COVER_MIN_TILE + COVER_GAP)));
  const tile = (inner - COVER_GAP * (cols - 1)) / cols;
  return { cols, rowHeight: Math.round(tile * 0.75 + COVER_FOOTER + COVER_GAP) };
}

/** A stable hue (0-359) for a family name, used to tint cover tiles without a cover image. */
export function coverHue(name: string): number {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % 360;
  return h;
}
