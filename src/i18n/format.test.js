import { formatPeriod, endYear } from './format';
import { translate } from './translate';

const t = (key, vars) => translate(null, key, vars);

describe('formatPeriod', () => {
  test('renders a month range in English', () => {
    expect(formatPeriod({ start: '2025-08', end: '2025-09' }, 'en', t))
      .toBe('August 2025 – September 2025');
  });

  test('renders the same range in French', () => {
    const out = formatPeriod({ start: '2025-08', end: '2025-09' }, 'fr', t);
    expect(out).toContain('août');
    expect(out).toContain('septembre');
    expect(out).toContain('2025');
  });

  test('collapses a bare year to the year alone', () => {
    expect(formatPeriod({ start: '2024', end: '2024' }, 'en', t)).toBe('2024');
  });

  test('collapses a single month to that month', () => {
    expect(formatPeriod({ start: '2024-03', end: '2024-03' }, 'en', t)).toBe('March 2024');
  });

  test('uses the translated word for ongoing work', () => {
    expect(formatPeriod({ start: '2025-01', end: 'present' }, 'en', t))
      .toBe('January 2025 – Present');
    const fr = (key, vars) => translate({ 'projects.present': "Aujourd’hui" }, key, vars);
    expect(formatPeriod({ start: '2025-01', end: 'present' }, 'fr', fr))
      .toContain('Aujourd’hui');
  });

  test('returns an empty string rather than throwing on a dateless record', () => {
    expect(formatPeriod({}, 'en', t)).toBe('');
  });
});

describe('endYear', () => {
  test('is the year the work wrapped up', () => {
    expect(endYear({ end: '2024-03' })).toBe('2024');
    expect(endYear({ end: '2024' })).toBe('2024');
  });

  test('ongoing work reports the current year', () => {
    expect(endYear({ end: 'present' })).toBe(String(new Date().getFullYear()));
  });

  test('is empty when there is nothing to report', () => {
    expect(endYear({})).toBe('');
  });
});
