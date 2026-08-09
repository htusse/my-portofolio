# Project architecture diagrams — design

**Date:** 2026-08-09
**Status:** Approved, ready for planning
**Related:** `2026-08-09-layout-modes-design.md` (ten themes; this feature must survive all of them)

## Superseded — 2026-08-09

The author requested two changes after this document's design shipped (Tasks
1-7 below). See the plan's **Addendum — 2026-08-09**
(`docs/superpowers/plans/2026-08-09-architecture-diagrams.md`) for the full
task-by-task record (Tasks 8-9). This document is left as-is below rather than
rewritten; read it with the following corrections in mind:

- **No service or software names in the diagrams.** Every `tech` field
  described in this document — on nodes, in the record shape, in the "tech
  appears verbatim in the stack" rule, and in the coverage/testing tables — was
  removed entirely from the data, the component, and the accessibility tree.
  Node labels are now role descriptions ("Commerce API", "Relational store"),
  not product names ("MedusaJS v2 API", "PostgreSQL").
- **Click-to-filter is gone.** The behaviour this document describes under
  "Clicking a node with a `tech` toggles that technology filter…" no longer
  exists — there is nothing left to filter by once `tech` is removed.
- **Interaction is now connection highlighting**, not filtering: hovering or
  focusing a node lights its direct neighbours and dims the rest; clicking
  pins the highlight; Escape releases it.
- The fixture in "The record" below (`tech: "Next.js 15"`, `"PostgreSQL"`,
  etc.) and the `Architecture.test.js` row in "Testing" describing
  tech-driven buttons are both stale for the same reason.

Everything else here — the layout function, the geometry constants, the
layer/edge model, adjacency-only edges, the modal integration, and the
discoverability affordances — is unchanged and accurate.

## Goal

Give each substantial project a real architecture diagram — the actual systems
and the connections between them — reachable from the project modal that already
exists. The diagram is the thing an engineer reading this site wants and cannot
currently get: the screenshots show what it looked like, not how it was built.

## Scope

**In:** an optional `architecture` record per project; a pure layout function; an
SVG-plus-HTML renderer; a tab in the modal's media column; a card marker and a
command-palette entry; hand-authored architectures for 12 of the 17 projects.

**Out:** auto-derived diagrams, a diagramming dependency, a new page section, and
any new résumé content. This presents data about work already listed — it adds no
new claims about experience (the standing content-scope rule).

## Decisions

Four calls were settled before design, and the rest follows from them:

1. **Real, per-project.** Each diagram is hand-authored to reflect the actual
   system. A diagram auto-grouped from the `technologies` array would have no
   true edges, and a picture that implies connections that were never verified is
   worse than no picture.
2. **The modal's media stage.** The modal is already the single detail surface —
   cards, the featured spread and ⌘K all land there — so the diagram needs no new
   navigation, and the media column is the only place with room to draw.
3. **Data → deterministic SVG.** No new dependency. Mermaid would add ~1MB to a
   CRA bundle and would have to be fought into looking like this site across ten
   themes.
4. **Optional field.** Projects without an `architecture` render exactly as they
   do today — no toggle, no empty tab. A diagram of a single WordPress box is
   worse than no diagram.

## Architecture

### Where the data lives

`src/data/architectures.js`, a map from project id to architecture record.

`projects.js` is already 735 lines and carries the filtering, sorting and
tech-normalisation logic as well as the content. Twelve architecture records
would add roughly 300 more and bury that logic. A separate module keeps each file
about one thing, and means the renderer imports only the record it needs.

This requires **a stable `id` slug on every project**. Keying the map on the exact
title string would break the moment a title is edited, and the failure would be
silent — a diagram that quietly stops appearing. Ids also replace
`key={project.title}` in the grid. This is the one change that reaches beyond the
feature, and it is deliberate.

### The record

```js
"secret-sale": {
  layers: [
    { label: "Client", nodes: [
        { id: "web", label: "Next.js 15 Storefront", tech: "Next.js 15" },
        { id: "pos", label: "POS Admin" } ] },
    { label: "Service", nodes: [
        { id: "api", label: "MedusaJS v2 API", tech: "MedusaJS v2" } ] },
    { label: "Data & integrations", nodes: [
        { id: "pg", label: "PostgreSQL",  tech: "PostgreSQL" },
        { id: "rd", label: "Redis",       tech: "Redis" },
        { id: "ms", label: "Meilisearch", tech: "Meilisearch" },
        { id: "pay", label: "Stripe · PayFast", kind: "external" } ] },
  ],
  edges: [
    ["web", "api"], ["pos", "api"], ["camp", "api"],
    ["api", "pg"], ["api", "rd"], ["api", "ms", "index"],
    ["api", "pay", "checkout"],
  ],
}
```

