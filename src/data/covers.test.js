import fs from 'fs';
import { COVERS, COVER_ART, coverFor } from './covers';
import { designs } from './designs';
import { labApps } from './lab';

const colours = [...fs.readFileSync('src/App.css', 'utf8').matchAll(/--cover-(\w+):/g)].map((m) => m[1]);

describe('drawn covers', () => {
  // Work added later from Xcellence PM may not have a drawing yet; it then
  // shows the general one, so only the ones that have a drawing are compared.
  test('no two designs, or two lab apps, share a drawing', () => {
    for (const list of [designs, labApps]) {
      const arts = list.map((item) => COVERS[item.id]?.art).filter(Boolean);
      expect(arts.length).toBeGreaterThan(0);
      expect(new Set(arts).size).toBe(arts.length);
    }
  });

  test('every cover names a drawing and a tile that exist', () => {
    for (const { art, tile } of Object.values(COVERS)) {
      expect(COVER_ART).toHaveProperty(art);
      expect(colours).toContain(tile);
    }
  });

  test('every shape stays on the board and uses a cover colour', () => {
    for (const shape of Object.values(COVER_ART).flat()) {
      const [kind, x, y, w] = shape;
      const [h, colour] = kind === 'e' ? [w, shape[4]] : [shape[4], shape[5]];
      expect(colours).toContain(colour);
      expect(Math.min(x, y)).toBeGreaterThanOrEqual(0);
      expect(x + w).toBeLessThanOrEqual(300);
      expect(y + h).toBeLessThanOrEqual(170);
    }
  });

  test('work without a cover of its own still gets one', () => {
    expect(coverFor('something-new')).toEqual({ art: 'site', tile: 'terracotta' });
  });
});
