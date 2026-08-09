import { resolveLanguage } from './resolve';

describe('resolveLanguage', () => {
  test('prefers the URL param', () => {
    expect(resolveLanguage({ search: '?lang=ja', stored: 'fr', languages: ['de'] })).toBe('ja');
  });

  test('falls back to storage before the browser', () => {
    expect(resolveLanguage({ search: '', stored: 'fr', languages: ['de'] })).toBe('fr');
  });

  test('falls back to the browser before English', () => {
    expect(resolveLanguage({ search: '', stored: null, languages: ['de'] })).toBe('de');
  });

  test('falls back to English when nothing matches', () => {
    expect(resolveLanguage({ search: '', stored: null, languages: ['kl'] })).toBe('en');
    expect(resolveLanguage()).toBe('en');
  });

  test('ignores an unknown value rather than throwing', () => {
    expect(resolveLanguage({ search: '?lang=klingon', stored: 'fr' })).toBe('fr');
    expect(resolveLanguage({ search: '', stored: 'nonsense' })).toBe('en');
  });

  test('matches a regional tag on its base subtag', () => {
    expect(resolveLanguage({ languages: ['fr-CA'] })).toBe('fr');
    expect(resolveLanguage({ languages: ['pt-BR'] })).toBe('pt');
    expect(resolveLanguage({ languages: ['en-ZA'] })).toBe('en');
  });

  test('maps the Chinese variants onto the one script we ship', () => {
    expect(resolveLanguage({ languages: ['zh-CN'] })).toBe('zh-Hans');
    expect(resolveLanguage({ languages: ['zh'] })).toBe('zh-Hans');
    // Traditional is not shipped; Simplified is the closest thing we have.
    expect(resolveLanguage({ languages: ['zh-TW'] })).toBe('zh-Hans');
  });

  test('takes the first browser language that is supported', () => {
    expect(resolveLanguage({ languages: ['kl', 'xx', 'it', 'fr'] })).toBe('it');
  });

  test('is case-insensitive about what the browser reports', () => {
    expect(resolveLanguage({ languages: ['FR-fr'] })).toBe('fr');
  });
});
