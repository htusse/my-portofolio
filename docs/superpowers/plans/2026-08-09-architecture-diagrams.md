# Project Architecture Diagrams Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give twelve of the seventeen projects a real architecture diagram, reachable from a Screenshots / Architecture toggle in the project modal.

**Architecture:** Architecture records live in a new `src/data/architectures.js` keyed by a new project `id` slug. A pure function, `architectureLayout`, turns a record into absolute pixel geometry. The component draws only the connector paths in SVG and positions the nodes on top as real HTML buttons, so nodes stay focusable, inherit page typography, and can toggle the existing technology filters.

**Tech Stack:** React 19, Create React App (`react-scripts` 5), Jest + React Testing Library, plain CSS with custom properties. **No new runtime dependencies.**

**Spec:** `docs/superpowers/specs/2026-08-09-project-architecture-diagrams-design.md`

## Global Constraints

- **Run tests with** `CI=true npx react-scripts test --watchAll=false`. Scope with `--testPathPattern=<name>`.
- **No new dependencies.** Not mermaid, not d3, not a layout library.
- **`Architecture.css` may contain no colour literals.** Every colour is a token: `--rule-strong`, `--card`, `--ink`, `--ink-3`, `--ink-4`, `--tone`, `--tone-tint`. This matches the rule the layout-modes work imposes and is what makes all ten themes work with no per-theme rules.
- **No mono type in the diagram.** Mono is reserved for data on this site; these are labels.
- **Geometry constants are fixed:** `NODE_W: 104`, `NODE_H: 52`, `GAP_X: 12`, `GAP_Y: 56`, `LABEL_H: 22`, `PAD: 20`, `RADIUS: 6`, `MAX_PER_LAYER: 4`, `MAX_LABEL: 22`. A full four-node layer is `4×104 + 3×12 + 2×20 = 492px` against roughly 500px of usable modal column. **Do not increase any of these** — it reintroduces horizontal scrolling.
- **Edges connect adjacent layers only** — `targetLayerIndex === sourceLayerIndex + 1`. Never relax this; it is what makes edge crossings impossible by construction.
- **Every node must appear in at least one edge.**
- **The `architecture` field is optional.** A project without one renders exactly as it does today — no toggle, no empty tab, no placeholder.
- **Commit after every task.**

---

## File Structure

**New**

| File | Responsibility |
|---|---|
| `src/architectureLayout.js` | Pure data → geometry. No React, no DOM, no measurement. |
| `src/architectureLayout.test.js` | Geometry correctness. |
| `src/data/architectures.js` | The twelve hand-authored records. |
| `src/data/architectures.test.js` | Referential integrity of those records. |
| `src/components/Architecture.js` | SVG connectors + HTML nodes. |
| `src/components/Architecture.test.js` | Rendering and interaction. |
| `src/components/Architecture.css` | Token-only styling. |

**Modified**

| File | Change |
|---|---|
| `src/data/projects.js` | An `id` slug on each of the seventeen projects. |
| `src/SiteContext.js` | `openProject(project, tab)`; expose `projectTab`. |
| `src/components/Projects.js` | Tab state, segmented control, card marker, suppressed arrow keys, grid keyed on `id`. |
| `src/components/Projects.css` | Segmented control, diagram frame, card marker. |
| `src/components/CommandPalette.js` | `Architecture — <title>` entries. |

**Task order rationale:** Task 1 supplies the ids everything else keys on. Tasks 2 and 3 are independent of each other and of the UI. Task 4 needs both. Task 5 wires it into the modal, Task 6 makes it discoverable, and Task 7 is pure content authoring behind an author-review gate — deliberately last so the UI is proven against one real record before eleven more are written.

---

## Task 1: Project id slugs

Foundation. Adds a stable key so `architectures.js` never has to key on a title string.

**Files:**
- Modify: `src/data/projects.js`, `src/components/Projects.js`
- Modify: `src/data/projects.test.js`

**Interfaces:**
- Produces: every entry in `projects` has a unique `id` — a lowercase kebab-case slug. Tasks 3, 5, 6 and 7 key on it.

- [ ] **Step 1: Write the failing test**

Append to `src/data/projects.test.js`:

```js
describe('project ids', () => {
  test('every project has a kebab-case id', () => {
    projects.forEach((project) => {
      expect(typeof project.id).toBe('string');
      expect(project.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });
  });

  test('ids are unique', () => {
    const ids = projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=projects`

Expected: FAIL — `expect(typeof project.id).toBe('string')` receives `"undefined"`.

- [ ] **Step 3: Add the ids**

In `src/data/projects.js`, add an `id` as the **first** property of each project object. Use exactly these values, matched by title:

| Title | `id` |
|---|---|
| Secret Sale - E-commerce Platform | `secret-sale` |
| Jaride - Multi-Service Platform | `jaride` |
| JaCASA - Accommodation Platform | `jacasa` |
| Jaride Eat - Food Delivery Platform | `jaride-eat` |
| Esorpa Inc Corporate Website | `esorpa` |
| Rectron Summit App | `rectron-summit` |
| Comic Con Africa | `comic-con-africa` |
| Equity Bank Data Portal | `equity-bank-portal` |
| Cricut Ambassador App | `cricut-ambassador` |
| Cricut Wishlist Plugin | `cricut-wishlist` |
| JOJ Mobile App | `joj` |
| Vaya X | `vaya-x` |
| AmissihArt - Poster Builder | `poster-builder` |
| WhatsApp Business Bot | `whatsapp-bot` |
| Strapi Excel Exporter Plugin | `strapi-excel-exporter` |
| Ambassador Overview Dashboard Plugin | `strapi-ambassador-dashboard` |
| Custom Email Plugin | `strapi-email-plugin` |

For example the first entry becomes:

```js
    {
      id: "secret-sale",
      title: "Secret Sale - E-commerce Platform",
      period: "August 2025 - September 2025",
```

Leave the two commented-out project blocks untouched.

- [ ] **Step 4: Key the grid on the id**

In `src/components/Projects.js`, in the `.projects-grid` map (around line 570), change:

```js
              key={project.title}
```

to:

```js
              key={project.id}
```

- [ ] **Step 5: Run the full suite**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, all files.

- [ ] **Step 6: Commit**

```bash
git add src/data/projects.js src/data/projects.test.js src/components/Projects.js
git commit -m "feat: give every project a stable id slug"
```

---

## Task 2: The layout function

Pure geometry. No React, no DOM. This is the only place pixel positions are computed.

**Files:**
- Create: `src/architectureLayout.js`, `src/architectureLayout.test.js`

**Interfaces:**
- Produces:
  - `GEOMETRY` — the frozen constants object.
  - `architectureLayout(architecture)` → `{ width, height, nodes, labels, edges }` where
    - `nodes`: `[{ id, label, tech?, kind, layer, x, y, w, h }]` — `kind` is `"default"` or `"external"`
    - `labels`: `[{ text, x, y }]` — one per layer
    - `edges`: `[{ from, to, label?, d, labelX, labelY }]` — `d` is an SVG path string
  - Task 4 consumes all of it.

- [ ] **Step 1: Write the failing test**

Create `src/architectureLayout.test.js`:

```js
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
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=architectureLayout`

Expected: FAIL — `Cannot find module './architectureLayout'`.

- [ ] **Step 3: Write the implementation**

Create `src/architectureLayout.js`:

```js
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
```

- [ ] **Step 4: Run it to verify it passes**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=architectureLayout`

Expected: PASS, 8 tests.

- [ ] **Step 5: Commit**

```bash
git add src/architectureLayout.js src/architectureLayout.test.js
git commit -m "feat: pure layout function for architecture diagrams"
```

---

## Task 3: The data module and its integrity tests

Establishes the record shape and the rules, with one real record — Secret Sale, derived from the actual `nexus-pos` source. The other eleven land in Task 7, against these same tests.

**Files:**
- Create: `src/data/architectures.js`, `src/data/architectures.test.js`

**Interfaces:**
- Consumes: `projects` and each project's `id` from Task 1.
- Produces:
  - `architectures` — an object keyed by project id.
  - `architectureFor(id)` → the record or `undefined`. Tasks 4, 5, 6 and 7 consume it.

- [ ] **Step 1: Write the failing test**

Create `src/data/architectures.test.js`:

```js
import { projects } from './projects';
import { architectures, architectureFor } from './architectures';
import { GEOMETRY } from '../architectureLayout';

const entries = Object.entries(architectures);
const projectsById = new Map(projects.map((p) => [p.id, p]));

