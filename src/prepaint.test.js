const fs = require('fs');
const path = require('path');
const { THEMES, THEME_IDS, DEFAULT_THEME } = require('./data/themes');
const { STORAGE_KEY } = require('./ThemeContext');
const { LANGUAGE_CODES, DEFAULT_LANGUAGE } = require('./i18n/languages');
const { STORAGE_KEY: LANG_KEY } = require('./i18n');

const html = fs.readFileSync(path.resolve(__dirname, '../public/index.html'), 'utf8');
const head = html.slice(0, html.indexOf('</head>'));

describe('pre-paint theme script', () => {
  test('runs in <head>, before the bundle', () => {
    // Anywhere later and the page has already painted the default theme.
    expect(head).toContain('data-theme');
  });

  test('knows every theme id', () => {
    // A theme added to themes.js but not here would be rejected on first paint
    // and flash the default before React corrected it.
    const missing = THEME_IDS.filter((id) => !head.includes(`'${id}'`));
    expect(missing).toEqual([]);
  });

  test('uses the same storage key and default as ThemeContext', () => {
    expect(head).toContain(STORAGE_KEY);
    expect(head).toContain(`'${DEFAULT_THEME}'`);
  });

  test('reads the URL param as well as storage, in that order', () => {
    const url = head.indexOf('location.search');
    const stored = head.indexOf(STORAGE_KEY);
    expect(url).toBeGreaterThan(-1);
    expect(url).toBeLessThan(stored);
  });

  test("its dark map agrees with every theme's scheme field", () => {
    // A theme whose `scheme` says dark but that this map omits (or the
    // reverse) flashes the wrong color-scheme on first paint, before React
    // has a chance to correct it.
    const match = /var dark = \{([^}]*)\}/.exec(head);
    expect(match).not.toBeNull();
    const darkIds = new Set(
      match[1]
        .split(',')
        .map((entry) => entry.split(':')[0].trim())
        .filter(Boolean)
    );

    const mismatched = THEMES.filter(
      (theme) => darkIds.has(theme.id) !== (theme.scheme === 'dark')
    ).map((theme) => `${theme.id} (scheme: ${theme.scheme}, in dark map: ${darkIds.has(theme.id)})`);
    expect(mismatched).toEqual([]);
  });
});

describe('pre-paint language script', () => {
  test('sets dir in <head>, before the bundle', () => {
    // Anywhere later and an Arabic reader watches the layout flip.
    expect(head).toContain('dir');
  });

  test('knows every language code', () => {
    const missing = LANGUAGE_CODES
      .filter((code) => code !== DEFAULT_LANGUAGE)
      .filter((code) => !head.includes(`'${code}'`));
    expect(missing).toEqual([]);
  });

  test('uses the same storage key and default as the provider', () => {
    expect(head).toContain(LANG_KEY);
    expect(head).toContain(`'${DEFAULT_LANGUAGE}'`);
  });

  test('reads the URL param before storage', () => {
    const script = head.slice(head.indexOf('var langs'));
    expect(script.indexOf('lang')).toBeLessThan(script.indexOf(LANG_KEY));
  });

  test('its rtl list agrees with the language registry', () => {
    const match = /var rtl = \{([^}]*)\}/.exec(head);
    expect(match).not.toBeNull();
    const rtlCodes = new Set(
      match[1].split(',').map((entry) => entry.split(':')[0].trim().replace(/['"]/g, '')).filter(Boolean)
    );
    const { LANGUAGES } = require('./i18n/languages');
    const mismatched = LANGUAGES
      .filter((language) => rtlCodes.has(language.code) !== (language.dir === 'rtl'))
      .map((language) => `${language.code} (dir: ${language.dir}, in rtl map: ${rtlCodes.has(language.code)})`);
    expect(mismatched).toEqual([]);
  });
});
