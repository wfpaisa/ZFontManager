import type { OnlineFile } from "./ipc";

// One row of the Styles list of an Online family: one font file.
export interface OnlineStyle {
  key: string;
  label: string;
  weight: number;
  italic: boolean;
  file: OnlineFile;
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

// The rows to list: one per file, upright before italic and light before
// heavy. A variable family has few files (upright, italic), each covering a
// weight range, which its axis sliders move over.
export function onlineStyles(files: OnlineFile[]): OnlineStyle[] {
  return files
    .filter((f, i) => files.findIndex((g) => g.filename === f.filename) === i)
    .map((file) => {
      const italic = file.style === "italic";
      return { key: file.filename, label: styleLabel(file.weight, italic), weight: file.weight, italic, file };
    })
    .sort((a, b) => Number(a.italic) - Number(b.italic) || a.weight - b.weight);
}

// The row to start on: regular upright, or the upright weight closest to it.
export function startStyle(styles: OnlineStyle[]): OnlineStyle | null {
  const upright = styles.filter((s) => !s.italic);
  const pool = upright.length > 0 ? upright : styles;
  return [...pool].sort((a, b) => Math.abs(a.weight - 400) - Math.abs(b.weight - 400) || a.weight - b.weight)[0] ?? null;
}
