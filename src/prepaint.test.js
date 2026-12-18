const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { THEMES, THEME_IDS, DEFAULT_THEME } = require('./data/themes');
const { STORAGE_KEY } = require('./ThemeContext');
const { SHIPPED_LANGUAGE_CODES, DEFAULT_LANGUAGE, dirFor } = require('./i18n/languages');
const { STORAGE_KEY: LANG_KEY } = require('./i18n');
const { resolveLanguage } = require('./i18n/resolve');

const html = fs.readFileSync(path.resolve(__dirname, '../public/index.html'), 'utf8');
const head = html.slice(0, html.indexOf('</head>'));

// The inline script body, lifted out of its <script> tag so it can be run
// for real (via vm) instead of only pattern-matched. This is what lets the
// behavioural tests below catch a divergence from resolveLanguage() that no
// amount of string matching would notice — see Finding 1/2 of the round-1
// review: a throwing localStorage read used to skip negotiation entirely.
const scriptStart = html.lastIndexOf('<script>', html.indexOf('var langs'));
const scriptEnd = html.indexOf('</script>', scriptStart);
const prepaintScriptBody = html.slice(scriptStart + '<script>'.length, scriptEnd);

/**
 * Executes the real inline script in a sandboxed global, with stand-ins for
 * the browser APIs it touches, and returns the `lang`/`dir` attributes it
 * ended up setting on <html>. Runs the actual theme half too (harmless,
 * unobserved here) since both live in the same IIFE.
 */
