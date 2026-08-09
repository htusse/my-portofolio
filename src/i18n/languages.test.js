import {
  LANGUAGES, LANGUAGE_CODES, DEFAULT_LANGUAGE,
  isLanguageCode, languageByCode, dirFor,
} from './languages';

describe('language registry', () => {
  test('ships English plus twelve translations', () => {
    expect(LANGUAGES).toHaveLength(13);
    expect(LANGUAGE_CODES).toContain(DEFAULT_LANGUAGE);
  });

  test('every entry is complete and codes are unique', () => {
    LANGUAGES.forEach((lang) => {
      expect(lang.code).toMatch(/^[a-z]{2}(-[A-Za-z]+)?$/);
      expect(lang.nativeName.length).toBeGreaterThan(0);
      expect(lang.englishName.length).toBeGreaterThan(0);
      expect(['ltr', 'rtl']).toContain(lang.dir);
    });
    expect(new Set(LANGUAGE_CODES).size).toBe(LANGUAGE_CODES.length);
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
