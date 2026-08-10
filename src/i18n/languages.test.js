import {
  LANGUAGES, LANGUAGE_CODES, SHIPPED_LANGUAGES, SHIPPED_LANGUAGE_CODES, DEFAULT_LANGUAGE,
  isLanguageCode, isShippedLanguageCode, languageByCode, dirFor,
} from './languages';

describe('language registry', () => {
  test('registers thirteen languages, English plus twelve reserved translations', () => {
    expect(LANGUAGES).toHaveLength(13);
    expect(LANGUAGE_CODES).toContain(DEFAULT_LANGUAGE);
  });

  test('every entry is complete and codes are unique', () => {
    LANGUAGES.forEach((lang) => {
      expect(lang.code).toMatch(/^[a-z]{2}(-[A-Za-z]+)?$/);
      expect(lang.nativeName.length).toBeGreaterThan(0);
      expect(lang.englishName.length).toBeGreaterThan(0);
      expect(['ltr', 'rtl']).toContain(lang.dir);
      expect(typeof lang.shipped).toBe('boolean');
    });
    expect(new Set(LANGUAGE_CODES).size).toBe(LANGUAGE_CODES.length);
  });

  // The current state of the flag: only what actually has a locale file
  // (src/i18n/locales/*.json) may be shipped. locales.test.js is what ties
  // this to the files on disk; this just pins today's expected set so a
  // stray flag flip is caught here too.
  test('ships only English and French today', () => {
    expect(SHIPPED_LANGUAGE_CODES.slice().sort()).toEqual(['en', 'fr']);
    expect(SHIPPED_LANGUAGES.every((language) => language.shipped)).toBe(true);
    expect(DEFAULT_LANGUAGE).toBe('en');
  });

  test('isShippedLanguageCode is strictly narrower than isLanguageCode', () => {
    expect(isShippedLanguageCode('fr')).toBe(true);
    expect(isLanguageCode('fr')).toBe(true);

    // 'ja' is a real registry entry — isLanguageCode still recognizes it —
    // but it has no locale file, so it must not be treated as shippable.
    expect(isLanguageCode('ja')).toBe(true);
    expect(isShippedLanguageCode('ja')).toBe(false);

    expect(isShippedLanguageCode('klingon')).toBe(false);
    expect(isShippedLanguageCode(null)).toBe(false);
  });

  test('Arabic is the only right-to-left language', () => {
    const rtl = LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code);
    expect(rtl).toEqual(['ar']);
  });

  test('recognises a known code and rejects anything else', () => {
    expect(isLanguageCode('fr')).toBe(true);
    expect(isLanguageCode('zh-Hans')).toBe(true);
    expect(isLanguageCode('klingon')).toBe(false);
    expect(isLanguageCode(null)).toBe(false);
    expect(isLanguageCode(undefined)).toBe(false);
  });

  test('looks up a language and its direction', () => {
    expect(languageByCode('ja').nativeName).toBe('日本語');
    expect(languageByCode('nope')).toBeUndefined();
    expect(dirFor('ar')).toBe('rtl');
    expect(dirFor('fr')).toBe('ltr');
    expect(dirFor('nope')).toBe('ltr');
  });
});
