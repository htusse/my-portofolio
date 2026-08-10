import {
  THEMES,
  THEME_IDS,
  DEFAULT_THEME,
  isThemeId,
  themeById,
  nextThemeId,
} from './themes';

describe('theme descriptors', () => {
  test('there are ten, in cycle order; the default is one of them', () => {
    expect(THEME_IDS).toEqual([
      'paper', 'ink', 'midnight', 'blueprint', 'terminal', 'solar',
      'index', 'gallery', 'zine', 'console',
    ]);
    expect(DEFAULT_THEME).toBe('blueprint');
    expect(THEMES).toHaveLength(10);
  });

  test('every theme belongs to a group, and both groups are used', () => {
    THEMES.forEach((theme) => {
      expect(['colour', 'layout']).toContain(theme.group);
    });
    const colour = THEMES.filter((t) => t.group === 'colour');
    const layout = THEMES.filter((t) => t.group === 'layout');
    expect(colour).toHaveLength(6);
    expect(layout).toHaveLength(4);
    // The six original modes share one arrangement; the four new ones are the
    // whole point of the second group.
    expect(layout.map((t) => t.id)).toEqual(['index', 'gallery', 'zine', 'console']);
  });

  test('every theme is fully described', () => {
    THEMES.forEach((theme) => {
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

  test('labels and swatches are unique, so two rows never look alike', () => {
    expect(new Set(THEMES.map((t) => t.label)).size).toBe(10);
    expect(new Set(THEMES.map((t) => t.swatch[0])).size).toBe(10);
  });

  test('isThemeId rejects anything that is not one of the ten', () => {
    expect(isThemeId('terminal')).toBe(true);
    expect(isThemeId('Terminal')).toBe(false);
    expect(isThemeId('dracula')).toBe(false);
    expect(isThemeId(null)).toBe(false);
    expect(isThemeId(undefined)).toBe(false);
    expect(isThemeId('')).toBe(false);
  });

  test('themeById falls back to the default rather than returning undefined', () => {
    expect(themeById('solar').id).toBe('solar');
    expect(themeById('nonsense').id).toBe(DEFAULT_THEME);
  });

  test('nextThemeId cycles and wraps', () => {
    expect(nextThemeId('paper')).toBe('ink');
    expect(nextThemeId('console')).toBe('paper');
  });

  test('nextThemeId lands on the default when the current id is unknown', () => {
    // A stale ?theme= value must not wedge the shortcut.
    expect(nextThemeId('nonsense')).toBe(DEFAULT_THEME);
    expect(nextThemeId(undefined)).toBe(DEFAULT_THEME);
  });
});