- `layers` are ordered groups, drawn as rows top to bottom.
- A node's optional `tech` must be a string that appears verbatim in that
  project's `technologies` array. It makes the node clickable and ties the
  diagram into the filtering already on the site.
- `kind: "external"` sits on a **node**, not a layer, and draws dashed. External
  services hang off the same layer as the data stores that the service calls,
  because that is where they actually sit in the flow.
- An edge is `[from, to]` or `[from, to, label]`.

Layer labels are free text, but the house vocabulary is **Client / Service / Data
/ External**, so twelve diagrams read as one system rather than twelve.

### Flow direction: top to bottom

The modal is `min(1060px, 100%)` on a `1fr 1fr` grid, so the media column is
about 530px wide and about 600px tall. A left-to-right layer diagram needs
roughly 750px and would scroll horizontally on every project. Rows down the page
fit the tall, narrow box natively, survive the single-column mobile breakpoint
without horizontal scrolling, and read in the same direction as the existing
Workflows pipeline spine.

**Edges connect adjacent layers only** — the target's layer index must be exactly
one greater than the source's. This is stricter than it first appears necessary,
and the reason is geometric: an edge that skips a layer has to run its horizontal
segment straight through the intervening row of nodes. Restricting to adjacent
layers makes crossings impossible by construction, keeps the path router to a
single case, and forces each diagram to be modelled as a genuine flow rather than
a bag of associations. Enforced by test.

The practical consequence is that a Firebase app must place Firestore in the
layer directly below its client, which is honest — for those projects Firestore
*is* the backend, not a store behind one.

### Rendering: two pieces

**`src/architectureLayout.js`** — a pure function, `architecture` in, geometry
out:

```js
{ width, height,
  nodes:  [{ id, label, tech, kind, x, y, w, h }],
  labels: [{ text, x, y }],              // layer captions
  edges:  [{ d, label, labelX, labelY }] // SVG path data
}
```

No React, no DOM, no measurement. Every position is computed from constants, so
the geometry is deterministic and unit-testable on its own.

| Constant | Value |
|---|---|
| `NODE_W` / `NODE_H` | 104 / 52 |
| `GAP_X` (within a layer) | 12 |
| `GAP_Y` (between layers) | 56 |
| `LABEL_H` (layer caption) | 22 |
| `PAD` | 20 |
| `RADIUS` (elbow corner) | 6 |

Nodes in a layer are centred horizontally against the widest layer. Edges leave
the bottom edge of the source and enter the top edge of the target as an
orthogonal elbow with 6px rounded corners, or a straight line when the two are
vertically aligned.

A layer is capped at **4 nodes** and a node label at **22 characters**, both
test-enforced. These are what keep the diagram inside the modal: four nodes is
`4×104 + 3×12 + 2×20 = 492px`, against roughly 500px of usable column. They are
also editorial constraints — a five-node layer is a sign the diagram is trying to
describe too much, and no wrapping logic is needed at any layer.

Every node must appear in at least one edge (test-enforced). An unconnected box
is a claim with no relationship behind it, which is exactly the kind of filler
this feature exists to avoid.

**`src/components/Architecture.js`** — renders an `<svg>` containing **only the
connector paths and one arrowhead marker**, with the nodes and edge labels as
absolutely-positioned HTML on top of it.

This split is what makes the feature work:

- Nodes with a `tech` are real `<button>` elements — focusable, keyboard
  operable, announced correctly. SVG pseudo-buttons are none of those things.
- All text is HTML, so it inherits the page's type and needs no font handling
  inside the SVG.
- The SVG is therefore `aria-hidden`; the accessible content is the buttons
  themselves plus a visually-hidden `<figcaption>` generated from the data
  ("Client: Next.js 15 Storefront, POS Admin. Connects to Service: …").

The marker element gets a `useId()`-derived id so multiple diagrams can never
collide in the DOM.

Clicking a node with a `tech` toggles that technology filter and closes the
modal, reusing the existing `toggleTechFromModal` behaviour — the same
cross-reference the tech chips already provide.

### Modal integration

A segmented control sits above the stage, rendered **only** when the project has
an architecture:

```
[ Screenshots ]  [ Architecture ]
```

- Tab state is local to `Projects.js`, holding `"shots"` or `"arch"`.
- It resets to Screenshots whenever a project opens.
- The Architecture panel replaces `.modal-stage` in place, and the thumbnail
  strip below it is hidden while that tab is active — the thumbnails navigate
  images, which the diagram has none of.
