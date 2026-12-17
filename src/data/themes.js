/**
 * The ten visual modes.
 *
 * This file is metadata only — labels, and the three chips the switcher paints.
 * The actual palettes live in `src/theme.css`, keyed by the same ids. If you add
 * a theme here you must add a matching `[data-theme="<id>"]` block there, and
 * `src/theme.test.js` will fail until you do.
 *
 * `group` splits the switcher menu. The first six vary colour and texture over
 * one shared arrangement; the last four also change layout.
 */

export const THEMES = [
  {
    id: 'savanna',
    label: 'Savanna',
    hint: 'Ink on warm sand',
    scheme: 'light',
    group: 'colour',
    swatch: ['#f4e9d8', '#a8431f', '#2a1d14'],
  },
  {
    id: 'baobab',
    label: 'Baobab',
    hint: 'Deep forest, soft gold',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#10231b', '#e5a823', '#f1f5e9'],
  },
  {
    id: 'indigo',
    label: 'Indigo',
    hint: 'Adire-dyed blues, gold thread',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#141b3d', '#f0b638', '#eef1fb'],
  },
  {
    id: 'ember',
    label: 'Ember',
    hint: 'Earth at night, ochre light',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#17110d', '#e9ad2c', '#fbf5ea'],
  },
  {
    id: 'clay',
    label: 'Clay',
    hint: 'Terracotta ground, pale gold',
    scheme: 'dark',
    group: 'colour',
    swatch: ['#8f3519', '#f4d58a', '#fbf5ea'],
  },
  {
    id: 'kente',
    label: 'Kente',
    hint: 'Bold gold, hard contrast',
    scheme: 'light',
    group: 'colour',
    swatch: ['#e5a823', '#6b250c', '#17110d'],
  },
  {
    id: 'index',
    label: 'Index',
    hint: 'A dense directory, no images',
    scheme: 'light',
    group: 'layout',
    swatch: ['#ffffff', '#c8102e', '#0a0a0a'],
  },
  {
    id: 'gallery',
    label: 'Gallery',
    hint: 'Images first, text as caption',
    scheme: 'light',
    group: 'layout',
    swatch: ['#efeeec', '#2f5d50', '#1a1a18'],
  },
  {
    id: 'zine',
    label: 'Zine',
    hint: 'One narrow column, big type',
    scheme: 'light',
    group: 'layout',
    swatch: ['#faf6f0', '#7a2f52', '#1a1512'],
  },
  {
    id: 'console',
    label: 'Console',
    hint: 'Four columns, mono, dense',
    scheme: 'dark',
    group: 'layout',
    swatch: ['#12161a', '#ffb340', '#dfe5ec'],
  },
];

export const THEME_IDS = THEMES.map((theme) => theme.id);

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