describe('architecture records', () => {
  test('there is at least one', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  test('every key names a real project', () => {
    entries.forEach(([id]) => {
      expect(projectsById.has(id)).toBe(true);
    });
  });

  test('node ids are unique within a record', () => {
    entries.forEach(([id, record]) => {
      const ids = record.layers.flatMap((layer) => layer.nodes.map((node) => node.id));
      expect(`${id}: ${new Set(ids).size}`).toBe(`${id}: ${ids.length}`);
    });
  });

  test('every edge endpoint resolves to a node', () => {
    entries.forEach(([id, record]) => {
      const known = new Set(record.layers.flatMap((l) => l.nodes.map((node) => node.id)));
      record.edges.forEach(([from, to]) => {
        expect(`${id}: ${from}`).toBe(`${id}: ${known.has(from) ? from : 'MISSING'}`);
        expect(`${id}: ${to}`).toBe(`${id}: ${known.has(to) ? to : 'MISSING'}`);
      });
    });
  });

  // The geometric rule that makes crossings impossible: an edge skipping a
  // layer would run its horizontal segment through the row in between.
  test('edges only join adjacent layers', () => {
    entries.forEach(([id, record]) => {
      const layerOf = new Map();
      record.layers.forEach((layer, index) => {
        layer.nodes.forEach((node) => layerOf.set(node.id, index));
      });
      record.edges.forEach(([from, to]) => {
        expect(`${id} ${from}->${to}: ${layerOf.get(to) - layerOf.get(from)}`)
          .toBe(`${id} ${from}->${to}: 1`);
      });
    });
  });

  test('no node is left unconnected', () => {
    entries.forEach(([id, record]) => {
      const touched = new Set(record.edges.flatMap(([from, to]) => [from, to]));
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          expect(`${id}: ${node.id} ${touched.has(node.id) ? 'connected' : 'orphaned'}`)
            .toBe(`${id}: ${node.id} connected`);
        });
      });
    });
  });

  test('no layer exceeds the width the modal can show', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        expect(`${id}/${layer.label}: ${layer.nodes.length}`)
          .toBe(`${id}/${layer.label}: ${Math.min(layer.nodes.length, GEOMETRY.MAX_PER_LAYER)}`);
      });
    });
  });

  test('labels stay short enough to fit a node box', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          expect(`${id}/${node.id}: ${node.label.length <= GEOMETRY.MAX_LABEL}`)
            .toBe(`${id}/${node.id}: true`);
        });
      });
    });
  });

  // The assertion that stops hand-authored records rotting as stacks are edited.
  test('every node tech appears verbatim in that project stack', () => {
    entries.forEach(([id, record]) => {
      const stack = projectsById.get(id).technologies;
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          if (!node.tech) return;
          expect(`${id}/${node.id}: ${node.tech}`)
            .toBe(`${id}/${node.id}: ${stack.includes(node.tech) ? node.tech : `NOT IN STACK (${stack.join(', ')})`}`);
        });
      });
    });
  });

  test('external is the only non-default node kind', () => {
    entries.forEach(([, record]) => {
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          if (node.kind) expect(node.kind).toBe('external');
        });
      });
    });
  });
});

describe('architectureFor', () => {
  test('returns the record for a project that has one', () => {
    expect(architectureFor('secret-sale')).toBe(architectures['secret-sale']);
  });

  test('returns undefined for a project that does not', () => {
    expect(architectureFor('esorpa')).toBeUndefined();
    expect(architectureFor('nothing-at-all')).toBeUndefined();
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=architectures`

Expected: FAIL — `Cannot find module './architectures'`.

- [ ] **Step 3: Write the module**

Create `src/data/architectures.js`:

```js
// How each project is actually put together, keyed by project id.
//
// Optional by design: a project with no record here renders exactly as it did
// before, with no toggle. Five projects are deliberately absent — Esorpa, the
// Cricut wishlist plugin and the three Strapi plugins are each one box and a
// database, and a diagram of that is filler.
//
// Three rules, all enforced by architectures.test.js:
//   - an edge may only join adjacent layers
//   - no layer may hold more than four nodes, and no label more than 22 chars
//   - a node's `tech` must appear verbatim in that project's `technologies`
//
// The last one is what keeps these records honest as project stacks are edited.
// `kind: "external"` marks a third-party service and draws dashed.

export const architectures = {
  // Read from the real docker-compose and package manifests in the
  // secret-sale-build workspace: three Next.js clients over one Medusa v2 API,
  // with Postgres, Redis and Meilisearch behind it.
  "secret-sale": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "store", label: "Storefront", tech: "Next.js 15" },
          { id: "pos", label: "POS Admin" },
          { id: "camp", label: "Campaign CMS" },
        ],
      },
      {
        label: "Service",
        nodes: [{ id: "api", label: "MedusaJS v2 API", tech: "MedusaJS v2" }],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "pg", label: "PostgreSQL", tech: "PostgreSQL" },
          { id: "redis", label: "Redis", tech: "Redis" },
          { id: "meili", label: "Meilisearch", tech: "Meilisearch" },
          { id: "pay", label: "Stripe · PayFast", kind: "external" },
        ],
      },
    ],
    edges: [
      ["store", "api"],
      ["pos", "api"],
      ["camp", "api"],
      ["api", "pg"],
      ["api", "redis"],
      ["api", "meili", "index"],
      ["api", "pay", "checkout"],
    ],
  },
};

export const architectureFor = (id) => architectures[id];
```

- [ ] **Step 4: Run it to verify it passes**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=architectures`

Expected: PASS, 12 tests.

- [ ] **Step 5: Commit**

```bash
git add src/data/architectures.js src/data/architectures.test.js
git commit -m "feat: architecture record module with integrity tests"
```

---

## Task 4: The diagram component

Draws connectors in SVG and lays the nodes over them as HTML. That split is the point: nodes stay real focusable buttons with page typography, and no text ever goes inside the SVG.

**Files:**
- Create: `src/components/Architecture.js`, `src/components/Architecture.css`, `src/components/Architecture.test.js`

**Interfaces:**
- Consumes: `architectureLayout`, `GEOMETRY` from Task 2; records shaped as in Task 3.
- Produces: `<Architecture architecture={record} activeTechs={string[]} onSelectTech={(tech) => void} />` and the named export `describeArchitecture(record) → string`. Task 5 renders it.

- [ ] **Step 1: Write the failing test**

Create `src/components/Architecture.test.js`:

```js
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Architecture, { describeArchitecture } from './Architecture';

const RECORD = {
  layers: [
    { label: 'Client', nodes: [{ id: 'app', label: 'Web App', tech: 'React' }] },
    {
      label: 'Data',
      nodes: [
        { id: 'db', label: 'PostgreSQL', tech: 'PostgreSQL' },
        { id: 'pay', label: 'Stripe', kind: 'external' },
      ],
    },
  ],
  edges: [['app', 'db'], ['app', 'pay', 'checkout']],
};

test('a node carrying a tech is a button that reports the tech', async () => {
  const onSelectTech = jest.fn();
  render(<Architecture architecture={RECORD} onSelectTech={onSelectTech} />);

  await userEvent.click(screen.getByRole('button', { name: /web app/i }));
  expect(onSelectTech).toHaveBeenCalledWith('React');
});

test('a node with no tech is not interactive', () => {
  render(<Architecture architecture={RECORD} onSelectTech={jest.fn()} />);
  expect(screen.queryByRole('button', { name: /stripe/i })).not.toBeInTheDocument();
  expect(screen.getByText('Stripe')).toBeInTheDocument();
});

test('a node whose tech is filtered reads as pressed', () => {
  render(
    <Architecture architecture={RECORD} activeTechs={['React']} onSelectTech={jest.fn()} />
  );
  expect(screen.getByRole('button', { name: /web app/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(screen.getByRole('button', { name: /postgresql/i })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
});

test('layer captions and edge labels render', () => {
  render(<Architecture architecture={RECORD} onSelectTech={jest.fn()} />);
  expect(screen.getByText('Client')).toBeInTheDocument();
  expect(screen.getByText('Data')).toBeInTheDocument();
  expect(screen.getByText('checkout')).toBeInTheDocument();
});

test('the wires are hidden from assistive technology', () => {
  const { container } = render(
    <Architecture architecture={RECORD} onSelectTech={jest.fn()} />
  );
  const svg = container.querySelector('svg');
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  // one path per edge, plus the arrowhead marker's own path
  expect(container.querySelectorAll('path.arch-wire')).toHaveLength(2);
});

test('the marker id is unique per instance so two diagrams cannot collide', () => {
  const { container } = render(
    <>
      <Architecture architecture={RECORD} onSelectTech={jest.fn()} />
      <Architecture architecture={RECORD} onSelectTech={jest.fn()} />
    </>
  );
  const ids = [...container.querySelectorAll('marker')].map((m) => m.id);
  expect(new Set(ids).size).toBe(2);
  ids.forEach((id) => expect(id).not.toContain(':'));
});

describe('describeArchitecture', () => {
  test('spells out the layers and the connections', () => {
    expect(describeArchitecture(RECORD)).toBe(
      'Architecture diagram. Client: Web App. Data: PostgreSQL, Stripe. ' +
        'Connections: Web App to PostgreSQL; Web App to Stripe over checkout.'
    );
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=Architecture`