- The modal's ArrowLeft/ArrowRight image navigation is **suppressed while the
  Architecture tab is active**; Escape still closes.
- The panel scrolls vertically within the media column when a diagram is taller
  than the stage, and horizontally in the rare 4-node-row case.

`SiteContext.openProject` grows an optional second argument, `openProject(project,
tab = "shots")`, exposed as `projectTab`, so the palette can open a project
directly onto its diagram.

### Discoverability

Two small affordances, so the tab is not something only a reader who opens a
modal and looks up will find:

- **Card marker** — a hairline `Architecture` label on cards that have one. Plain
  inline text, so it survives the `index` and `console` layout modes.
- **Palette entry** — a `Projects` group command, `Architecture — <title>`,
  running `openProject(project, "arch")`.

### Theme safety

Every stroke, fill and border is a token. No colour literal appears in
`Architecture.css`, which is the same rule the layout-modes work imposes.

| Element | Token |
|---|---|
| Node border / background / text | `--rule-strong` / `--card` / `--ink` |
| External node | dashed `--ink-4` |
| Node whose tech is actively filtered | `--tone` border, `--tone-tint` background |
| Connectors and arrowheads | `--rule-strong` |
| Layer caption | `--ink-3`, letterspaced caps — the existing masthead-label idiom |

Mono is not used anywhere in the diagram; per the standing rule it is reserved
for data, and these are labels. Ten themes therefore need no per-theme rules.

## Coverage

**Twelve projects get a diagram:** Secret Sale, Rectron Summit, Comic Con Africa,
Cricut Ambassador App, Vaya X, JOJ Mobile App, Equity Bank Data Portal, AmissihArt
Poster Builder, WhatsApp Business Bot, Jaride, JaCASA, Jaride Eat.

**Five do not:** Esorpa Inc (a static React site), Cricut Wishlist Plugin, and the
three Strapi plugins. Each is one box and a database; the diagram would be filler.

Secret Sale's record is derived from the actual `nexus-pos` source, which is in
the working directories. The other eleven are drafted from each project's
description and stack and **must be reviewed by the author before merge** — they
are claims about real systems, and a plausible-looking wrong diagram is the main
risk this feature carries.

## Testing

| File | Covers |
|---|---|
| `architectureLayout.test.js` | Geometry is deterministic; rows centre correctly; single-node layers; straight vs. elbow paths; width and height match the constants. |
| `architectures.test.js` | Every edge endpoint resolves to a real node; edges connect adjacent layers only; every node appears in at least one edge; node ids are unique within a record; every map key matches a real project id; every `tech` appears verbatim in that project's `technologies`; no layer exceeds 4 nodes; no label exceeds 22 characters. |
| `Architecture.test.js` | Nodes with a `tech` render as buttons and fire the filter callback; nodes without render as non-interactive; the caption is generated; the SVG is `aria-hidden`. |
| `Projects.test.js` (extended) | The toggle appears only when an architecture exists; opens on Screenshots; arrow keys do not change image while on Architecture. |

The `architectures.test.js` `tech`-matching assertion is the one that matters
most over time: it is what stops twelve hand-authored records from silently
rotting as project stacks are edited.

## Files

**New**

| File | Responsibility |
|---|---|
| `src/data/architectures.js` | The twelve records. |
| `src/data/architectures.test.js` | Referential integrity of those records. |
| `src/architectureLayout.js` | Pure data → geometry. |
| `src/architectureLayout.test.js` | Geometry. |
| `src/components/Architecture.js` | SVG connectors + HTML nodes. |
| `src/components/Architecture.test.js` | Rendering and interaction. |
| `src/components/Architecture.css` | Token-only styling. |

**Modified**

| File | Change |
|---|---|
| `src/data/projects.js` | Add an `id` slug to each project. |
| `src/SiteContext.js` | `openProject(project, tab)`; expose `projectTab`. |
| `src/components/Projects.js` | Tab state, segmented control, card marker, suppressed arrow keys, grid keyed on `id`. |
| `src/components/Projects.css` | Segmented control, panel frame, card marker. |
| `src/components/CommandPalette.js` | `Architecture — <title>` entries. |

## Risks

- **Accuracy.** Eleven diagrams are drafted from descriptions. Mitigated by an
  explicit author-review gate before merge, not by testing.
- **Modal width.** The constants were chosen so a full four-node layer is 492px
  against roughly 500px of usable column — it fits, with no margin to spare. Any
  future increase to `NODE_W`, `GAP_X` or `PAD` reintroduces horizontal scroll.
- **Layout modes.** The four layout modes are specced but not yet built. This
  feature touches the modal, which those modes do not restyle, so the two are
  expected to be independent — worth re-checking when layout modes land.
