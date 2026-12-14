// Whether an Online family is already in the library, judged by the family
// names of the installed fonts.

interface Named {
  family: string;
}

function compact(s: string): string {
  return s.toLowerCase().replace(/\s+/g, "");
}

export function googleInstalledNames(fonts: Named[]): Set<string> {
  return new Set(fonts.map((f) => f.family.toLowerCase()));
}

// Lower-cased name to the name the font is installed under, which is the key
// collections and tags use.
export function googleInstalledMap(fonts: Named[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const f of fonts) {
    const key = f.family.toLowerCase();
    if (!out.has(key)) out.set(key, f.family);
  }
  return out;
}

export function isGoogleInstalled(names: Set<string>, family: string): boolean {
  return names.has(family.toLowerCase());
}

// The tag the Online section puts on every family it installs.
export const ONLINE_TAG = "Online";

// Names of the families that came from the Online section, for the Installed
// only filter. A font of the same name that was already on the system or was
// dropped in by hand doesn't count: it has no Online tag.
export function onlineSourcedNames(fonts: Named[], tags: Record<string, string[]>): Set<string> {
  const out = new Set<string>();
  for (const f of fonts) {
    if (tags[f.family]?.includes(ONLINE_TAG)) out.add(f.family.toLowerCase());
  }
  return out;
}

export function nerdInstalledNames(fonts: Named[]): string[] {
  return fonts.map((f) => compact(f.family));
}

// A patched family is installed as "<name> Nerd Font ...", so match on the
// patched name followed by "nerdfont".
export function isNerdInstalled(names: string[], patchedName: string): boolean {
  const prefix = compact(patchedName);
  return names.some((n) => n.startsWith(prefix) && n.includes("nerdfont"));
}
