/**
 * Appearance is two independent choices: a colour and a layout.
 *
 * Colours (THEMES) set `data-theme` on <html>; their palettes live in
 * `src/theme.css`, keyed by the same ids, and `src/theme.test.js` fails if the
 * two drift. Layouts (LAYOUTS) set `data-layout`; their arrangements live in
 * `src/layouts.css`. Any colour works with any layout.
 *
 * This file is metadata only — labels, hints, and the chips or glyph the
 * switcher paints.
 */

export const THEMES = [
  {
    id: 'savanna',
    label: 'Savanna',
    hint: 'Ink on warm sand',
    scheme: 'light',
    group: 'colour',
    swatch: ['#f4e9d8', '#2b7455', '#2a1d14'],
  },
  {
    id: 'baobab',
    label: 'Baobab',
    hint: 'Deep forest, soft gold',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#10231b', '#6fcf97', '#f1f5e9'],
  },
  {
    id: 'indigo',
    label: 'Indigo',
    hint: 'Adire-dyed blues, gold thread',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#141b3d', '#9db4ff', '#eef1fb'],
  },
  {
    id: 'ember',
    label: 'Ember',
    hint: 'Earth at night, ochre light',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#17110d', '#e5a823', '#fbf5ea'],
  },
];

export const THEME_IDS = THEMES.map((theme) => theme.id);

// Layouts. `classic` is the arrangement the site was designed around; the
// others rearrange the same sections. `glyph` names the little diagram the
// switcher draws for each (see ThemeSwitcher.js).
export const LAYOUTS = [
  { id: 'classic', label: 'Classic', hint: 'Sections stacked, cards in rows', glyph: 'classic' },
  { id: 'bento', label: 'Bento', hint: 'Everything on one grid of tiles', glyph: 'bento' },
  { id: 'split', label: 'Split screen', hint: 'You on the left, the work scrolls right', glyph: 'split' },
  { id: 'cinematic', label: 'Cinematic', hint: 'Full-screen chapters, work on a reel', glyph: 'cinematic' },
  { id: 'editorial', label: 'Editorial', hint: 'Magazine pages, big type, numbered', glyph: 'editorial' },
];

export const LAYOUT_IDS = LAYOUTS.map((layout) => layout.id);

export const DEFAULT_LAYOUT = 'classic';

export function isLayoutId(value) {
  return typeof value === 'string' && LAYOUT_IDS.includes(value);
}

export function layoutById(id) {
  return LAYOUTS.find((layout) => layout.id === id)
    || LAYOUTS.find((layout) => layout.id === DEFAULT_LAYOUT);
}

export const DEFAULT_THEME = 'ember';

export function isThemeId(value) {
  return typeof value === 'string' && THEME_IDS.includes(value);
}

export function themeById(id) {
  // Fall back to DEFAULT_THEME, not array position — the two aren't the same
  // theme once the default isn't the first entry in THEMES.
  return THEMES.find((theme) => theme.id === id)
    || THEMES.find((theme) => theme.id === DEFAULT_THEME);
}

// Used by Shift+T. An unknown id lands on the default rather than throwing,
// so a stale ?theme= value in the URL cannot wedge the shortcut. Handled
// explicitly rather than via the indexOf(-1) + 1 = 0 trick, which only landed
// on the default back when it also happened to be THEME_IDS[0].
export function nextThemeId(id) {
  const index = THEME_IDS.indexOf(id);
  if (index === -1) return DEFAULT_THEME;
  return THEME_IDS[(index + 1) % THEME_IDS.length];
}
