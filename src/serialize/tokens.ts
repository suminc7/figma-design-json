// Design-system token helpers.
//
// The core idea of this plugin: a Figma style / variable / component already
// carries a *semantic name* (e.g. "Title 5", "Gray/900"). We treat that name AS
// the token, normalized into a clean, class-friendly slug so it round-trips into
// Claude Code. `tokenName` is the single chokepoint every typography/color
// resolver goes through — tweak it here if your convention differs.
//
//   "Title 5"        -> "title-5"
//   "Gray/900"       -> "gray-900"
//   "Heading/Large"  -> "heading-large"
//   "title1"         -> "title1"   (already clean, unchanged)
export function tokenName(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/[\s/_.:]+/g, '-') // spaces, slashes, dots, colons, underscores -> hyphen
    .replace(/-{2,}/g, '-') // collapse repeats
    .replace(/^-+|-+$/g, '') // trim leading/trailing hyphens
}

// Builds a filesystem-safe filename (without extension) from a node/page name.
// Keeps unicode letters/numbers (so Korean layer names survive), turns
// separators into hyphens, drops characters illegal in filenames.
//   "home_desktop"    -> "home-desktop"
//   "Card / Header"   -> "card-header"
//   "마감 임박한 공고" -> "마감-임박한-공고"
export function slugFilename(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .replace(/[ /_.#]+/g, '-') // separators (space, slash, _, ., #) -> hyphen
    .replace(/[<>:"?*|]+/g, '') // drop filename-illegal chars
    .replace(/-+/g, '-') // collapse repeats
    .replace(/^-+|-+$/g, '') // trim ends
  return base.length > 0 ? base : 'figma-design'
}

// Accumulates the distinct tokens seen during a single export so the output
// can carry a top-level legend.
export interface TokenLegend {
  typography: Set<string>
  color: Set<string>
  effect: Set<string>
  components: Set<string>
}

export function createLegend(): TokenLegend {
  return {
    typography: new Set<string>(),
    color: new Set<string>(),
    effect: new Set<string>(),
    components: new Set<string>()
  }
}

export function legendToObject(legend: TokenLegend): {
  typography: Array<string>
  color: Array<string>
  effect: Array<string>
  components: Array<string>
} {
  return {
    typography: Array.from(legend.typography),
    color: Array.from(legend.color),
    effect: Array.from(legend.effect),
    components: Array.from(legend.components)
  }
}
