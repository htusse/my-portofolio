import { architectureLayout, GEOMETRY } from './architectureLayout';

// Two layers: a 2-node row feeding a single node. Chosen because every
// resulting coordinate is a whole number, so the expectations below are
// readable rather than a pile of decimals.
const SAMPLE = {
  layers: [
    { label: 'Client', nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }] },
    { label: 'Data', nodes: [{ id: 'c', label: 'C', kind: 'external' }] },
  ],
  edges: [['a', 'c'], ['b', 'c', 'sync']],
};

describe('architectureLayout', () => {
  test('sizes the canvas from the widest layer', () => {
    const { width, height } = architectureLayout(SAMPLE);
    // widest row = 2*104 + 12 = 220, plus 2*20 padding
    expect(width).toBe(260);
    // 2*20 padding + two blocks of (22 + 52) + one 56 gap
    expect(height).toBe(244);
  });

  test('centres each layer against the widest one', () => {
    const { nodes } = architectureLayout(SAMPLE);
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

    expect(byId.a).toMatchObject({ x: 20, y: 42, w: 104, h: 52, layer: 0 });
    expect(byId.b).toMatchObject({ x: 136, y: 42, layer: 0 });
    // the single node is centred: 20 + (220 - 104) / 2
    expect(byId.c).toMatchObject({ x: 78, y: 172, layer: 1 });
  });

  test('places one caption per layer', () => {
    const { labels } = architectureLayout(SAMPLE);
    expect(labels).toEqual([
      { text: 'Client', x: 20, y: 20 },
      { text: 'Data', x: 20, y: 150 },
    ]);
  });

  test('defaults kind, and carries an explicit one through', () => {
    const { nodes } = architectureLayout(SAMPLE);
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));
    expect(byId.a.kind).toBe('default');
    expect(byId.c.kind).toBe('external');
  });

  test('routes an edge as a rounded elbow between the two boxes', () => {
    const { edges } = architectureLayout(SAMPLE);
    expect(edges[0].d).toBe('M 72 94 L 72 127 Q 72 133 78 133 L 124 133 Q 130 133 130 139 L 130 172');
    // right-to-left is the mirror of the same shape
    expect(edges[1].d).toBe('M 188 94 L 188 127 Q 188 133 182 133 L 136 133 Q 130 133 130 139 L 130 172');
  });

  test('draws a straight line when the two boxes are vertically aligned', () => {
    const straight = architectureLayout({
      layers: [
        { label: 'One', nodes: [{ id: 'a', label: 'A' }] },
        { label: 'Two', nodes: [{ id: 'b', label: 'B' }] },
      ],
      edges: [['a', 'b']],
    });
    expect(straight.edges[0].d).toBe('M 72 94 L 72 172');
  });

  test('positions an edge label at the midpoint of the run', () => {
    const { edges } = architectureLayout(SAMPLE);
    expect(edges[1]).toMatchObject({ label: 'sync', labelX: 159, labelY: 133 });
    expect(edges[0].label).toBeUndefined();
  });

  test('survives an empty or missing record without throwing', () => {
    expect(architectureLayout(null)).toMatchObject({ nodes: [], edges: [], labels: [] });
    expect(architectureLayout({ layers: [], edges: [] }).width).toBe(GEOMETRY.PAD * 2);
  });
});
