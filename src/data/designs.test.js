import { designs } from './designs';

describe('designs', () => {
  test('every design links to its Figma file', () => {
    designs.forEach((design) => {
      expect(design.link).toMatch(/^https:\/\/www\.figma\.com\/design\/[A-Za-z0-9]{22}$/);
    });
  });

  test('no two designs point at the same file', () => {
    expect(new Set(designs.map((design) => design.link)).size).toBe(designs.length);
  });
});
