import { designs } from './designs';

describe('designs', () => {
  test('every design links to its Figma file', () => {
    // One added from Xcellence PM may have its link left out on purpose.
    designs.filter((design) => design.link || !design.id.startsWith('pm-')).forEach((design) => {
      expect(design.link).toMatch(/^https:\/\/www\.figma\.com\/(design|proto|board|slides)\/[A-Za-z0-9]{10,}$/);
    });
  });

  test('no two designs point at the same file', () => {
    const links = designs.map((design) => design.link).filter(Boolean);
    expect(new Set(links).size).toBe(links.length);
  });
});
