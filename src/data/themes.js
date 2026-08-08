/**
 * The six visual modes.
 *
 * This file is metadata only — labels, and the three chips the switcher paints.
 * The actual palettes live in `src/theme.css`, keyed by the same ids. If you add
 * a theme here you must add a matching `[data-theme="<id>"]` block there, and
 * `src/theme.test.js` will fail until you do.
 */

export const THEMES = [
  {
    id: 'paper',
    label: 'Paper',
    hint: 'Ink on warm paper',
    scheme: 'light',
    swatch: ['#fbfaf7', '#0e6e4e', '#12140f'],
  },
  {
    id: 'ink',
    label: 'Ink',
    hint: 'The same page, at night',
    scheme: 'dark',
    swatch: ['#101210', '#5fd39b', '#f2f1ea'],
  },
  {
    id: 'midnight',
    label: 'Midnight',
    hint: 'Neutral greys, softer edges',
    scheme: 'dark',
    swatch: ['#0e0f11', '#8ab4ff', '#e8eaed'],
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    hint: 'Drafting cyan on navy',
    scheme: 'dark',
    swatch: ['#0b1a2e', '#7cc4ff', '#e4eefc'],
  },
  {
    id: 'terminal',
    label: 'Terminal',
    hint: 'Phosphor on black',
    scheme: 'dark',
    swatch: ['#080a08', '#4ade80', '#c8f5d2'],
  },
  {
    id: 'solar',
    label: 'Solar',
    hint: 'Hard shadows, warm light',
    scheme: 'light',
    swatch: ['#fff6e6', '#a8500a', '#1c1408'],
  },
];

export const THEME_IDS = THEMES.map((theme) => theme.id);

export const DEFAULT_THEME = 'paper';

export function isThemeId(value) {
  return typeof value === 'string' && THEME_IDS.includes(value);
}

export function themeById(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES[0];
}

// Used by Shift+T. An unknown id lands on the default rather than throwing
// (indexOf gives -1, so the cycle restarts), so a stale ?theme= value in the
// URL cannot wedge the shortcut.
export function nextThemeId(id) {
  const index = THEME_IDS.indexOf(id);
  return THEME_IDS[(index + 1) % THEME_IDS.length];
}
