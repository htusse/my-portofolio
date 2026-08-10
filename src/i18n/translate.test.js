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

describe('plural selection', () => {
  const dict = { 'x_one': '{count} file', 'x_other': '{count} files' };

  test('a count of 1 selects the English _one form', () => {
    expect(translate(dict, 'x', { count: 1 })).toBe('1 file');
  });

  test('a count other than 1 selects the English _other form', () => {
    expect(translate(dict, 'x', { count: 5 })).toBe('5 files');
  });

  test('falls back to _other when the exact category is missing', () => {
    // English's plural rules never select "few", so a catalog with only
    // _other still has to resolve a count of 3.
    const otherOnly = { 'y_other': '{count} things' };
    expect(translate(otherOnly, 'y', { count: 3 })).toBe('3 things');
  });

  test('a key with no plural variants at all still resolves with a numeric count', () => {
    // projects.count / skills.count / workflows.count are exactly this shape:
    // one always-plural string, no _one or _other suffix. The candidate chain
    // is key_category -> key_other -> key, and this exercises the last rung —
    // neither of the first two exists, so it has to fall all the way through
    // to the bare key rather than missing and returning the key itself.
    const bareOnly = { 'v': '{count} projects' };
    expect(translate(bareOnly, 'v', { count: 1 })).toBe('1 projects');
    expect(translate(bareOnly, 'v', { count: 5 })).toBe('5 projects');
  });

  test('a vars object without a numeric count behaves exactly as before', () => {
    expect(translate({ 'a11y.openProject': 'Ouvrir {title}' }, 'a11y.openProject', { title: 'Vaya X' }))
      .toBe('Ouvrir Vaya X');
    // count present but not a number must not trigger plural selection either
    expect(translate({ 'z': 'Count: {count}' }, 'z', { count: 'many' })).toBe('Count: many');
  });

  test('an Arabic count selects a category English never uses, and falls back to _other when the locale has not supplied it', () => {
    // Arabic n=3 falls in the "few" category (n % 100 is 3..10) — a category
    // that has no English analogue at all.
    const withFew = { 'w_few': 'قليل {count}', 'w_other': 'كثير {count}' };
    expect(translate(withFew, 'w', { count: 3 }, 'ar')).toBe('قليل 3');

    const withoutFew = { 'w_other': 'كثير {count}' };
    expect(translate(withoutFew, 'w', { count: 3 }, 'ar')).toBe('كثير 3');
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