Expected: FAIL — `Cannot find module './Architecture'`.

- [ ] **Step 3: Write the component**

Create `src/components/Architecture.js`:

```js
import React, { useId } from 'react';
import { architectureLayout } from '../architectureLayout';
import './Architecture.css';

/**
 * An architecture diagram.
 *
 * The SVG draws the connectors and nothing else — every piece of text is HTML
 * sitting on top of it. That is deliberate: nodes with a technology need to be
 * real buttons, and text needs the page's own type rather than a font stack
 * declared inside an SVG. It also means the SVG can be hidden from assistive
 * technology outright, with the nodes themselves carrying the content.
 */

// The accessible text for the whole figure. Generated rather than authored so
// it can never drift from the picture.
export const describeArchitecture = (architecture) => {
  const labelOf = new Map();
  architecture.layers.forEach((layer) =>
    layer.nodes.forEach((node) => labelOf.set(node.id, node.label))
  );

  const layers = architecture.layers
    .map((layer) => `${layer.label}: ${layer.nodes.map((n) => n.label).join(', ')}`)
    .join('. ');

  const edges = architecture.edges
    .map(([from, to, label]) =>
      `${labelOf.get(from)} to ${labelOf.get(to)}${label ? ` over ${label}` : ''}`
    )
    .join('; ');

  return `Architecture diagram. ${layers}. Connections: ${edges}.`;
};

const Architecture = ({ architecture, activeTechs = [], onSelectTech }) => {
  // useId produces ":r1:", which is a legal id but breaks url(#…) parsing.
  const markerId = `arch-arrow-${useId().replace(/:/g, '')}`;
  const { width, height, nodes, labels, edges } = architectureLayout(architecture);

  return (
    <figure className="arch" style={{ width, height }}>
      <svg
        className="arch-wires"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <marker
            id={markerId}
            markerWidth="7"
            markerHeight="7"
            refX="6"
            refY="3.5"
            orient="auto"
          >
            <path className="arch-head" d="M0,0 L7,3.5 L0,7 z" />
          </marker>
        </defs>
        {edges.map((edge) => (
          <path
            key={`${edge.from}-${edge.to}`}
            className="arch-wire"
            d={edge.d}
            markerEnd={`url(#${markerId})`}
          />
        ))}
      </svg>

      {labels.map((label) => (
        <span
          key={label.text}
          className="arch-layer"
          style={{ left: label.x, top: label.y }}
        >
          {label.text}
        </span>
      ))}

      {edges
        .filter((edge) => edge.label)
        .map((edge) => (
          <span
            key={`${edge.from}-${edge.to}-label`}
            className="arch-wire-label"
            style={{ left: edge.labelX, top: edge.labelY }}
          >
            {edge.label}
          </span>
        ))}

      {nodes.map((node) => {
        const style = { left: node.x, top: node.y, width: node.w, height: node.h };
        const active = Boolean(node.tech) && activeTechs.includes(node.tech);
        const className = [
          'arch-node',
          node.kind === 'external' ? 'is-external' : '',
          active ? 'is-active' : '',
        ]
          .filter(Boolean)
          .join(' ');

        if (!node.tech) {
          return (
            <div key={node.id} className={className} style={style}>
              {node.label}
            </div>
          );
        }

        return (
          <button
            key={node.id}
            type="button"
            className={className}
            style={style}
            onClick={() => onSelectTech(node.tech)}
            aria-pressed={active}
            title={active ? `Stop filtering by ${node.tech}` : `Filter by ${node.tech}`}
          >
            {node.label}
          </button>
        );
      })}

      <figcaption className="arch-caption">{describeArchitecture(architecture)}</figcaption>
    </figure>
  );
};

export default Architecture;
```

- [ ] **Step 4: Write the stylesheet**

Create `src/components/Architecture.css`. **No colour literals** — every colour is a token, which is what makes all ten themes work with no per-theme rules.

```css
/* Architecture diagram.
   Geometry arrives as inline styles from architectureLayout; this file only
   handles appearance. Colours are tokens exclusively, so every theme — including
   the four layout modes — gets this for free. */

.arch {
  position: relative;
  margin: 0;
}

.arch-wires {
  position: absolute;
  inset: 0;
  overflow: visible;
}

.arch-wire {
  fill: none;
  stroke: var(--rule-strong);
  stroke-width: 1;
}

.arch-head {
  fill: var(--rule-strong);
}

.arch-layer {
  position: absolute;
  font-size: 0.62rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: var(--ink-3);
  line-height: 1.4;
  white-space: nowrap;
}

.arch-node {
  position: absolute;
  display: grid;
  place-items: center;
  padding: 0 0.5rem;
  margin: 0;
  text-align: center;
  font: inherit;
  font-size: 0.72rem;
  line-height: 1.25;
  color: var(--ink);
  background: var(--card);
  border: var(--rule-w) solid var(--rule-strong);
  border-radius: var(--radius);
  transition: border-color 0.15s var(--ease), background 0.15s var(--ease);
}

.arch-node.is-external {
  border-style: dashed;
  color: var(--ink-3);
}

button.arch-node {
  cursor: pointer;
}

button.arch-node:hover,
button.arch-node:focus-visible {
  border-color: var(--tone, var(--ink));
}

.arch-node.is-active {
  border-color: var(--tone, var(--ink));
  background: var(--tone-tint, var(--paper-2));
}

/* Sits on the wire, so it needs the panel's own ground behind it. */
.arch-wire-label {
  position: absolute;
  transform: translate(-50%, -50%);
  padding: 0 0.3rem;
  font-size: 0.58rem;
  letter-spacing: 0.04em;
  color: var(--ink-3);
  background: var(--card);
  white-space: nowrap;
}

/* The figure's text alternative: the SVG is aria-hidden and the nodes alone do
   not convey the connections. */
.arch-caption {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

- [ ] **Step 5: Run it to verify it passes**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=Architecture`

Expected: PASS, 7 tests.

- [ ] **Step 6: Check no colour literal crept in**

Run: `grep -nE '#[0-9a-fA-F]{3,8}|rgba?\(' src/components/Architecture.css`

Expected: no output.

- [ ] **Step 7: Commit**

```bash
git add src/components/Architecture.js src/components/Architecture.css src/components/Architecture.test.js
git commit -m "feat: architecture diagram component"
```

---

## Task 5: The modal tab

Puts the diagram on the modal's media stage behind a toggle that only exists when there is something to show.

**Files:**
- Modify: `src/SiteContext.js`, `src/components/Projects.js`, `src/components/Projects.css`
- Create: `src/components/Projects.test.js`

**Interfaces:**
- Consumes: `architectureFor` (Task 3), `Architecture` (Task 4).
- Produces: `openProject(project, tab)` where `tab` is `"shots"` or `"arch"`, and `projectTab` on the context. Task 6 uses both.

- [ ] **Step 1: Write the failing test**

Create `src/components/Projects.test.js`:

```js
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

const openModalFor = async (name) => {
  await userEvent.click(screen.getAllByRole('button', { name: new RegExp(`view details for ${name}`, 'i') })[0]);
  return screen.getByRole('dialog');
};

test('a project with an architecture offers the toggle, opening on screenshots', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');

  const shots = within(modal).getByRole('tab', { name: /screenshots/i });
  const arch = within(modal).getByRole('tab', { name: /architecture/i });

  expect(shots).toHaveAttribute('aria-selected', 'true');
  expect(arch).toHaveAttribute('aria-selected', 'false');
});

test('the toggle swaps the stage for the diagram', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');

  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

  expect(within(modal).getByRole('button', { name: /medusajs v2 api/i })).toBeInTheDocument();
  expect(within(modal).queryByRole('button', { name: /next image/i })).not.toBeInTheDocument();
});

test('a project without an architecture shows no toggle at all', async () => {
  render(<App />);
  const modal = await openModalFor('Esorpa Inc Corporate Website');
  expect(within(modal).queryByRole('tab')).not.toBeInTheDocument();
});

test('arrow keys do not change the image while the diagram is showing', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

  await userEvent.keyboard('{ArrowRight}');

  // still on the diagram, and nothing threw trying to advance a hidden carousel
  expect(within(modal).getByRole('button', { name: /medusajs v2 api/i })).toBeInTheDocument();
});

test('reopening a project starts on screenshots again', async () => {
  render(<App />);
  let modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));
  await userEvent.click(within(modal).getByRole('button', { name: /^close$/i }));

  modal = await openModalFor('Secret Sale');
  expect(within(modal).getByRole('tab', { name: /screenshots/i })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});

