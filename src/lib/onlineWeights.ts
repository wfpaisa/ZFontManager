import type { OnlineFile } from "./ipc";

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

// The weights to offer. A variable family is one file that covers a range,
// so the catalogue's list is used; otherwise they are the weights of the
// upright files (all files when there are none).
export function weightOptions(files: OnlineFile[], catalogueWeights: number[] | null, variable: boolean): number[] {
  const source =
    variable && catalogueWeights && catalogueWeights.length > 0
      ? catalogueWeights
      : (files.some((f) => f.style === "normal") ? files.filter((f) => f.style === "normal") : files).map(
          (f) => f.weight,
        );
  return [...new Set(source)].sort((a, b) => a - b);
}

// The weight to start on: regular when offered, else the closest to it.
export function startWeight(options: number[]): number {
  if (options.includes(400)) return 400;
  return [...options].sort((a, b) => Math.abs(a - 400) - Math.abs(b - 400) || a - b)[0] ?? 400;
}

// The file to load for a weight. A variable family always uses its default
// file and moves along the weight axis instead.
export function fileForWeight(files: OnlineFile[], weight: number, variable: boolean): OnlineFile | null {
  if (variable) return defaultFile(files);
  return (
    files.find((f) => f.style === "normal" && f.weight === weight) ??
    files.find((f) => f.weight === weight) ??
    defaultFile(files)
  );
}
