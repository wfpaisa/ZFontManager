import type { TKey } from "./i18n";

export const ONLINE_CATEGORIES = ["sans-serif", "serif", "display", "handwriting", "monospace", "icons"] as const;
export const ONLINE_LICENSES = ["OFL-1.1", "Apache-2.0", "UFL-1.0"] as const;

export function onlineCatKey(c: string): TKey {
  return (
    ONLINE_CATEGORIES.includes(c as (typeof ONLINE_CATEGORIES)[number]) ? `online.cat.${c}` : "online.cat.other"
  ) as TKey;
}

export function licenseShort(spdx: string): string {
  if (spdx === "OFL-1.1") return "OFL";
  if (spdx === "Apache-2.0") return "Apache";
  if (spdx === "UFL-1.0") return "UFL";
  return spdx;
}
