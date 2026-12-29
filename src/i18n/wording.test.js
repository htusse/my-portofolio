import en from './locales/en.json';
import fr from './locales/fr.json';
import { mergeContent } from './useContent';

// What a visitor reads uses commas, colons and full stops, never long dashes or
// arrows. Work sent from Xcellence PM (pm-*) is written there, so it is not
// checked here.
const longDash = /[—–→]/;

const strings = (value, trail = '') => {
  if (typeof value === 'string') return [[trail, value]];
  if (!value || typeof value !== 'object' || value.$$typeof) return [];
  if (typeof value.id === 'string' && value.id.startsWith('pm-')) return [];
  return Object.entries(value).flatMap(([key, child]) => strings(child, `${trail}.${key}`));
};

test.each([['English', en, null], ['French', fr, fr]])('no long dashes in the %s text', (_name, ui, dict) => {
  const found = strings({ ui: ui.ui, content: mergeContent(dict) }).filter(([, text]) => longDash.test(text));
  expect(found).toEqual([]);
});

test('designs carry the name of the product, not of the Figma file', () => {
  [null, fr].forEach((dict) => {
    mergeContent(dict).designs.forEach((design) => {
      expect(design.title).not.toMatch(/redesign|refonte/i);
    });
  });
});
