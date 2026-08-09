const fs = require('fs');
const path = require('path');
const { THEME_IDS, DEFAULT_THEME } = require('./data/themes');
const { STORAGE_KEY } = require('./ThemeContext');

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
});