test('clicking a diagram node filters the grid by that technology', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

  await userEvent.click(within(modal).getByRole('button', { name: /meilisearch/i }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  expect(screen.getByRole('button', { name: /stop filtering by meilisearch/i })).toBeInTheDocument();
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=Projects`

Expected: FAIL — no element with role `tab` is found.

- [ ] **Step 3: Let the context carry an opening tab**

In `src/SiteContext.js`:

Replace the `selectedProject` state declaration (line 73) with:

```js
  const [selectedProject, setSelectedProject] = useState(null);
  const [projectTab, setProjectTab] = useState('shots');
```

Replace `openProject` (lines 107-110) with:

```js
  // The second argument lets the command palette open a project straight onto
  // its diagram; everything else opens on the screenshots.
  const openProject = useCallback((project, tab = 'shots') => {
    setSelectedProject(project);
    setProjectTab(tab);
    setScrollLock('modal', true);
  }, []);
```

Add `projectTab` to both the `value` object and its dependency array, next to `selectedProject` in each:

```js
      selectedProject,
      projectTab,
      openProject,
```

```js
      selectedProject,
      projectTab,
      openProject,
```

- [ ] **Step 4: Render the toggle and the panel**

In `src/components/Projects.js`:

Add the imports, after the `useSite` import on line 23:

```js
import { architectureFor } from "../data/architectures";
import Architecture from "./Architecture";
```

Pull `projectTab` out of the context in the destructuring block that starts on line 123, right after `selectedProject`:

```js
    selectedProject,
    projectTab,
```

Add tab state beside the other `useState` calls (line 139):

```js
  const [mediaTab, setMediaTab] = useState("shots");
```

Immediately after the state declarations, derive the record and keep the tab honest:

```js
  // The record for whatever is open, and the tab it should be showing. A
  // project with no architecture can never land on the diagram tab.
  const selectedArchitecture = selectedProject
    ? architectureFor(selectedProject.id)
    : undefined;
  const activeTab = selectedArchitecture ? mediaTab : "shots";
```

In `openProjectModal` (line 175), replace the body with:

```js
  const openProjectModal = (project, tab = "shots") => {
    setCurrentImageIndex(0);
    setMediaTab(tab);
    openProject(project, tab);
  };
```

Add an effect directly below it, so a project opened from the command palette lands on the tab the palette asked for:

```js
  useEffect(() => {
    setMediaTab(projectTab);
  }, [selectedProject, projectTab]);
```

In the modal keyboard effect (line 200), guard the image navigation:

```js
    const handleKeyPress = (e) => {
      if (e.key === "Escape") closeProjectModal();
      if (activeTab !== "shots") return;
      if (e.key === "ArrowLeft") navigateImage("prev");
      if (e.key === "ArrowRight") navigateImage("next");
    };
```

and add `activeTab` to that effect's dependency array:

```js
  }, [selectedProject, closeProjectModal, navigateImage, activeTab]);
```

In the modal JSX, replace the whole `<div className="modal-image-section">` element (lines 648-710) with:

```jsx
                  <div className="modal-image-section">
                    {selectedArchitecture && (
                      <div className="media-tabs" role="tablist" aria-label="Project media">
                        <button
                          type="button"
                          role="tab"
                          className={`media-tab ${activeTab === "shots" ? "is-active" : ""}`}
                          aria-selected={activeTab === "shots"}
                          onClick={() => setMediaTab("shots")}
                        >
                          Screenshots
                        </button>
                        <button
                          type="button"
                          role="tab"
                          className={`media-tab ${activeTab === "arch" ? "is-active" : ""}`}
                          aria-selected={activeTab === "arch"}
                          onClick={() => setMediaTab("arch")}
                        >
                          Architecture
                        </button>
                      </div>
                    )}

                    {activeTab === "arch" ? (
                      <div className="arch-frame">
                        <Architecture
                          architecture={selectedArchitecture}
                          activeTechs={techFilters}
                          onSelectTech={toggleTechFromModal}
                        />
                      </div>
                    ) : selectedProject.images && selectedProject.images.length > 0 ? (
                      <>
                        <div className="modal-stage">
                          <ModalImage
                            src={selectedProject.images[currentImageIndex]}
                            alt={`${selectedProject.title} — ${currentImageIndex + 1} of ${selectedProject.images.length}`}
                            title={selectedProject.title}
                          />

                          {selectedProject.images.length > 1 && (
                            <>
                              <button
                                className="modal-nav-btn prev"
                                onClick={() => navigateImage("prev")}
                                aria-label="Previous image"
                              >
                                <FaChevronLeft />
                              </button>
                              <button
                                className="modal-nav-btn next"
                                onClick={() => navigateImage("next")}
                                aria-label="Next image"
                              >
                                <FaChevronRight />
                              </button>
                              <span className="modal-image-counter">
                                {pad(currentImageIndex + 1)} / {pad(selectedProject.images.length)}
                              </span>
                            </>
                          )}
                        </div>

                        {selectedProject.images.length > 1 && (
                          <div className="modal-thumbnails">
                            {selectedProject.images.map((img, idx) => (
                              <button
                                key={img}
                                className={`modal-thumbnail ${currentImageIndex === idx ? "active" : ""}`}
                                onClick={() => setCurrentImageIndex(idx)}
                                aria-label={`Show image ${idx + 1}`}
                              >
                                <img
                                  src={img}
                                  alt=""
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                  }}
                                />
                              </button>
                            ))}
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="modal-stage">
                        <ProjectPlaceholder
                          title={selectedProject.title}
                          className="modal-placeholder"
                        />
                      </div>
                    )}
                  </div>
```

- [ ] **Step 5: Style the toggle and the frame**

Append to `src/components/Projects.css`:

```css
/* --- Architecture tab ----------------------------------------------------
   The toggle only exists for projects that have a diagram, so it has to sit
   above the stage without reserving height when it is absent. */

.media-tabs {
  display: flex;
  gap: 0.25rem;
  padding: 0.6rem 0.75rem 0;
}

.media-tab {
  padding: 0.3rem 0.6rem;
  font-size: 0.7rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-3);
  background: none;
  border: var(--rule-w) solid transparent;
  border-radius: var(--radius);
  cursor: pointer;
}

.media-tab:hover {
  color: var(--ink);
}

.media-tab.is-active {
  color: var(--ink);
  border-color: var(--rule-strong);
  background: var(--paper-2);
}

/* The diagram is a fixed pixel size, so the frame scrolls rather than
   squashing it. At the sizes the data tests allow it should never need to. */
.arch-frame {
  flex: 1;
  display: grid;
  place-items: center;
  overflow: auto;
  padding: 1rem;
}

@media (max-width: 900px) {
  .arch-frame {
    place-items: start center;
  }
}
```

- [ ] **Step 6: Run the full suite**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, all files.

- [ ] **Step 7: Commit**

```bash
git add src/SiteContext.js src/components/Projects.js src/components/Projects.css src/components/Projects.test.js
git commit -m "feat: architecture tab on the project modal"
```

---

## Task 6: Discoverability

A tab nobody knows about is a tab nobody opens. Two small affordances, both plain text so they survive the `index` and `console` layout modes.

**Files:**
- Modify: `src/components/Projects.js`, `src/components/Projects.css`, `src/components/CommandPalette.js`
- Modify: `src/components/Projects.test.js`

**Interfaces:**
- Consumes: `architectureFor`, `openProject(project, tab)` from Tasks 3 and 5.

- [ ] **Step 1: Write the failing test**

Append to `src/components/Projects.test.js`:

First extend the import block at the top of the file:

```js
import { projects, selectProjects } from '../data/projects';
import { architectureFor } from '../data/architectures';
```

Then append the tests:

```js
test('every card whose project has a diagram carries the marker', () => {
  render(<App />);

  // The unfiltered grid hides featured work, so the expected count is the
  // projects in the grid that have a record — not all twelve.
  const expected = selectProjects().filter((p) => architectureFor(p.id)).length;

  expect(expected).toBeGreaterThan(0);
  expect(screen.getAllByText(/^architecture$/i)).toHaveLength(expected);
});

test('a card whose project has no diagram carries no marker', () => {
  render(<App />);

  const esorpa = projects.find((p) => p.id === 'esorpa');
  expect(architectureFor(esorpa.id)).toBeUndefined();

  const card = screen
    .getByRole('button', { name: `View details for ${esorpa.title}` })
    .closest('.project-card');
  expect(within(card).queryByText(/^architecture$/i)).not.toBeInTheDocument();
});

