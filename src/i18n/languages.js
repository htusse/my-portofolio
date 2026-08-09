/**
 * Every language the site speaks.
 *
 * `code` is what appears in `?lang=` and in the locale filename, so it is
 * load-bearing and must not change once a locale file exists. Names are given
 * in the language itself — a reader looking for their own language scans for
 * "Français", not "French".
 */

export const LANGUAGES = [
  { code: 'en',      nativeName: 'English',     englishName: 'English',              dir: 'ltr' },
  { code: 'fr',      nativeName: 'Français',    englishName: 'French',               dir: 'ltr' },
  { code: 'es',      nativeName: 'Español',     englishName: 'Spanish',              dir: 'ltr' },
  { code: 'pt',      nativeName: 'Português',   englishName: 'Portuguese',           dir: 'ltr' },
  { code: 'de',      nativeName: 'Deutsch',     englishName: 'German',               dir: 'ltr' },
  { code: 'nl',      nativeName: 'Nederlands',  englishName: 'Dutch',                dir: 'ltr' },
  { code: 'it',      nativeName: 'Italiano',    englishName: 'Italian',              dir: 'ltr' },
  { code: 'zh-Hans', nativeName: '中文（简体）', englishName: 'Chinese (Simplified)', dir: 'ltr' },
  { code: 'ja',      nativeName: '日本語',       englishName: 'Japanese',             dir: 'ltr' },
  { code: 'hi',      nativeName: 'हिन्दी',         englishName: 'Hindi',                dir: 'ltr' },
  { code: 'ar',      nativeName: 'العربية',       englishName: 'Arabic',               dir: 'rtl' },
  { code: 'af',      nativeName: 'Afrikaans',   englishName: 'Afrikaans',            dir: 'ltr' },
  { code: 'zu',      nativeName: 'isiZulu',     englishName: 'Zulu',                 dir: 'ltr' },
];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

export const DEFAULT_LANGUAGE = 'en';

export function isLanguageCode(value) {
  return typeof value === 'string' && LANGUAGE_CODES.includes(value);
}

export function languageByCode(code) {
  return LANGUAGES.find((language) => language.code === code);
}

export function dirFor(code) {
  return languageByCode(code)?.dir || 'ltr';
}
