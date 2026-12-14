// Web addresses for a family of the Google Fonts catalogue.

// The folder name in google/fonts: the family id without its dashes
// ("noto-sans" is "notosans").
export function familySlug(id: string): string {
  return id.replace(/-/g, "");
}

// The family's folder in the google/fonts repository, where the font files,
// the licence file and the METADATA live.
export function githubFolderUrl(sourceDir: string, id: string): string {
  return `https://github.com/google/fonts/tree/main/${sourceDir}/${familySlug(id)}`;
}

// The family's page on Google Fonts, the specimen viewer with the type
// tester, glyphs and the full licensing details.
export function googleFontsUrl(family: string): string {
  return `https://fonts.google.com/specimen/${encodeURIComponent(family).replace(/%20/g, "+")}`;
}
