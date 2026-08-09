/**
 * Turns an architecture record into absolute pixel geometry.
 *
 * Pure on purpose: no React, no DOM, no measurement. Every position falls out
 * of the constants below, which is what makes the diagram testable without a
 * renderer and identical on every run.
 *
 * Layers are rows, drawn top to bottom. Edges may only join adjacent layers —
 * an edge that skipped one would have to run its horizontal segment straight
 * through the row in between. That rule lives in the data tests; here it is
 * simply assumed, which is what keeps the router to a single case.
 */

export const GEOMETRY = Object.freeze({
  NODE_W: 104,
  NODE_H: 52,
  GAP_X: 12,   // between nodes within a layer
  GAP_Y: 56,   // between layers — also the room the elbows run in
  LABEL_H: 22, // the layer caption above each row
  PAD: 20,
  RADIUS: 6,   // elbow corner
  MAX_PER_LAYER: 4,
  MAX_LABEL: 22,
});

const { NODE_W, NODE_H, GAP_X, GAP_Y, LABEL_H, PAD, RADIUS } = GEOMETRY;

const rowWidth = (count) => count * NODE_W + Math.max(0, count - 1) * GAP_X;

// Coordinates land on halves at worst, but formatting them keeps the path
// strings stable and readable rather than exposing float noise.
const n = (value) => Number(value.toFixed(2));

function elbow(sx, sy, tx, ty) {
  if (sx === tx) return `M ${n(sx)} ${n(sy)} L ${n(tx)} ${n(ty)}`;

  const mid = (sy + ty) / 2;
  const dir = tx > sx ? 1 : -1;
  const r = Math.min(RADIUS, Math.abs(tx - sx) / 2, (ty - sy) / 2);

  return [
    `M ${n(sx)} ${n(sy)}`,
    `L ${n(sx)} ${n(mid - r)}`,
    `Q ${n(sx)} ${n(mid)} ${n(sx + dir * r)} ${n(mid)}`,
    `L ${n(tx - dir * r)} ${n(mid)}`,
    `Q ${n(tx)} ${n(mid)} ${n(tx)} ${n(mid + r)}`,
    `L ${n(tx)} ${n(ty)}`,
  ].join(' ');
}

export function architectureLayout(architecture) {
  const layers = architecture?.layers ?? [];
  const rawEdges = architecture?.edges ?? [];

  const widest = layers.reduce(
    (max, layer) => Math.max(max, rowWidth(layer.nodes.length)),
    0
  );
  const width = widest + PAD * 2;
  const height =
    PAD * 2 +
    layers.length * (LABEL_H + NODE_H) +
    Math.max(0, layers.length - 1) * GAP_Y;

  const nodes = [];
  const labels = [];

  layers.forEach((layer, layerIndex) => {
    const top = PAD + layerIndex * (LABEL_H + NODE_H + GAP_Y);
    labels.push({ text: layer.label, x: PAD, y: top });

    const start = PAD + (widest - rowWidth(layer.nodes.length)) / 2;
    layer.nodes.forEach((node, nodeIndex) => {
      nodes.push({
        ...node,
        kind: node.kind || 'default',
        layer: layerIndex,
        x: start + nodeIndex * (NODE_W + GAP_X),
        y: top + LABEL_H,
        w: NODE_W,
        h: NODE_H,
      });
    });
  });

  const byId = new Map(nodes.map((node) => [node.id, node]));

  const edges = rawEdges.map(([from, to, label]) => {
    const source = byId.get(from);
    const target = byId.get(to);
    const sx = source.x + source.w / 2;
    const sy = source.y + source.h;
    const tx = target.x + target.w / 2;
    const ty = target.y;

    return {
      from,
      to,
      label,
      d: elbow(sx, sy, tx, ty),
      labelX: n((sx + tx) / 2),
      labelY: n((sy + ty) / 2),
    };
  });

  return { width, height, nodes, labels, edges };
}
