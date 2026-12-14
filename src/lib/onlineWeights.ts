import type { OnlineFile } from "./ipc";

// One row of the Styles list of an Online family: a file, and for a variable
// font the weight to set on it.
export interface OnlineStyle {
  key: string;
  label: string;
  weight: number;
  italic: boolean;
  file: OnlineFile;
  /** The file covers a weight range: move along its axis instead of loading another file. */
  variable: boolean;
}

const NAMES: Record<number, string> = {
  100: "Thin",
  200: "ExtraLight",
  300: "Light",
  400: "Regular",
  500: "Medium",
  600: "SemiBold",
  700: "Bold",
  800: "ExtraBold",
  900: "Black",
};

// Style names are the typographic ones, which fonts carry untranslated.
export function styleLabel(weight: number, italic: boolean): string {
  const name = NAMES[weight] ?? String(weight);
  if (!italic) return name;
  return weight === 400 ? "Italic" : `${name} Italic`;
}

// The file the backend previews when none is asked for: regular upright,
// then any upright file, then the first one.
export function defaultFile(files: OnlineFile[]): OnlineFile | null {
  return (
    files.find((f) => f.style === "normal" && f.weight === 400) ??
    files.find((f) => f.style === "normal") ??
    files[0] ??
    null
  );
}

// The rows to list, upright before italic and light before heavy. A static
// family has one row per file. A variable one has a few files, each covering
// a range, so it gets one row per weight the catalogue lists for each file.
export function onlineStyles(files: OnlineFile[], catalogueWeights: number[] | null, variable: boolean): OnlineStyle[] {
  const unique = files.filter((f, i) => files.findIndex((g) => g.filename === f.filename) === i);
  const rows: OnlineStyle[] = [];
  for (const file of unique) {
    const italic = file.style === "italic";
    const weights =
      variable && catalogueWeights && catalogueWeights.length > 0 ? [...new Set(catalogueWeights)] : [file.weight];
    for (const weight of weights) {
      rows.push({
        key: `${file.filename}@${weight}`,
        label: styleLabel(weight, italic),
        weight,
        italic,
        file,
        variable: variable && weights.length > 1,
      });
    }
  }
  return rows.sort((a, b) => Number(a.italic) - Number(b.italic) || a.weight - b.weight);
}

// The row to start on: regular upright, or the upright weight closest to it.
export function startStyle(styles: OnlineStyle[]): OnlineStyle | null {
  const upright = styles.filter((s) => !s.italic);
  const pool = upright.length > 0 ? upright : styles;
  return [...pool].sort((a, b) => Math.abs(a.weight - 400) - Math.abs(b.weight - 400) || a.weight - b.weight)[0] ?? null;
}