function runPrepaintScript({ search = '', storedLang = null, storageThrows = false, languages = [] } = {}) {
  const attrs = {};
  const documentElement = {
    style: {},
    setAttribute(name, value) {
      attrs[name] = value;
    },
  };
  const sandbox = {
    window: { location: { search } },
    document: { documentElement },
    navigator: { languages, language: languages[0] || '' },
    localStorage: {
      getItem(key) {
        if (storageThrows) throw new Error('storage disabled (private mode)');
        if (key === LANG_KEY) return storedLang;
        return null;
      },
    },
    URLSearchParams,
  };
  vm.createContext(sandbox);
  vm.runInContext(prepaintScriptBody, sandbox);
  return attrs;
}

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

  // "Every language code" used to mean the full registry. Now it means every
  // SHIPPED code, exactly — an unshipped code appearing here would make the
  // script stamp lang="xx" on the document for a language with no locale
  // file, and a shipped code missing here would flash English/ltr before
  // React corrects it on mount. Parsed and compared as a set (not a
  // substring scan) so it fails in both directions if the two drift.
  test('knows exactly the shipped language codes, no more and no less', () => {
    const match = /var langs = \[([^\]]*)\]/.exec(head);
    expect(match).not.toBeNull();
    const scriptCodes = match[1]
      .split(',')
      .map((entry) => entry.trim().replace(/['"]/g, ''))
      .filter(Boolean);
    expect([...scriptCodes].sort()).toEqual([...SHIPPED_LANGUAGE_CODES].sort());
  });

  // hreflang tells crawlers a translated page exists at that URL. Advertising
  // one for a language with no locale file is actively harmful SEO: the page
  // just renders English under a false promise. x-default is excluded since
  // it names a fallback, not a language.
  test('hreflang advertises exactly the shipped languages to crawlers', () => {
    const hreflangCodes = [...head.matchAll(/hreflang="([^"]+)"/g)]
      .map((entryMatch) => entryMatch[1])
      .filter((code) => code !== 'x-default');
    expect([...hreflangCodes].sort()).toEqual([...SHIPPED_LANGUAGE_CODES].sort());
  });

  test('uses the same storage key and default as the provider', () => {
    expect(head).toContain(LANG_KEY);
    expect(head).toContain(`'${DEFAULT_LANGUAGE}'`);
  });

  test('reads the URL param before storage', () => {
    // Anchored on the actual reads (`.get('lang')` / `.getItem('ht-lang')`),
    // not the bare word "lang" — that also matches inside "langs" at the top
    // of the block and would pass regardless of the order below it.
    const urlRead = head.indexOf("get('lang')");
    const storageRead = head.indexOf(`getItem('${LANG_KEY}')`);
    expect(urlRead).toBeGreaterThan(-1);
    expect(storageRead).toBeGreaterThan(-1);
    expect(urlRead).toBeLessThan(storageRead);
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

describe('pre-paint language script behaviour', () => {
  // Runs the real inline script (not a string match) and checks it agrees
  // with resolveLanguage() for the same inputs. Registry drift is covered
  // above; this is what would have caught Finding 1 — a throwing storage
  // read that silently skipped browser-language negotiation.
  const cases = [
    { name: '?lang=fr', search: '?lang=fr' },
    { name: '?lang=zh-Hans', search: '?lang=zh-Hans' },
    { name: "no param, stored 'ja'", storedLang: 'ja' },
    { name: "no param, no storage, navigator.languages = ['fr-CA']", languages: ['fr-CA'] },
    { name: "navigator.languages = ['zh-TW']", languages: ['zh-TW'] },
    { name: "navigator.languages = ['FR-fr']", languages: ['FR-fr'] },
    { name: "navigator.languages = ['kl','it']", languages: ['kl', 'it'] },
    { name: "navigator.languages = ['en-ZA']", languages: ['en-ZA'] },
    { name: 'nothing at all', languages: [] },
  ];

  test.each(cases)('agrees with resolveLanguage() when $name', ({ search = '', storedLang = null, languages = [] }) => {
    const expected = resolveLanguage({ search, stored: storedLang, languages });
    const attrs = runPrepaintScript({ search, storedLang, languages });
    expect(attrs.lang).toBe(expected);
    expect(attrs.dir).toBe(dirFor(expected));
  });

  // Finding 1 regression test: a storage read that throws (private-mode
  // Safari) must only skip the storage step, not the negotiation after it.
  // resolveLanguage() never sees this failure — readStored() (src/storage.js)
  // swallows it and returns null, so negotiation always runs downstream.
  // The inline script must behave the same way, or an Arabic reader in
  // private mode gets 'en'/ltr instead of 'ar'/rtl: exactly the flash this
  // task exists to prevent, for the one group the try/catch was meant to
  // protect.
  test('falls through to browser negotiation when storage throws', () => {
    const expected = resolveLanguage({ search: '', stored: null, languages: ['ar'] });
    const attrs = runPrepaintScript({ storageThrows: true, languages: ['ar'] });
    expect(attrs.lang).toBe(expected);
    expect(attrs.dir).toBe(dirFor(expected));
  });
});

describe('pre-paint layout script', () => {
  const { LAYOUT_IDS, DEFAULT_LAYOUT } = require('./data/themes');
  const { LAYOUT_STORAGE_KEY, resolveLayout } = require('./ThemeContext');

  const run = ({ search = '', stored = null } = {}) => {
    const attrs = {};
    const sandbox = {
      window: { location: { search } },
      document: { documentElement: { style: {}, setAttribute: (n, v) => { attrs[n] = v; } } },
      navigator: { languages: [], language: '' },
      localStorage: { getItem: (key) => (key === LAYOUT_STORAGE_KEY ? stored : null) },
      URLSearchParams,
    };
    vm.createContext(sandbox);
    vm.runInContext(prepaintScriptBody, sandbox);
    return attrs;
  };

  test('knows exactly the layout ids', () => {
    const match = /var layouts = \[([^\]]*)\]/.exec(head);
    expect(match).not.toBeNull();
    const ids = match[1].split(',').map((e) => e.trim().replace(/['"]/g, '')).filter(Boolean);
    expect(ids).toEqual(LAYOUT_IDS);
    expect(head).toContain(`'${DEFAULT_LAYOUT}'`);
  });

  test.each([
    ['?layout=bento', null],
    ['', 'split'],
    ['?layout=zine', 'cinematic'],
    ['', 'console'],
    ['', null],
  ])('agrees with resolveLayout() for search %p, stored %p', (search, stored) => {
    expect(run({ search, stored })['data-layout']).toBe(resolveLayout({ search, stored }));
  });
});
