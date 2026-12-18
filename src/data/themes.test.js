import {
  THEMES,
  THEME_IDS,
  DEFAULT_THEME,
  isThemeId,
  themeById,
  nextThemeId,
  LAYOUTS,
  LAYOUT_IDS,
  DEFAULT_LAYOUT,
  isLayoutId,
  layoutById,
} from './themes';

describe('colour descriptors', () => {
  test('there are four, in cycle order; the default is one of them', () => {
    expect(THEME_IDS).toEqual(['savanna', 'baobab', 'indigo', 'ember']);
    expect(DEFAULT_THEME).toBe('ember');
    expect(THEMES).toHaveLength(4);
  });

  test('every colour is fully described', () => {
    THEMES.forEach((theme) => {
      expect(theme.group).toBe('colour');
      expect(typeof theme.label).toBe('string');
      expect(theme.label.length).toBeGreaterThan(0);
      expect(typeof theme.hint).toBe('string');
      expect(theme.hint.length).toBeGreaterThan(0);
      expect(['light', 'dark']).toContain(theme.scheme);
      // ground, accent, ink — the three chips the switcher renders
      expect(theme.swatch).toHaveLength(3);
      theme.swatch.forEach((c) => expect(c).toMatch(/^#[0-9a-f]{6}$/));
    });
  });

  test('labels, hints and swatches are unique, so two rows never look alike', () => {
    expect(new Set(THEMES.map((t) => t.label)).size).toBe(THEMES.length);
    expect(new Set(THEMES.map((t) => t.hint)).size).toBe(THEMES.length);
    expect(new Set(THEMES.map((t) => t.swatch[0])).size).toBe(THEMES.length);
  });

  test('isThemeId accepts only the four colours', () => {
    expect(isThemeId('indigo')).toBe(true);
    ['clay', 'kente', 'index', 'console', 'Terminal', null, undefined, ''].forEach((value) =>
      expect(isThemeId(value)).toBe(false)
    );
  });

  test('themeById falls back to the default rather than returning undefined', () => {
    expect(themeById('baobab').id).toBe('baobab');
    expect(themeById('clay').id).toBe(DEFAULT_THEME);
  });

  test('nextThemeId cycles and wraps', () => {
    expect(nextThemeId('savanna')).toBe('baobab');
    expect(nextThemeId('ember')).toBe('savanna');
  });

  test('nextThemeId lands on the default when the current id is unknown', () => {
    // A stale ?theme= value must not wedge the shortcut.
    expect(nextThemeId('nonsense')).toBe(DEFAULT_THEME);
    expect(nextThemeId(undefined)).toBe(DEFAULT_THEME);
  });
});

describe('layout descriptors', () => {
  test('five layouts; Split screen is the default', () => {
    expect(LAYOUT_IDS).toEqual(['classic', 'bento', 'split', 'cinematic', 'editorial']);
    expect(DEFAULT_LAYOUT).toBe('split');
  });

  test('every layout has a label, a hint and a glyph', () => {
    LAYOUTS.forEach((layout) => {
      expect(layout.label.length).toBeGreaterThan(0);
      expect(layout.hint.length).toBeGreaterThan(0);
      expect(typeof layout.glyph).toBe('string');
    });
  });

  test('layout and colour ids never collide, so the URL can carry both', () => {
    LAYOUT_IDS.forEach((id) => expect(isThemeId(id)).toBe(false));
    THEME_IDS.forEach((id) => expect(isLayoutId(id)).toBe(false));
  });

  test('layoutById falls back to the default', () => {
    expect(layoutById('bento').id).toBe('bento');
    expect(layoutById('zine').id).toBe('split');
  });
});
