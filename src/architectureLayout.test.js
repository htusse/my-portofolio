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
    // widest row = 2*104 + 12 = 220, plus 2*20 padding, plus the 64px gutter
    expect(width).toBe(324);
    // 2*20 padding + two 52-tall rows + one 56 gap (no LABEL_H any more —
    // captions sit beside the rows now, not above them)
    expect(height).toBe(200);
  });

  test('centres each layer against the widest one, offset past the gutter', () => {
    const { nodes } = architectureLayout(SAMPLE);
    const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

    // start = PAD + GUTTER = 20 + 64 = 84
    expect(byId.a).toMatchObject({ x: 84, y: 20, w: 104, h: 52, layer: 0 });
    expect(byId.b).toMatchObject({ x: 200, y: 20, layer: 0 });
    // the single node is centred: 84 + (220 - 104) / 2 = 142
    expect(byId.c).toMatchObject({ x: 142, y: 128, layer: 1 });
  });

  test('places one caption per layer, right-aligned in the gutter and centred on its row', () => {
    const { labels } = architectureLayout(SAMPLE);
    expect(labels).toEqual([
      // x = PAD + GUTTER = 84 (the gutter's right edge); y = row's vertical
      // midpoint: 20 + 52/2 = 46
      { text: 'Client', x: 84, y: 46 },
      // row top = 20 + (52 + 56) = 128; midpoint = 128 + 26 = 154
      { text: 'Data', x: 84, y: 154 },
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
    expect(edges[0].d).toBe('M 136 72 L 136 94 Q 136 100 142 100 L 188 100 Q 194 100 194 106 L 194 128');
    // right-to-left is the mirror of the same shape
    expect(edges[1].d).toBe('M 252 72 L 252 94 Q 252 100 246 100 L 200 100 Q 194 100 194 106 L 194 128');
  });

  test('draws a straight line when the two boxes are vertically aligned', () => {
    const straight = architectureLayout({
      layers: [
        { label: 'One', nodes: [{ id: 'a', label: 'A' }] },
        { label: 'Two', nodes: [{ id: 'b', label: 'B' }] },
      ],
      edges: [['a', 'b']],
    });
    expect(straight.edges[0].d).toBe('M 136 72 L 136 128');
  });

  test('positions an edge label at the midpoint of the run', () => {
    const { edges } = architectureLayout(SAMPLE);
    expect(edges[1]).toMatchObject({ label: 'sync', labelX: 223, labelY: 100 });
    expect(edges[0].label).toBeUndefined();
  });

  test('carries the index of its source layer, for colouring a wire by where its data comes from', () => {
    const { edges } = architectureLayout(SAMPLE);
    // both a and b live in layer 0, regardless of which node they connect to
    expect(edges[0]).toMatchObject({ from: 'a', to: 'c', sourceLayer: 0 });
    expect(edges[1]).toMatchObject({ from: 'b', to: 'c', sourceLayer: 0 });

    // a three-layer chain proves the index tracks the source, not a constant
    const chain = architectureLayout({
      layers: [
        { label: 'One', nodes: [{ id: 'a', label: 'A' }] },
        { label: 'Two', nodes: [{ id: 'b', label: 'B' }] },
        { label: 'Three', nodes: [{ id: 'c', label: 'C' }] },
      ],
      edges: [['a', 'b'], ['b', 'c']],
    });
    expect(chain.edges[0].sourceLayer).toBe(0);
    expect(chain.edges[1].sourceLayer).toBe(1);
  });

  test('survives an empty or missing record without throwing', () => {
    expect(architectureLayout(null)).toMatchObject({ nodes: [], edges: [], labels: [] });
    // an empty diagram still reserves the padding and the gutter
    expect(architectureLayout({ layers: [], edges: [] }).width).toBe(
      GEOMETRY.PAD * 2 + GEOMETRY.GUTTER
    );
  });
});
