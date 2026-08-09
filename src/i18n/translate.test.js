import { translate } from './translate';
import en from './locales/en.json';

describe('translate', () => {
  test('prefers the active dictionary', () => {
    expect(translate({ 'nav.work': 'Travaux' }, 'nav.work')).toBe('Travaux');
  });

  test('falls back to English when the key is untranslated', () => {
    expect(translate({}, 'nav.work')).toBe(en.ui['nav.work']);
    expect(translate(null, 'nav.work')).toBe(en.ui['nav.work']);
  });

  test('treats an empty translation as missing', () => {
    expect(translate({ 'nav.work': '' }, 'nav.work')).toBe(en.ui['nav.work']);
    expect(translate({ 'nav.work': '   ' }, 'nav.work')).toBe(en.ui['nav.work']);
  });

  test('returns the key itself for something nobody has defined', () => {
    expect(translate({}, 'nothing.at.all')).toBe('nothing.at.all');
  });

  test('interpolates named variables', () => {
    expect(translate({ 'a11y.openProject': 'Ouvrir {title}' }, 'a11y.openProject', { title: 'Vaya X' }))
      .toBe('Ouvrir Vaya X');
  });

  test('leaves a placeholder alone when no value is supplied', () => {
    expect(translate({ 'x': 'Open {title}' }, 'x')).toBe('Open {title}');
  });

  test('substitutes every occurrence of a placeholder', () => {
    expect(translate({ 'x': '{n} of {n}' }, 'x', { n: 3 })).toBe('3 of 3');
  });
});

describe('the English catalog', () => {
  test('has a ui section and no empty strings', () => {
    expect(Object.keys(en.ui).length).toBeGreaterThan(0);
    Object.entries(en.ui).forEach(([key, value]) => {
      expect(`${key}: ${typeof value}`).toBe(`${key}: string`);
      expect(`${key}: ${value.trim().length > 0}`).toBe(`${key}: true`);
    });
  });

  test('carries only a ui section — English content lives in the data files', () => {
    expect(Object.keys(en)).toEqual(['ui']);
  });
});