test('the palette can open a project straight onto its diagram', async () => {
  render(<App />);

  await userEvent.keyboard('{Meta>}k{/Meta}');
  // The palette input is labelled, not a combobox.
  await userEvent.type(
    screen.getByLabelText(/search projects, workflows, technologies/i),
    'Architecture'
  );
  await userEvent.keyboard('{Enter}');

  // Addressed by name: the palette is also a dialog.
  const modal = await screen.findByRole('dialog', {
    name: 'Secret Sale - E-commerce Platform',
  });
  expect(within(modal).getByRole('tab', { name: /architecture/i })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});
```

The last test relies on the architecture commands being built in `projects` order, so Secret Sale is the first match for the bare word "Architecture".

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=Projects`

Expected: FAIL — no element with the text "Architecture" on a card.

- [ ] **Step 3: Add the card marker**

In `src/components/Projects.js`, inside the `.projects-grid` map, replace the card type line (line 587):

```jsx
                <p className="card-type">{project.type}</p>
```

with:

```jsx
                <p className="card-type">
                  {project.type}
                  {architectureFor(project.id) && (
                    <span className="card-arch-flag">Architecture</span>
                  )}
                </p>
```

Append to `src/components/Projects.css`:

```css
/* Signals that this card's modal has a diagram behind the second tab. Plain
   inline text, so it survives the layout modes that drop card media. */
.card-arch-flag {
  margin-left: 0.5rem;
  padding-left: 0.5rem;
  border-left: var(--rule-w) solid var(--rule);
  color: var(--tone, var(--ink-3));
}
```

- [ ] **Step 4: Add the palette entries**

In `src/components/CommandPalette.js`, add the import alongside the other data imports:

```js
import { architectureFor } from "../data/architectures";
```

Find the project commands block (around line 87) that builds `project-${project.title}` entries. Directly after that array, add a second one:

```js
    const architectureCommands = projects
      .filter((project) => architectureFor(project.id))
      .map((project) => ({
        id: `architecture-${project.id}`,
        group: "Projects",
        label: `Architecture — ${project.title}`,
        hint: "System diagram",
        icon: <FaArrowRight />,
        run: () => openProject(project, "arch"),
      }));
```

Then include `architectureCommands` in the array that feeds `sections` (around line 200), immediately after the project commands.

- [ ] **Step 5: Run the full suite**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, all files.

- [ ] **Step 6: Commit**

```bash
git add src/components/Projects.js src/components/Projects.css src/components/CommandPalette.js src/components/Projects.test.js
git commit -m "feat: surface architecture diagrams on cards and in the palette"
```

---

## Task 7: The remaining eleven records

Pure content. The tests from Task 3 already constrain the shape; what they cannot check is whether the diagrams are *true*.

**AUTHOR REVIEW GATE: these eleven are drafted from each project's description and stack, not from source. They are claims about real systems. Do not merge this task without the author confirming each one.**

**Files:**
- Modify: `src/data/architectures.js`

- [ ] **Step 1: Add the eleven records**

In `src/data/architectures.js`, add these inside the `architectures` object, after `secret-sale`:

```js
  "rectron-summit": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "app", label: "Summit App", tech: "React Native" },
          { id: "admin", label: "Admin Panel", tech: "React Admin Panel" },
        ],
      },
      { label: "Service", nodes: [{ id: "api", label: "Node.js API", tech: "Node.js" }] },
      {
        label: "Firebase",
        nodes: [
          { id: "fs", label: "Firestore", tech: "Firebase" },
          { id: "storage", label: "Cloud Storage", tech: "Firebase" },
          { id: "fcm", label: "Cloud Messaging", tech: "Firebase" },
        ],
      },
    ],
    edges: [
      ["app", "api"],
      ["admin", "api"],
      ["api", "fs"],
      ["api", "storage"],
      ["api", "fcm", "push"],
    ],
  },

  "comic-con-africa": {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Event App", tech: "Expo" }] },
      {
        label: "Services",
        nodes: [
          { id: "strapi", label: "Strapi CMS", tech: "Strapi CMS" },
          { id: "cognito", label: "AWS Cognito", tech: "AWS Cognito" },
          { id: "fs", label: "Firestore", tech: "Firebase" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "sdb", label: "Content store" },
          { id: "howler", label: "Howler tickets", tech: "Howler API", kind: "external" },
          { id: "quests", label: "Quest state" },
        ],
      },
    ],
    edges: [
      ["app", "strapi"],
      ["app", "cognito"],
      ["app", "fs"],
      ["strapi", "sdb"],
      ["strapi", "howler", "tickets"],
      ["fs", "quests"],
    ],
  },

  "cricut-ambassador": {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Ambassador App", tech: "Expo" }] },
      {
        label: "Services",
        nodes: [
          { id: "strapi", label: "Strapi CMS", tech: "Strapi CMS" },
          { id: "regional", label: "Regional APIs", tech: "Multi-region APIs" },
          { id: "fb", label: "Firebase", tech: "Firebase" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "sdb", label: "Content store" },
          { id: "push", label: "Push delivery", tech: "Push Notifications" },
          { id: "wallet", label: "Bank payouts", kind: "external" },
        ],
      },
    ],
    edges: [
      ["app", "strapi"],
      ["app", "regional"],
      ["app", "fb"],
      ["strapi", "sdb"],
      ["fb", "push"],
      ["regional", "wallet", "payouts"],
    ],
  },

  "vaya-x": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "app", label: "Rider & Driver", tech: "Expo" },
          { id: "dash", label: "Fleet Dashboard", tech: "React" },
        ],
      },
      {
        label: "Services",
        nodes: [
          { id: "fns", label: "Cloud Functions", tech: "Cloud Functions" },
          { id: "fs", label: "Firestore", tech: "Firebase" },
          { id: "maps", label: "Google Maps", tech: "Google Maps", kind: "external" },
        ],
      },
      {
        label: "Integrations",
        nodes: [
          { id: "pay", label: "Payment gateways", tech: "Multi-payment APIs", kind: "external" },
          { id: "push", label: "Notifications" },
        ],
      },
    ],
    edges: [
      ["app", "fns"],
      ["app", "fs"],
      ["app", "maps"],
      ["dash", "fns"],
      ["dash", "fs"],
      ["fns", "pay", "checkout"],
      ["fns", "push"],
    ],
  },

  joj: {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Festival App", tech: "React Native" }] },
      {
        label: "Services",
        nodes: [
          { id: "api", label: "Node.js API", tech: "Node.js" },
          { id: "fs", label: "Firestore", tech: "Firebase" },
        ],
      },
      {
        label: "Integrations",
        nodes: [
          { id: "howler", label: "Howler tickets", tech: "Howler API", kind: "external" },
          { id: "push", label: "Notifications" },
        ],
      },
    ],
    edges: [
      ["app", "api"],
      ["app", "fs"],
      ["api", "howler", "tickets"],
      ["fs", "push"],
    ],
  },

  "equity-bank-portal": {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "Angular Portal", tech: "Angular 7" }] },
      {
        label: "Service",
        nodes: [
          { id: "api", label: "Spring Boot API", tech: "Spring Boot" },
          { id: "jwt", label: "JWT auth", tech: "JWT" },
        ],
      },
      {
        label: "Data",
        nodes: [
          { id: "mysql", label: "MySQL", tech: "MySQL" },
          { id: "mongo", label: "MongoDB", tech: "MongoDB" },
          { id: "fb", label: "Firebase", tech: "Firebase" },
        ],
      },
    ],
    edges: [
      ["web", "api"],
      ["web", "jwt"],
      ["api", "mysql"],
      ["api", "mongo"],
      ["jwt", "fb"],
    ],
  },

  "poster-builder": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "app", label: "Poster Editor", tech: "React" },
          { id: "canvas", label: "Fabric.js canvas", tech: "Fabric.js" },
        ],
      },
      {
        label: "Services",
        nodes: [
          { id: "fns", label: "Cloud Functions", tech: "Cloud Functions" },
          { id: "fb", label: "Firestore & Auth", tech: "Firebase" },
        ],
      },
      {
        label: "Integrations",
        nodes: [
          { id: "openai", label: "OpenAI", tech: "OpenAI API", kind: "external" },
          { id: "fonts", label: "Google Fonts", tech: "Google Fonts API", kind: "external" },
          { id: "storage", label: "Cloud Storage", tech: "Firebase" },
        ],
      },
    ],
    edges: [
      ["app", "fb"],
      ["app", "fns"],
      ["canvas", "fns", "export"],
      ["fns", "openai", "templates"],
      ["fns", "fonts"],
      ["fb", "storage"],
    ],
  },

  "whatsapp-bot": {
    layers: [
      { label: "User", nodes: [{ id: "wa", label: "WhatsApp user" }] },
      {
        label: "Platform",
        nodes: [
          { id: "meta", label: "WhatsApp Cloud", tech: "Meta WhatsApp API", kind: "external" },
        ],
      },
      {
        label: "Ingress",
        nodes: [
          { id: "ngrok", label: "ngrok tunnel", tech: "ngrok" },
          { id: "hook", label: "Webhook endpoint", tech: "Webhooks" },
        ],
      },
      {
        label: "Bot",
        nodes: [
          { id: "srv", label: "Express server", tech: "Express" },
          { id: "cmds", label: "Command handlers", tech: "Node.js" },
        ],
      },
    ],
    edges: [
      ["wa", "meta", "message"],
      ["meta", "ngrok"],
      ["meta", "hook"],
      ["ngrok", "srv"],
      ["hook", "cmds"],
    ],
  },

  jaride: {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "web", label: "WordPress site", tech: "WordPress" },
          { id: "apps", label: "iOS & Android", tech: "Mobile Apps" },
        ],
      },
      {
        label: "Services",
        nodes: [
          { id: "api", label: "Multi-service API", tech: "Multi-service API" },
          { id: "php", label: "PHP backend", tech: "PHP" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "db", label: "MySQL" },
          { id: "pay", label: "Credits & payments", tech: "Payment Integration", kind: "external" },
        ],
      },
    ],
    edges: [
      ["web", "api"],
      ["web", "php"],
      ["apps", "api"],
      ["api", "db"],
      ["api", "pay"],
      ["php", "db"],
    ],
  },

  jacasa: {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "WordPress site", tech: "WordPress" }] },
      {
        label: "Services",
        nodes: [
          { id: "listings", label: "Real Estate API", tech: "Real Estate API" },
          { id: "booking", label: "Booking System", tech: "Booking System" },
          { id: "geo", label: "Location search", tech: "Geolocation" },
        ],
      },
      { label: "Data", nodes: [{ id: "db", label: "MySQL" }] },
    ],
    edges: [
      ["web", "listings"],
      ["web", "booking"],
      ["web", "geo"],
      ["listings", "db"],
      ["booking", "db"],
      ["geo", "db"],
    ],
  },

  "jaride-eat": {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "WordPress store", tech: "WordPress" }] },
      {
        label: "Services",
        nodes: [
          { id: "orders", label: "Food Delivery API", tech: "Food Delivery API" },
          { id: "inv", label: "Inventory", tech: "Inventory Management" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "db", label: "MySQL" },
          { id: "pay", label: "Payments", tech: "Payment Integration", kind: "external" },
        ],
      },
    ],
    edges: [
      ["web", "orders"],
      ["web", "inv"],
      ["orders", "db"],
      ["orders", "pay", "checkout"],
      ["inv", "db"],
    ],
  },
```

- [ ] **Step 2: Run the integrity tests**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=architectures`

Expected: PASS. Every failure message names the record and node at fault — fix the data, never the rule.

- [ ] **Step 3: Run the full suite**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, all files.

- [ ] **Step 4: Look at all twelve in a browser**

Run: `npm start`, then open each of the twelve projects and switch to Architecture. Check for: labels that clip, edges that pass under a node, and a diagram wider than its frame. Check at least one in a dark theme (Shift+T) and one at phone width.

- [ ] **Step 5: AUTHOR REVIEW — do not skip**

Walk the author through each of the eleven drafted diagrams and correct anything wrong. This is the only gate on accuracy; no test can tell a plausible diagram from a true one.

- [ ] **Step 6: Commit**

```bash
git add src/data/architectures.js
git commit -m "feat: architecture records for the remaining eleven projects"
```

---

## Verification

After Task 7, confirm all of the following:

- [ ] `CI=true npx react-scripts test --watchAll=false` passes with no failures.
- [ ] `grep -nE '#[0-9a-fA-F]{3,8}|rgba?\(' src/components/Architecture.css` prints nothing.
- [ ] `npm run build` completes with no new warnings.
- [ ] `grep -c 'monospace\|--mono' src/components/Architecture.css` prints `0`.
- [ ] Opening a project with no architecture (Esorpa, any Strapi plugin) shows no tab and looks exactly as it did before.
- [ ] Clicking a diagram node closes the modal, filters the grid, and scrolls to the filter bar.

---

# Addendum — 2026-08-09

Two changes requested by the author after Tasks 1-7 landed.

1. **No service or software names in the diagrams.** Node labels become role
   descriptions, and the `tech` field is dropped entirely — including from
   tooltips and the accessibility tree, not merely made less prominent.
2. **Better and more interactive.** Dropping `tech` removes the click-to-filter
   interaction, so the interactivity has to come from somewhere that names no
   products.

The structure of all twelve records — layers, edges, adjacency, node ids — is
unchanged. Only labels change, and `tech` goes away.

**Note on the disclosure inconsistency:** each project's `technologies` array is
still published on the same page, in the card chips and the modal's "Built with"
block. The diagrams no longer name products; the rest of the site still does.
That is the author's call and is recorded here so it is not mistaken for an
oversight.

---

## Task 8: Generic labels, no tech

Pure content plus the guards that keep it that way.

**Files:**
- Modify: `src/data/architectures.js`, `src/data/architectures.test.js`
- Modify: `src/components/Architecture.js`, `src/components/Architecture.test.js`
- Modify: `src/components/Projects.js`, `src/components/Projects.test.js`

**Interfaces:**
- Produces: `<Architecture architecture={record} />` — the `activeTechs` and
  `onSelectTech` props are removed. Task 9 builds on this signature.
- Every node loses `tech`. Nodes render as non-interactive `<div>`s until Task 9.

- [ ] **Step 1: Write the failing guards**

In `src/data/architectures.test.js`, replace the test named
`every node tech appears verbatim in that project stack` with these two. The old
one guarded a field that no longer exists; these guard the decision that removed
it.

```js
  // The disclosure decision: diagrams describe roles, never products. `tech`
  // also surfaced the product name in a tooltip and in the accessibility tree,
  // so it goes entirely rather than being hidden.
  test('no node declares a tech', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          expect(`${id}/${node.id}: ${'tech' in node ? 'HAS TECH' : 'clean'}`)
            .toBe(`${id}/${node.id}: clean`);
        });
      });
    });
  });

  // Curated rather than derived from `technologies`: that array holds generic
  // entries too ("Booking System", "Payment Integration"), and matching against
  // it would reject legitimate role labels.
  const PRODUCT_NAMES = [
    'Next.js', 'MedusaJS', 'Medusa', 'PostgreSQL', 'Postgres', 'Redis',
    'Meilisearch', 'Stripe', 'PayFast', 'SendGrid', 'Firebase', 'Firestore',
    'Strapi', 'Cognito', 'AWS', 'Howler', 'Expo', 'React', 'Angular',
    'Spring', 'MongoDB', 'MySQL', 'WordPress', 'PHP', 'Node.js', 'Express',
    'ngrok', 'Meta', 'WhatsApp', 'OpenAI', 'Google', 'Fabric', 'Material-UI',
    'jQuery', 'Docker', 'TypeScript', 'Tailwind', 'Shadcn', 'Sentry',
    'Payload', 'Cricut', 'Zoom',
  ];

  test('no label or layer caption names a product', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        const texts = [layer.label, ...layer.nodes.map((n) => n.label)];
        texts.forEach((text) => {
          const hit = PRODUCT_NAMES.find((name) =>
            text.toLowerCase().includes(name.toLowerCase())
          );
          expect(`${id}: "${text}" ${hit ? `NAMES ${hit}` : 'is generic'}`)
            .toBe(`${id}: "${text}" is generic`);
        });
      });
    });
  });
