import { resolveLanguage } from './resolve';

describe('resolveLanguage', () => {
  test('a ?lang= link wins over a saved choice', () => {
    expect(resolveLanguage({ search: '?lang=fr', stored: 'en' })).toBe('fr');
    expect(resolveLanguage({ search: '?lang=en', stored: 'fr' })).toBe('en');
  });

  test('a saved choice is used when the link has none', () => {
    expect(resolveLanguage({ search: '', stored: 'fr' })).toBe('fr');
  });

  test('otherwise English, whatever the browser is set to', () => {
    expect(resolveLanguage({ search: '', stored: null })).toBe('en');
    expect(resolveLanguage()).toBe('en');
    // A French browser no longer switches the site on its own.
    expect(resolveLanguage({ search: '', stored: null, languages: ['fr-FR', 'fr'] })).toBe('en');
  });

  test('unshipped or malformed codes fall back to English', () => {
    expect(resolveLanguage({ search: '?lang=ja', stored: null })).toBe('en');
    expect(resolveLanguage({ search: '?lang=', stored: 'xx' })).toBe('en');
    expect(resolveLanguage({ search: '', stored: 'ar' })).toBe('en');
  });
});
