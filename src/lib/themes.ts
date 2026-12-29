/**
 * Single source of truth for the color-theme catalog.
 *
 * The CSS variables themselves live in `src/app/globals.css` under
 * `html[data-theme="..."]` blocks — that file is the one we paste
 * theme tokens into. This module only carries the metadata the UI
 * (settings picker, no-flash boot script) needs.
 *
 * The three accents are the Urban Growlyst "house inks": colours
 * lifted straight from the public website palette. Adding another is
 * a two-step change:
 *   1. Append the new `html[data-theme="<id>"]` block in globals.css
 *      with every token from an existing theme (tomato is the shape
 *      reference).
 *   2. Add an entry below. The order here drives the picker grid.
 */

export const THEME_IDS = ["tomato", "forest", "marigold"] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export const DEFAULT_THEME: ThemeId = "tomato";

export const STORAGE_KEY = "urbangrowlyst.theme";

/**
 * MODE — the light/dark dimension, orthogonal to the accent theme.
 *
 * The CSS variables live in `src/app/globals.css` under
 * `html[data-mode="..."]` blocks (neutral surfaces only). Applied
 * at runtime via `document.documentElement.dataset.mode`. Light is
 * the "Paper" mode that matches the public website and is the
 * default; dark is the optional "Night press" for late shifts.
 *
 * Persisted under its own localStorage key so it composes freely
 * with the accent choice (you can run Tomato-night or Forest-paper).
 */
export const MODES = ["light", "dark"] as const;

export type Mode = (typeof MODES)[number];

export const DEFAULT_MODE: Mode = "light";

export const MODE_STORAGE_KEY = "urbangrowlyst.mode";

export function isMode(value: unknown): value is Mode {
  return (
    typeof value === "string" && (MODES as ReadonlyArray<string>).includes(value)
  );
}

export interface ThemeMeta {
  id: ThemeId;
  name: string;
  tagline: string;
  /**
   * Static swatch color for the picker chip. Hard-coded so the boot
   * script / picker cards don't need a getComputedStyle round trip
   * before the page settles. Must mirror `--primary` of the same
   * theme in globals.css.
   */
  swatch: string;
}

export const THEMES: ReadonlyArray<ThemeMeta> = [
  {
    id: "tomato",
    name: "House tomato",
    tagline:
      "Signboard red — the default Urban Growlyst ink, straight off the shopfront.",
    swatch: "#c54125",
  },
  {
    id: "forest",
    name: "Forest green",
    tagline: "Deep garden green for a calmer, grounded counter.",
    swatch: "#1f513c",
  },
  {
    id: "marigold",
    name: "Marigold",
    tagline: "Sunny market-stall gold for a brighter till.",
    swatch: "#e8ac3a",
  },
];

export function isThemeId(value: unknown): value is ThemeId {
  return (
    typeof value === "string" &&
    (THEME_IDS as ReadonlyArray<string>).includes(value)
  );
}