```

- [ ] **Step 2: Run them to verify they fail**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=architectures`

Expected: FAIL — both new tests, naming `secret-sale/store` (has tech) and
`"Storefront"`/`"PostgreSQL"` (names products) among many others.

- [ ] **Step 3: Rewrite the twelve records**

Replace the whole `architectures` object in `src/data/architectures.js`. Node
ids, edges and layer order are unchanged — only `label`, layer `label`, and the
removal of `tech`.

```js
export const architectures = {
  "secret-sale": {
    layers: [
      { label: "Client", nodes: [
          { id: "store", label: "Storefront" },
          { id: "pos", label: "Admin & POS" },
          { id: "camp", label: "Campaign CMS" } ] },
      { label: "Service", nodes: [{ id: "api", label: "Commerce API" }] },
      { label: "Data & integrations", nodes: [
          { id: "pg", label: "Relational store" },
          { id: "redis", label: "Cache" },
          { id: "meili", label: "Search index" },
          { id: "pay", label: "Payment gateways", kind: "external" } ] },
    ],
    edges: [
      ["store", "api"], ["pos", "api"], ["camp", "api"],
      ["api", "pg"], ["api", "redis"], ["api", "meili", "index"],
      ["api", "pay", "checkout"],
    ],
  },

  "rectron-summit": {
    layers: [
      { label: "Client", nodes: [
          { id: "app", label: "Event app" },
          { id: "admin", label: "Admin panel" } ] },
      { label: "Service", nodes: [{ id: "api", label: "API server" }] },
      { label: "Backend services", nodes: [
          { id: "fs", label: "Document store" },
          { id: "storage", label: "File storage" },
          { id: "fcm", label: "Push delivery" } ] },
    ],
    edges: [
      ["app", "api"], ["admin", "api"],
      ["api", "fs"], ["api", "storage"], ["api", "fcm", "push"],
    ],
  },

  "comic-con-africa": {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Event app" }] },
      { label: "Services", nodes: [
          { id: "strapi", label: "Headless CMS" },
          { id: "cognito", label: "Identity provider" },
          { id: "fs", label: "Document store" } ] },
      { label: "Data & integrations", nodes: [
          { id: "sdb", label: "Content store" },
          { id: "howler", label: "Ticketing partner", kind: "external" },
          { id: "quests", label: "Quest state" } ] },
    ],
    edges: [
      ["app", "strapi"], ["app", "cognito"], ["app", "fs"],
      ["strapi", "sdb"], ["strapi", "howler", "tickets"], ["fs", "quests"],
    ],
  },

  "cricut-ambassador": {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Ambassador app" }] },
      { label: "Services", nodes: [
          { id: "strapi", label: "Headless CMS" },
          { id: "regional", label: "Regional APIs" },
          { id: "fb", label: "Realtime backend" } ] },
      { label: "Data & integrations", nodes: [
          { id: "sdb", label: "Content store" },
          { id: "push", label: "Push delivery" },
          { id: "wallet", label: "Bank payouts", kind: "external" } ] },
    ],
    edges: [
      ["app", "strapi"], ["app", "regional"], ["app", "fb"],
      ["strapi", "sdb"], ["fb", "push"], ["regional", "wallet", "payouts"],
    ],
  },

  "vaya-x": {
    layers: [
      { label: "Client", nodes: [
          { id: "app", label: "Rider & driver" },
          { id: "dash", label: "Fleet dashboard" } ] },
      { label: "Services", nodes: [
          { id: "fns", label: "Serverless functions" },
          { id: "fs", label: "Document store" },
          { id: "maps", label: "Maps provider", kind: "external" } ] },
      { label: "Integrations", nodes: [
          { id: "pay", label: "Payment gateways", kind: "external" },
          { id: "push", label: "Notifications" } ] },
    ],
    edges: [
      ["app", "fns"], ["app", "fs"], ["app", "maps"],
      ["dash", "fns"], ["dash", "fs"],
      ["fns", "pay", "checkout"], ["fns", "push"],
    ],
  },

  joj: {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Festival app" }] },
      { label: "Services", nodes: [
          { id: "api", label: "API server" },
          { id: "fs", label: "Document store" } ] },
      { label: "Integrations", nodes: [
          { id: "howler", label: "Ticketing partner", kind: "external" },
          { id: "push", label: "Notifications" } ] },
    ],
    edges: [
      ["app", "api"], ["app", "fs"],
      ["api", "howler", "tickets"], ["fs", "push"],
    ],
  },

  "equity-bank-portal": {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "Web portal" }] },
      { label: "Service", nodes: [
          { id: "api", label: "Application API" },
          { id: "jwt", label: "Token auth" } ] },
      { label: "Data", nodes: [
          { id: "mysql", label: "Relational store" },
          { id: "mongo", label: "Document store" },
          { id: "notify", label: "Notification service" } ] },
    ],
    edges: [
      ["web", "api"], ["web", "jwt"],
      ["api", "mysql"], ["api", "mongo"], ["api", "notify"],
    ],
  },

  "poster-builder": {
    layers: [
      { label: "Client", nodes: [
          { id: "app", label: "Editor app" },
          { id: "canvas", label: "Canvas engine" } ] },
      { label: "Services", nodes: [
          { id: "fns", label: "Serverless functions" },
          { id: "fb", label: "Auth & datastore" } ] },
      { label: "Integrations", nodes: [
          { id: "openai", label: "AI text service", kind: "external" },
          { id: "fonts", label: "Font service", kind: "external" },
          { id: "storage", label: "File storage" } ] },
    ],
    edges: [
      ["app", "fb"], ["app", "fns"], ["canvas", "fns", "export"],
      ["fns", "openai", "templates"], ["fns", "fonts"], ["fb", "storage"],
    ],
  },

  "whatsapp-bot": {
    layers: [
      { label: "User", nodes: [{ id: "wa", label: "Messaging user" }] },
      { label: "Platform", nodes: [
          { id: "meta", label: "Messaging platform", kind: "external" } ] },
      { label: "Ingress", nodes: [
          { id: "ngrok", label: "Tunnel" },
          { id: "hook", label: "Webhook endpoint" } ] },
      { label: "Bot", nodes: [
          { id: "srv", label: "HTTP server" },
          { id: "cmds", label: "Command handlers" } ] },
    ],
    edges: [
      ["wa", "meta", "message"], ["meta", "ngrok"], ["meta", "hook"],
      ["ngrok", "srv"], ["hook", "cmds"],
    ],
  },

  jaride: {
    layers: [
      { label: "Client", nodes: [
          { id: "web", label: "Web platform" },
          { id: "apps", label: "Mobile apps" } ] },
      { label: "Services", nodes: [
          { id: "api", label: "Service API" },
          { id: "php", label: "Application backend" } ] },
      { label: "Data & integrations", nodes: [
          { id: "db", label: "Relational store" },
          { id: "pay", label: "Payments & credits", kind: "external" } ] },
    ],
    edges: [
      ["web", "api"], ["web", "php"], ["apps", "api"],
      ["api", "db"], ["api", "pay"], ["php", "db"],
    ],
  },

  jacasa: {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "Web platform" }] },
      { label: "Services", nodes: [
          { id: "listings", label: "Listings API" },
          { id: "booking", label: "Booking service" },
          { id: "geo", label: "Location search" } ] },
      { label: "Data", nodes: [{ id: "db", label: "Relational store" }] },
    ],
    edges: [
      ["web", "listings"], ["web", "booking"], ["web", "geo"],
      ["listings", "db"], ["booking", "db"], ["geo", "db"],
    ],
  },

  "jaride-eat": {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "Web storefront" }] },
      { label: "Services", nodes: [
          { id: "orders", label: "Ordering API" },
          { id: "inv", label: "Inventory service" } ] },
      { label: "Data & integrations", nodes: [
          { id: "db", label: "Relational store" },
          { id: "pay", label: "Payments", kind: "external" } ] },
    ],
    edges: [
      ["web", "orders"], ["web", "inv"],
      ["orders", "db"], ["orders", "pay", "checkout"], ["inv", "db"],
    ],
  },
};
```

