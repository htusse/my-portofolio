import { resolveLanguage, negotiate } from './resolve';

describe('resolveLanguage', () => {
  test('prefers the URL param', () => {
    expect(resolveLanguage({ search: '?lang=fr', stored: 'en', languages: ['fr'] })).toBe('fr');
    // Still true when the URL disagrees with both other sources.
    expect(resolveLanguage({ search: '?lang=en', stored: 'fr', languages: ['fr'] })).toBe('en');
  });

  test('falls back to storage before the browser', () => {
    expect(resolveLanguage({ search: '', stored: 'fr', languages: ['de'] })).toBe('fr');
  });

  test('falls back to the browser before English', () => {
    expect(resolveLanguage({ search: '', stored: null, languages: ['fr'] })).toBe('fr');
  });

  test('falls back to English when nothing matches', () => {
    expect(resolveLanguage({ search: '', stored: null, languages: ['kl'] })).toBe('en');
    expect(resolveLanguage()).toBe('en');
  });

  test('ignores an unknown value rather than throwing', () => {
    expect(resolveLanguage({ search: '?lang=klingon', stored: 'fr' })).toBe('fr');
    expect(resolveLanguage({ search: '', stored: 'nonsense' })).toBe('en');
  });

  test('matches a regional browser tag on its base subtag, end to end', () => {
    expect(resolveLanguage({ languages: ['fr-CA'] })).toBe('fr');
  });

  // 'ja' is a real, well-formed code in the registry (src/i18n/languages.js)
  // — just not a shipped one yet, since no locale file exists for it.
  // Honoring it from any of the three sources would stamp lang="ja" on the
  // document over English content: wrong for screen readers and font
  // selection, and exactly the bug this module exists to prevent.
  test('never resolves to a registered-but-unshipped language, from any source', () => {
    expect(resolveLanguage({ search: '?lang=ja' })).toBe('en');
    expect(resolveLanguage({ stored: 'ja' })).toBe('en');
    expect(resolveLanguage({ languages: ['ja'] })).toBe('en');
  });
});

describe('negotiate (browser-language matching algorithm)', () => {
  // The algorithm — base-subtag matching, zh aliasing, case-insensitivity,
  // first-supported-wins — takes its candidate code list as a parameter so
  // it stays fully exercisable on its own terms. Some of these cases (e.g.
  // "first supported wins") need more than the two languages currently
  // shipped to mean anything, so this describe block injects a wider list
  // rather than relying on SHIPPED_LANGUAGE_CODES creeping past two entries.
  const CODES = ['en', 'fr', 'es', 'pt', 'it', 'zh-Hans'];

  test('matches a regional tag on its base subtag', () => {
    expect(negotiate(['fr-CA'], CODES)).toBe('fr');
    expect(negotiate(['pt-BR'], CODES)).toBe('pt');
    expect(negotiate(['en-ZA'], CODES)).toBe('en');
  });

  test('maps the Chinese variants onto the one script we ship', () => {
    expect(negotiate(['zh-CN'], CODES)).toBe('zh-Hans');
    expect(negotiate(['zh'], CODES)).toBe('zh-Hans');
    // Traditional is not shipped; Simplified is the closest thing we have.
    expect(negotiate(['zh-TW'], CODES)).toBe('zh-Hans');
  });

  test('takes the first candidate language that is supported', () => {
    expect(negotiate(['kl', 'xx', 'it', 'fr'], CODES)).toBe('it');
  });

  test('is case-insensitive about what the browser reports', () => {
    expect(negotiate(['FR-fr'], CODES)).toBe('fr');
  });

  test('returns null when no candidate matches', () => {
    expect(negotiate(['kl'], CODES)).toBeNull();
  });

  test('defaults to the shipped set when no code list is given', () => {
    expect(negotiate(['fr'])).toBe('fr');
    // 'ja' would match against the full registry, but it is not shipped —
    // the default parameter must reflect that, not the whole language list.
    expect(negotiate(['ja'])).toBeNull();
  });
});