Also update the module's header comment: the third rule is no longer "a node's
`tech` must appear verbatim" but "no node declares a `tech`, and no label names a
product". Say why in one line — these are client systems and the diagrams
describe roles.

One structural change rides along: `equity-bank-portal`'s edge `["jwt", "fb"]`
became `["api", "notify"]`, and the node id `fb` became `notify`. A review flagged
the original as reading oddly — an auth node feeding a data store. `jwt` stays
connected through `["web", "jwt"]`, so the no-orphan rule still holds.

- [ ] **Step 4: Drop the props from the component**

In `src/components/Architecture.js`:

- Change the signature to `const Architecture = ({ architecture }) => {`.
- Delete the `activeTechs` and `onSelectTech` parameters and every use of them.
- Delete the `<button>` branch of the node map entirely. Every node now renders
  as the `<div>` branch:

```jsx
      {nodes.map((node) => (
        <div
          key={node.id}
          className={`arch-node ${node.kind === 'external' ? 'is-external' : ''}`}
          style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
        >
          {node.label}
        </div>
      ))}
```

- Remove the now-unused `.is-active` rule and the `button.arch-node` rules from
  `src/components/Architecture.css`. Leave `.is-external` alone.

- [ ] **Step 5: Update the component's tests**

In `src/components/Architecture.test.js`:

- Remove `tech` from the `RECORD` fixture's nodes and remove the `onSelectTech`
  prop from every `render` call.
- Delete the three tests that covered tech-driven behaviour: the one asserting a
  node with a tech is a button that reports the tech, the one asserting a node
  with no tech is not interactive, and the one asserting a filtered node reads as
  pressed. They test a feature that no longer exists.
- Keep the layer-caption/edge-label test, the aria-hidden test, the marker-id
  uniqueness test, the duplicate-key regression test, and the
  `describeArchitecture` test. Update the `describeArchitecture` expectation only
  if the fixture's labels changed.
- Add one test in their place:

```js
test('no node is interactive now that tech is gone', () => {
  render(<Architecture architecture={RECORD} />);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});
```

- [ ] **Step 6: Update the modal's call site and test**

In `src/components/Projects.js`, the `<Architecture>` element loses both props:

```jsx
                        <Architecture architecture={selectedArchitecture} />
```

`toggleTechFromModal` stays — the modal's "Built with" chips still use it. Verify
that before deleting anything.

In `src/components/Projects.test.js`, delete the test that clicks a diagram node
and asserts the grid filters. That behaviour is gone. Do not replace it with a
weaker assertion; Task 9 adds tests for the interaction that replaces it.

- [ ] **Step 7: Run everything**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, all files, pristine output.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: describe architectures by role, not by product"
```

---

## Task 9: Connection highlighting

The interaction that replaces click-to-filter, and the visual polish that goes
with it. Hovering or focusing a node lights its direct connections and dims the
rest; clicking pins that state so it survives moving the pointer away.

**Files:**
- Modify: `src/components/Architecture.js`, `src/components/Architecture.css`,
  `src/components/Architecture.test.js`

**Interfaces:**
- Consumes: `<Architecture architecture={record} />` from Task 8.
- Produces: no prop changes. The interaction is entirely internal.

- [ ] **Step 1: Write the failing tests**

Append to `src/components/Architecture.test.js`:

```js
const NET = {
  layers: [
    { label: 'Client', nodes: [
        { id: 'a', label: 'App' }, { id: 'b', label: 'Admin' } ] },
    { label: 'Service', nodes: [{ id: 'api', label: 'API' }] },
    { label: 'Data', nodes: [
        { id: 'db', label: 'Store' },
        { id: 'ext', label: 'Partner', kind: 'external' } ] },
  ],
  edges: [['a', 'api'], ['b', 'api'], ['api', 'db'], ['api', 'ext']],
};

const cls = (container, id) =>
  container.querySelector(`[data-node="${id}"]`).className;

test('nothing is dimmed until a node is engaged', () => {
  const { container } = render(<Architecture architecture={NET} />);
  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('hovering a node lights its neighbours and dims the rest', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'API' }));

  // api touches a, b, db and ext — everything here, so nothing dims
  expect(cls(container, 'api')).toContain('is-engaged');
  expect(cls(container, 'a')).toContain('is-lit');
  expect(cls(container, 'db')).toContain('is-lit');
  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('a leaf node dims everything it does not touch', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'App' }));

  expect(cls(container, 'a')).toContain('is-engaged');
  expect(cls(container, 'api')).toContain('is-lit');
  // b, db and ext are not adjacent to a
  expect(cls(container, 'b')).toContain('is-dimmed');
  expect(cls(container, 'db')).toContain('is-dimmed');
  expect(cls(container, 'ext')).toContain('is-dimmed');
});

test('unhovering clears the highlight', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.hover(node);
  await userEvent.unhover(node);

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('clicking pins the highlight so it survives unhover', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  await userEvent.unhover(node);

  expect(cls(container, 'b')).toContain('is-dimmed');
  expect(node).toHaveAttribute('aria-pressed', 'true');
});

test('clicking the pinned node again releases it', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  await userEvent.click(node);

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
  expect(node).toHaveAttribute('aria-pressed', 'false');
});

test('Escape releases a pinned node', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.click(screen.getByRole('button', { name: 'App' }));
  await userEvent.keyboard('{Escape}');

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('edges dim with the nodes they connect', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'App' }));

  const lit = container.querySelectorAll('path.arch-wire.is-lit');
  const dimmed = container.querySelectorAll('path.arch-wire.is-dimmed');
  expect(lit).toHaveLength(1);   // a -> api
  expect(dimmed).toHaveLength(3);
});

test('keyboard focus engages a node the same way hover does', () => {
  const { container } = render(<Architecture architecture={NET} />);

  screen.getByRole('button', { name: 'App' }).focus();

  expect(cls(container, 'a')).toContain('is-engaged');
  expect(cls(container, 'b')).toContain('is-dimmed');
});

test('a legend appears only when the record has an external node', () => {
  render(<Architecture architecture={NET} />);
  expect(screen.getByText(/third-party/i)).toBeInTheDocument();

  const noExternal = {
    layers: [
      { label: 'One', nodes: [{ id: 'x', label: 'X' }] },
      { label: 'Two', nodes: [{ id: 'y', label: 'Y' }] },
    ],
    edges: [['x', 'y']],
  };
  render(<Architecture architecture={noExternal} />);
  expect(screen.queryAllByText(/third-party/i)).toHaveLength(1);
});
```

Note the earlier test `no node is interactive now that tech is gone` from Task 8
must be **deleted** in this task — nodes become buttons again, this time to
control highlighting rather than filtering. Replace it with:

```js
test('every node is a button, and none of them filters anything', () => {
  render(<Architecture architecture={NET} />);
  expect(screen.getAllByRole('button')).toHaveLength(5);
});
```

- [ ] **Step 2: Run them to verify they fail**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=Architecture`

Expected: FAIL — no `data-node` attributes, no buttons, no legend.

- [ ] **Step 3: Add the interaction**

In `src/components/Architecture.js`:

Add state and the adjacency derivation, after the `architectureLayout` call:

```js
  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);

  // A pin outranks the pointer, so the highlight survives moving away from the
  // node that set it.
  const engaged = pinned ?? hovered;

  // Direct neighbours in both directions. One hop only: two hops lights most of
  // a small graph and stops meaning anything.
  const neighbours = useMemo(() => {
    if (!engaged) return null;
    const set = new Set([engaged]);
    edges.forEach((edge) => {
      if (edge.from === engaged) set.add(edge.to);
      if (edge.to === engaged) set.add(edge.from);
    });
    return set;
  }, [engaged, edges]);
```

Import `useMemo`, `useState` and `useCallback` from React alongside `useId`.

Release on Escape:

```js
  useEffect(() => {
    if (!pinned) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setPinned(null);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [pinned]);
```

Import `useEffect` too. Note this listener is added only while something is
pinned, so it cannot swallow the Escape that closes the project modal at any
other time. That ordering matters — the modal's own Escape handler is on
`document` as well.

A helper for the three-way class:

```js
  // null neighbours means nothing is engaged and everything renders plain.
  const state = (id) => {
    if (!neighbours) return '';
    if (id === engaged) return 'is-engaged';
    return neighbours.has(id) ? 'is-lit' : 'is-dimmed';
  };

  const edgeState = (edge) => {
    if (!neighbours) return '';
    return edge.from === engaged || edge.to === engaged ? 'is-lit' : 'is-dimmed';
  };
```

Apply `edgeState(edge)` to each `path.arch-wire`'s className and to each edge
label's className.

Replace the node map with buttons that drive the highlight:

```jsx
      {nodes.map((node) => (
        <button
          key={node.id}
          type="button"
          data-node={node.id}
          className={[
            'arch-node',
            node.kind === 'external' ? 'is-external' : '',
            state(node.id),
          ].filter(Boolean).join(' ')}
          style={{ left: node.x, top: node.y, width: node.w, height: node.h }}
          onMouseEnter={() => setHovered(node.id)}
          onMouseLeave={() => setHovered(null)}
          onFocus={() => setHovered(node.id)}
          onBlur={() => setHovered(null)}
          onClick={() => setPinned((current) => (current === node.id ? null : node.id))}
          aria-pressed={pinned === node.id}
          title={`Highlight what ${node.label} connects to`}
        >
          {node.label}
        </button>
      ))}
```

Add the legend after the nodes, before the figcaption:

```jsx
      {nodes.some((node) => node.kind === 'external') && (
        <p className="arch-legend">Dashed — third-party service</p>
      )}
```

The legend sits below the diagram, so extend the figure's height by its line box
rather than letting it overlap: give the wrapper `style={{ width }}` only and let
the inner positioned area carry the fixed `height`. Restructure minimally — a
`<div className="arch-stage" style={{ width, height }}>` holding the SVG, labels,
edge labels and nodes, with the legend and figcaption as siblings inside the
`<figure>`.

- [ ] **Step 4: Style it**

Append to `src/components/Architecture.css`. Still no colour literals.

```css
.arch-stage {
  position: relative;
}

/* Nodes are buttons again — this time they control the highlight, not a
   filter. Cursor stays default: there is nowhere to go. */
button.arch-node {
  cursor: pointer;
  font: inherit;
  font-size: 0.72rem;
}

.arch-node.is-engaged {
  border-color: var(--tone, var(--ink));
  background: var(--tone-tint, var(--paper-2));
  color: var(--ink);
}

.arch-node.is-lit {
  border-color: var(--tone, var(--ink));
}

.arch-node.is-dimmed,
.arch-wire.is-dimmed,
.arch-wire-label.is-dimmed {
  opacity: 0.24;
}

.arch-wire.is-lit {
  stroke: var(--tone, var(--ink));
  stroke-width: 1.5;
}

.arch-node,
.arch-wire,
.arch-wire-label {
  transition: opacity 0.15s var(--ease), border-color 0.15s var(--ease),
    background 0.15s var(--ease), stroke 0.15s var(--ease);
}

.arch-legend {
  margin: 0.75rem 0 0;
  font-size: 0.6rem;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--ink-4);
}

@media (prefers-reduced-motion: reduce) {
  .arch-node,
  .arch-wire,
  .arch-wire-label {
    transition: none;
  }
}
```

- [ ] **Step 5: Run and commit**

Run: `CI=true npx react-scripts test --watchAll=false`

Then: `grep -nE '#[0-9a-fA-F]{3,8}|rgba?\(' src/components/Architecture.css`
— expect no output.

```bash
git add -A
git commit -m "feat: highlight a node's connections on hover, focus and click"
```
