# Layout Modes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add four modes that change layout as well as colour — Index, Gallery, Zine, Console — bringing the site to ten switchable modes.

**Architecture:** Layout moves into five new custom properties consumed by three existing rules (`.container`, `.projects-grid`, `.hero-grid`), so most variation stays token-only. What cannot be tokenised goes in a scoped layout section at the foot of `theme.css`, governed by a property allowlist that a test enforces.

**Tech Stack:** React 19, Create React App (`react-scripts` 5), Jest + RTL, plain CSS with custom properties, Playwright for the browser pass. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-08-09-layout-modes-design.md`
**Builds on:** `docs/superpowers/plans/2026-08-08-theme-modes.md` (already implemented and merged)

## Global Constraints

- **Run tests with** `CI=true npx react-scripts test --watchAll=false`. Scope with `--testPathPattern=<name>`.
- **The ten theme ids, in cycle order:** `paper`, `ink`, `midnight`, `blueprint`, `terminal`, `solar`, `index`, `gallery`, `zine`, `console`. `paper` stays the default.
- **Theme block selectors are `:root[data-theme="<id>"]`**, never the bare attribute. A bare `[data-theme]` is specificity (0,1,0), identical to `:root`, and `@import` must come first — so `App.css`'s `:root` lands later in the built CSS and would win every tie.
- **Every `--ink*`, `--c-*` (non-tint), `--inv-ink*`, `--inv-c-*` (non-tint), `--paper`, `--paper-2`, `--card`, `--inv-ground`, `--inv-paper`, `--inv-card` must be opaque hex.** Only `*-tint` tokens and scrims may use `rgba()`.
- **Verified contrast thresholds** (unchanged, and all four new palettes already pass them):
  - `--ink`, `--ink-2`, `--ink-3`, all six `--c-*`: **≥ 4.5:1** against `--paper`, `--paper-2`, `--card`
  - `--ink-4`: **≥ 2.4:1**
  - `--inv-*` counterparts: same, against `--inv-ground`
  - hue separation between any two `--c-*`: **≥ 18°**
- **Every project card must keep at least one visible control that opens the project modal.** The only two are the `.card-media` button and the `Details` button in `.card-footer`. A mode that hides one must keep the other. This is the single functional constraint the layouts can violate.
- **Layout rules may contain no colour literals.** Colour comes from tokens, always.
- **Commit after every task.**

---

## File Structure

**New**

| File | Responsibility |
|------|----------------|
| `src/layout.test.js` | Enforces the layout-rule allowlist and layout-token completeness. Separate from `theme.test.js` so the palette file's two concerns — colour and layout — are tested apart. |

**Modified**

| File | Change |
|------|--------|
| `src/App.css` | `:root` gains five layout tokens; `.container`, `.projects-grid`, `.hero-grid` consume them |
| `src/theme.css` | Four new palette blocks; a new layout-rule section at the foot |
| `src/data/themes.js` | Four descriptors; a `group` field on all ten |
| `src/data/themes.test.js` | Ten themes, group integrity |
| `src/theme.test.js` | Allow the layout section to exist |
| `src/components/ThemeSwitcher.js` | Render two labelled groups |
| `src/components/ThemeSwitcher.css` | Group headings, scroll cap |
| `src/components/ThemeSwitcher.test.js` | Ten rows, headings, scrolling |

---

## Task 1: Layout tokens

Pure refactor. Introduces the knobs the new modes will turn. **Nothing may look different in any of the six existing themes.**

**Files:**
- Modify: `src/App.css`, `src/components/Projects.css`, `src/components/Hero.css`
- Create: `src/layout.test.js`

**Interfaces:**
- Produces: five tokens — `--container-w`, `--grid-min`, `--grid-gap`, `--hero-cols`, `--card-media` — consumed by Tasks 2 and 3.

- [ ] **Step 1: Write the failing test**

Create `src/layout.test.js`:

```js
const { readCss, parseBlocks } = require('./testUtils/css');

const LAYOUT_TOKENS = [
  '--container-w',
  '--grid-min',
  '--grid-gap',
  '--hero-cols',
  '--card-media',
];

describe('layout tokens', () => {
  test(':root declares every layout token', () => {
    const root = parseBlocks(readCss('App.css'))[':root'];
    expect(LAYOUT_TOKENS.filter((t) => !(t in root))).toEqual([]);
  });

  test('the three layout rules consume them rather than hardcoding', () => {
    const app = readCss('App.css');
    const projects = readCss('components/Projects.css');
    const hero = readCss('components/Hero.css');

    expect(app).toContain('max-width: var(--container-w)');
    expect(projects).toContain('minmax(var(--grid-min), 1fr)');
    expect(projects).toContain('gap: var(--grid-gap)');
    expect(hero).toContain('grid-template-columns: var(--hero-cols)');
  });

  test('the card media button is display-token driven', () => {
    expect(readCss('components/Projects.css')).toContain('display: var(--card-media)');
  });
});
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=layout`

Expected: FAIL — all five tokens missing from `:root`.

- [ ] **Step 3: Add the tokens to `:root`**

In `src/App.css`, inside `:root`, immediately after the `--header-h: 68px;` line:

```css
  /* --- Layout -----------------------------------------------------------
     The knobs the layout modes turn. --grid-min does most of the work on its
     own: a large minmax() floor forces fewer, wider project columns, a small
     one allows more, and 100% collapses the grid to a single column. */
  --container-w: 1180px;
  --grid-min: 300px;
  --grid-gap: clamp(1.25rem, 2.5vw, 1.75rem);
  --hero-cols: 1.05fr 0.95fr;
  --card-media: block;
```

- [ ] **Step 4: Wire the three rules**

In `src/App.css`, `.container` (around line 232) — replace `max-width: 1180px;`:

```css
.container {
  width: 100%;
  max-width: var(--container-w);
  margin: 0 auto;
  padding-inline: var(--gutter);
}
```

In `src/components/Projects.css`, `.projects-grid` (around line 761):

```css
.projects-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(var(--grid-min), 1fr));
  gap: var(--grid-gap);
}
```

In `src/components/Projects.css`, `.card-media` (around line 809) — it is currently a `<button>`; add the display token as its first declaration, keeping every other declaration in that rule untouched:

```css
.card-media {
  display: var(--card-media);
  /* ...existing declarations unchanged... */
}
```

In `src/components/Hero.css`, `.hero-grid` (around line 20):

```css
.hero-grid {
  display: grid;
  grid-template-columns: var(--hero-cols);
  align-items: center;
  gap: clamp(2.5rem, 6vw, 5.5rem);
}
```

- [ ] **Step 5: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS — the new layout suite plus all 116 existing tests.

- [ ] **Step 6: Confirm nothing moved**

`.card-media` previously had no explicit `display`; as a `<button>` its initial value is `inline-block`, and the token sets it to `block`. Check the rule for a later `display` declaration that would override the token — if one exists, delete that one instead and keep the token. Then verify the card image is unchanged:

```bash
npm run build
```

Expected: compiles. Cards must still show their screenshot at the same size — a button switching from `inline-block` to `block` can change its layout, so this is the one place in this task where a real difference is possible.

- [ ] **Step 7: Commit**

```bash
git add src/App.css src/components/Projects.css src/components/Hero.css src/layout.test.js
git commit -m "refactor: extract layout tokens

Page width, project grid columns and gap, hero columns and card media
visibility become tokens so a theme can turn them. No visual change."
```

---

## Task 2: The four palettes and descriptors

Palettes and descriptors land together: `theme.test.js` asserts a `theme.css` block exists for every id in `THEME_IDS`, so adding one without the other fails.

**Files:**
- Modify: `src/theme.css`, `src/data/themes.js`, `src/data/themes.test.js`

**Interfaces:**
- Consumes: the layout tokens from Task 1.
- Produces: `THEME_IDS` of length 10; a `group` field (`'colour' | 'layout'`) on every descriptor, consumed by Task 4.

Every hex below has been verified against the thresholds in Global Constraints.

- [ ] **Step 1: Write the failing test**

In `src/data/themes.test.js`, replace the first test and add a group test:

```js
  test('there are ten, in cycle order, starting with the default', () => {
    expect(THEME_IDS).toEqual([
      'paper', 'ink', 'midnight', 'blueprint', 'terminal', 'solar',
      'index', 'gallery', 'zine', 'console',
    ]);
    expect(DEFAULT_THEME).toBe('paper');
    expect(THEMES).toHaveLength(10);
  });

  test('every theme belongs to a group, and both groups are used', () => {
    THEMES.forEach((theme) => {
      expect(['colour', 'layout']).toContain(theme.group);
    });
    const colour = THEMES.filter((t) => t.group === 'colour');
    const layout = THEMES.filter((t) => t.group === 'layout');
    expect(colour).toHaveLength(6);
    expect(layout).toHaveLength(4);
    // The six original modes share one arrangement; the four new ones are the
    // whole point of the second group.
    expect(layout.map((t) => t.id)).toEqual(['index', 'gallery', 'zine', 'console']);
  });
```

Also update the two `expect(...).size).toBe(6)` assertions in the uniqueness test to `10`.

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=data/themes`

Expected: FAIL — `THEME_IDS` has 6 entries, no `group` field.

- [ ] **Step 3: Add `group` to the six existing descriptors**

In `src/data/themes.js`, add `group: 'colour',` to each of the `paper`, `ink`, `midnight`, `blueprint`, `terminal` and `solar` entries, immediately after the `scheme` line. Add a note above `THEMES`:

```js
 * `group` splits the switcher menu. The first six vary colour and texture over
 * one shared arrangement; the last four also change layout.
```

- [ ] **Step 4: Append the four new descriptors**

At the end of the `THEMES` array in `src/data/themes.js`:

```js
  {
    id: 'index',
    label: 'Index',
    hint: 'A dense directory, no images',
    scheme: 'light',
    group: 'layout',
    swatch: ['#ffffff', '#c8102e', '#0a0a0a'],
  },
  {
    id: 'gallery',
    label: 'Gallery',
    hint: 'Images first, text as caption',
    scheme: 'light',
    group: 'layout',
    swatch: ['#efeeec', '#2f5d50', '#1a1a18'],
  },
  {
    id: 'zine',
    label: 'Zine',
    hint: 'One narrow column, big type',
    scheme: 'light',
    group: 'layout',
    swatch: ['#faf6f0', '#7a2f52', '#1a1512'],
  },
  {
    id: 'console',
    label: 'Console',
    hint: 'Four columns, mono, dense',
    scheme: 'dark',
    group: 'layout',
    swatch: ['#12161a', '#ffb340', '#dfe5ec'],
  },
```

- [ ] **Step 5: Append the four palette blocks**

At the end of `src/theme.css`, **before** the Blueprint grid rule at the bottom. Each mirrors the structure of the existing six exactly.

```css
/* --- Index — a printed directory. Achromatic, one red accent. ------------ */
:root[data-theme="index"] {
  --ink: #0a0a0a;
  --ink-2: #333333;
  --ink-3: #5c5c5c;
  --ink-4: #8a8a8a;

  --paper: #ffffff;
  --paper-2: #f2f2f3;
  --card: #ffffff;

  --rule: #e0e0e0;
  --rule-strong: #c4c4c4;

  --accent: #c8102e;
  --accent-deep: #9b0c23;
  --accent-tint: #fdeaed;

  --c-green: #0b6b3a;
  --c-blue: #1a4fb0;
  --c-amber: #8a5000;
  --c-plum: #6f2f86;
  --c-teal: #0e6570;
  --c-rose: #b3123a;

  --c-green-tint: rgba(11, 107, 58, 0.1);
  --c-blue-tint: rgba(26, 79, 176, 0.1);
  --c-amber-tint: rgba(138, 80, 0, 0.1);
  --c-plum-tint: rgba(111, 47, 134, 0.1);
  --c-teal-tint: rgba(14, 101, 112, 0.1);
  --c-rose-tint: rgba(179, 18, 58, 0.1);

  --radius: 0;
  --radius-lg: 0;
  --rule-w: 1px;
  --shadow-card: none;
  --shadow-modal: 0 32px 64px -32px rgba(0, 0, 0, 0.35);

  --scrim: rgba(10, 10, 10, 0.34);
  --scrim-strong: rgba(10, 10, 10, 0.55);
  --media-badge: rgba(10, 10, 10, 0.82);
  --glass: rgba(255, 255, 255, 0.92);
  --on-accent: #ffffff;

  --container-w: 900px;
  --grid-min: 100%;
  --grid-gap: 0;
  --hero-cols: 1fr;
  --card-media: none;

  --inv-ground: #0a0a0a;
  --inv-paper: rgba(255, 255, 255, 0.04);
  --inv-card: rgba(255, 255, 255, 0.06);
  --inv-ink: #ffffff;
  --inv-ink-2: #bfbfbf;
  --inv-ink-3: #939393;
  --inv-ink-4: #6c6c6c;
  --inv-rule: rgba(255, 255, 255, 0.14);
  --inv-rule-strong: rgba(255, 255, 255, 0.28);
  --inv-hairline: rgba(255, 255, 255, 0.22);
  --inv-wash: rgba(255, 255, 255, 0.1);

  --inv-c-green: #5fd39b;
  --inv-c-blue: #7fb3f5;
  --inv-c-amber: #e6b566;
  --inv-c-plum: #c9a2e0;
  --inv-c-teal: #58cfc4;
  --inv-c-rose: #f0929f;

  --inv-c-green-tint: rgba(95, 211, 155, 0.14);
  --inv-c-blue-tint: rgba(127, 179, 245, 0.14);
  --inv-c-amber-tint: rgba(230, 181, 102, 0.14);
  --inv-c-plum-tint: rgba(201, 162, 224, 0.14);
  --inv-c-teal-tint: rgba(88, 207, 196, 0.14);
  --inv-c-rose-tint: rgba(240, 146, 159, 0.14);
}

/* --- Gallery — a quiet grey so the screenshots carry the page. ----------- */
:root[data-theme="gallery"] {
  --ink: #1a1a18;
  --ink-2: #3c3c39;
  --ink-3: #5f5f5b;
  --ink-4: #8a8a85;

  --paper: #efeeec;
  --paper-2: #e7e6e3;
  --card: #f8f7f6;

  --rule: #d8d7d3;
  --rule-strong: #bebdb8;

  --accent: #2f5d50;
  --accent-deep: #23473d;
  --accent-tint: #e3ebe8;

  --c-green: #16624a;
  --c-blue: #22528f;
  --c-amber: #7d4a0e;
  --c-plum: #6b3277;
  --c-teal: #12626a;
  --c-rose: #9c3149;

  --c-green-tint: rgba(22, 98, 74, 0.1);
  --c-blue-tint: rgba(34, 82, 143, 0.1);
  --c-amber-tint: rgba(125, 74, 14, 0.1);
  --c-plum-tint: rgba(107, 50, 119, 0.1);
  --c-teal-tint: rgba(18, 98, 106, 0.1);
  --c-rose-tint: rgba(156, 49, 73, 0.1);

  --radius: 2px;
  --radius-lg: 2px;
  --rule-w: 1px;
  --shadow-card: 0 18px 40px -28px rgba(26, 26, 24, 0.55);
  --shadow-modal: 0 32px 64px -32px rgba(26, 26, 24, 0.5);

  --scrim: rgba(26, 26, 24, 0.34);
  --scrim-strong: rgba(26, 26, 24, 0.55);
  --media-badge: rgba(26, 26, 24, 0.82);
  --glass: rgba(248, 247, 246, 0.92);
  --on-accent: #f2f1ef;

  --container-w: 1320px;
  --grid-min: 460px;
  --grid-gap: clamp(1.5rem, 3vw, 2.75rem);
  --hero-cols: 1fr;
  --card-media: block;

  --inv-ground: #1a1a18;
  --inv-paper: rgba(242, 241, 239, 0.04);
  --inv-card: rgba(242, 241, 239, 0.06);
  --inv-ink: #f2f1ef;
  --inv-ink-2: #bab9b7;
  --inv-ink-3: #939290;
  --inv-ink-4: #70706e;
  --inv-rule: rgba(242, 241, 239, 0.14);
  --inv-rule-strong: rgba(242, 241, 239, 0.28);
  --inv-hairline: rgba(242, 241, 239, 0.22);
  --inv-wash: rgba(242, 241, 239, 0.1);

  --inv-c-green: #5fd39b;
  --inv-c-blue: #8fbcf7;
  --inv-c-amber: #e6b566;
  --inv-c-plum: #c9a2e0;
  --inv-c-teal: #58cfc4;
  --inv-c-rose: #f0929f;

  --inv-c-green-tint: rgba(95, 211, 155, 0.14);
  --inv-c-blue-tint: rgba(143, 188, 247, 0.14);
  --inv-c-amber-tint: rgba(230, 181, 102, 0.14);
  --inv-c-plum-tint: rgba(201, 162, 224, 0.14);
  --inv-c-teal-tint: rgba(88, 207, 196, 0.14);
  --inv-c-rose-tint: rgba(240, 146, 159, 0.14);
}

/* --- Zine — warm cream, plum accent, one narrow column. ------------------
   --c-plum is violet rather than the accent's rose-plum: at #7a2f52 it sat
   17deg from --c-rose, under the 18deg separation floor. The accent carries no
   categorical meaning, so it keeps the rose-plum. */
:root[data-theme="zine"] {
  --ink: #1a1512;
  --ink-2: #3f3730;
  --ink-3: #645a50;
  --ink-4: #8d8276;

  --paper: #faf6f0;
  --paper-2: #f2ece2;
  --card: #fffdfa;

  --rule: #e5dbcd;
  --rule-strong: #cdbfa9;

  --accent: #7a2f52;
  --accent-deep: #5c2340;
  --accent-tint: #f5e8ee;

  --c-green: #14663f;
  --c-blue: #1e4f9c;
  --c-amber: #87500f;
  --c-plum: #6e2f80;
  --c-teal: #10646c;
  --c-rose: #a8283f;

  --c-green-tint: rgba(20, 102, 63, 0.1);
  --c-blue-tint: rgba(30, 79, 156, 0.1);
  --c-amber-tint: rgba(135, 80, 15, 0.1);
  --c-plum-tint: rgba(110, 47, 128, 0.1);
  --c-teal-tint: rgba(16, 100, 108, 0.1);
  --c-rose-tint: rgba(168, 40, 63, 0.1);

  --radius: 0;
  --radius-lg: 0;
  --rule-w: 1px;
  --shadow-card: none;
  --shadow-modal: 0 32px 64px -32px rgba(26, 21, 18, 0.4);

  --scrim: rgba(26, 21, 18, 0.34);
  --scrim-strong: rgba(26, 21, 18, 0.55);
  --media-badge: rgba(26, 21, 18, 0.82);
  --glass: rgba(255, 253, 250, 0.92);
  --on-accent: #faf6f0;

  --container-w: 720px;
  --grid-min: 100%;
  --grid-gap: clamp(2rem, 4vw, 3rem);
  --hero-cols: 1fr;
  --card-media: block;
  --section-y: clamp(4.5rem, 9vw, 8rem);
  --measure: 60ch;

  --inv-ground: #1a1512;
  --inv-paper: rgba(250, 246, 240, 0.04);
  --inv-card: rgba(250, 246, 240, 0.06);
  --inv-ink: #faf6f0;
  --inv-ink-2: #c0bcb6;
  --inv-ink-3: #97938e;
  --inv-ink-4: #746f6b;
  --inv-rule: rgba(250, 246, 240, 0.14);
  --inv-rule-strong: rgba(250, 246, 240, 0.28);
  --inv-hairline: rgba(250, 246, 240, 0.22);
  --inv-wash: rgba(250, 246, 240, 0.1);

  --inv-c-green: #5fd39b;
  --inv-c-blue: #9ab8f7;
  --inv-c-amber: #e8bd72;
  --inv-c-plum: #e2a3c2;
  --inv-c-teal: #58cfc4;
  --inv-c-rose: #f79aa6;

  --inv-c-green-tint: rgba(95, 211, 155, 0.14);
  --inv-c-blue-tint: rgba(154, 184, 247, 0.14);
  --inv-c-amber-tint: rgba(232, 189, 114, 0.14);
  --inv-c-plum-tint: rgba(226, 163, 194, 0.14);
  --inv-c-teal-tint: rgba(88, 207, 196, 0.14);
  --inv-c-rose-tint: rgba(247, 154, 166, 0.14);
}

/* --- Console — dark slate, amber, four dense columns, mono throughout. ---
   The mono switch is a token change, not a rule: --font-body and --font-display
   both point at the mono stack, so every element follows without a selector. */
:root[data-theme="console"] {
  --ink: #dfe5ec;
  --ink-2: #b3bcc7;
  --ink-3: #8b95a1;
  --ink-4: #646d78;

  --paper: #12161a;
  --paper-2: #191e24;
  --card: #1d2329;

  --rule: #2a313a;
  --rule-strong: #3c454f;

  --accent: #ffb340;
  --accent-deep: #ffc76b;
  --accent-tint: rgba(255, 179, 64, 0.14);

  --c-green: #4fd18a;
  --c-blue: #6fb2ff;
  --c-amber: #ffb340;
  --c-plum: #c39aff;
  --c-teal: #3fd0cc;
  --c-rose: #ff8b9e;

  --c-green-tint: rgba(79, 209, 138, 0.14);
  --c-blue-tint: rgba(111, 178, 255, 0.14);
  --c-amber-tint: rgba(255, 179, 64, 0.14);
  --c-plum-tint: rgba(195, 154, 255, 0.14);
  --c-teal-tint: rgba(63, 208, 204, 0.14);
  --c-rose-tint: rgba(255, 139, 158, 0.14);

  --font-display: 'Geist Mono', ui-monospace, Menlo, Monaco, Consolas, monospace;
  --font-body: 'Geist Mono', ui-monospace, Menlo, Monaco, Consolas, monospace;

  --radius: 0;
  --radius-lg: 0;
  --rule-w: 1px;
  --shadow-card: none;
  --shadow-modal: 0 32px 64px -28px rgba(0, 0, 0, 0.8);

  --scrim: rgba(0, 0, 0, 0.55);
  --scrim-strong: rgba(0, 0, 0, 0.75);
  --media-badge: rgba(0, 0, 0, 0.86);
  --glass: rgba(29, 35, 41, 0.93);
  --on-accent: #12161a;

  --container-w: 100%;
  --grid-min: 240px;
  --grid-gap: 0.75rem;
  --hero-cols: 1.05fr 0.95fr;
  --card-media: block;
  --section-y: clamp(2rem, 3vw, 3rem);

  --inv-ground: #e8ecf1;
  --inv-paper: rgba(18, 22, 26, 0.04);
  --inv-card: rgba(18, 22, 26, 0.06);
  --inv-ink: #12161a;
  --inv-ink-2: #4a4e52;
  --inv-ink-3: #65696e;
  --inv-ink-4: #92969b;
  --inv-rule: rgba(18, 22, 26, 0.14);
  --inv-rule-strong: rgba(18, 22, 26, 0.28);
  --inv-hairline: rgba(18, 22, 26, 0.22);
  --inv-wash: rgba(18, 22, 26, 0.1);

  --inv-c-green: #0d6b46;
  --inv-c-blue: #1f52c4;
  --inv-c-amber: #8c5210;
  --inv-c-plum: #6d33a8;
  --inv-c-teal: #0d6a72;
  --inv-c-rose: #b52a4d;

  --inv-c-green-tint: rgba(13, 107, 70, 0.12);
  --inv-c-blue-tint: rgba(31, 82, 196, 0.12);
  --inv-c-amber-tint: rgba(140, 82, 16, 0.12);
  --inv-c-plum-tint: rgba(109, 51, 168, 0.12);
  --inv-c-teal-tint: rgba(13, 106, 114, 0.12);
  --inv-c-rose-tint: rgba(181, 42, 77, 0.12);
}
```

- [ ] **Step 6: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS. `theme.test.js` now runs its seven per-theme checks across all ten. If a contrast assertion fails, adjust the *colour*, never the threshold.

- [ ] **Step 7: Commit**

```bash
git add src/theme.css src/data/themes.js src/data/themes.test.js
git commit -m "feat: add Index, Gallery, Zine and Console palettes"
```

---

## Task 3: The layout rules

**Files:**
- Modify: `src/theme.css`, `src/theme.test.js`, `src/layout.test.js`

**Interfaces:**
- Consumes: the layout tokens from Task 1, the four palette blocks from Task 2.
- Produces: a layout section in `theme.css` whose every selector is `:root[data-theme="<id>"] <target>`.

- [ ] **Step 1: Write the failing allowlist test**

Append to `src/layout.test.js`:

```js
const { colourLiterals } = require('./testUtils/css');
const { THEME_IDS } = require('./data/themes');

// Properties a layout rule may set. Deliberately narrow: theme.css must not
// become a second component stylesheet. Adding one is a real decision, made in
// the same commit as the rule that needs it.
const ALLOWED_PROPERTIES = new Set([
  'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content',
  'order', 'grid-template-columns', 'grid-column', 'gap',
  'margin', 'margin-inline', 'margin-top', 'margin-bottom',
  'padding', 'padding-block', 'padding-inline',
  'max-width', 'width', 'min-width', 'aspect-ratio', 'overflow',
  'text-align', 'font-family', 'font-size', 'font-weight',
  'letter-spacing', 'line-height', 'text-transform',
  'border', 'border-top', 'border-bottom', 'border-radius',
  'background-image', 'background-size',
]);

// Every rule in theme.css, as { selector, declarations: [[prop, value]] }.
const rules = (() => {
  const css = readCss('theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(css)) !== null) {
    const declarations = m[2]
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const i = d.indexOf(':');
        return [d.slice(0, i).trim(), d.slice(i + 1).trim()];
      });
    out.push({ selector: m[1].trim().replace(/\s+/g, ' '), declarations });
  }
  return out;
})();

const isTokenBlock = (r) =>
  THEME_IDS.some((id) => r.selector === `:root[data-theme="${id}"]`);
const layoutRules = rules.filter((r) => !isTokenBlock(r));

describe('layout rules in theme.css', () => {
  test('every one is scoped to a single theme', () => {
    const unscoped = layoutRules
      .filter((r) => !/^:root\[data-theme="[a-z]+"\]\s+\S/.test(r.selector))
      .map((r) => r.selector);
    expect(unscoped).toEqual([]);
  });

  test('every one names a real theme', () => {
    const unknown = layoutRules
      .map((r) => /^:root\[data-theme="([a-z]+)"\]/.exec(r.selector)?.[1])
      .filter((id) => id && !THEME_IDS.includes(id));
    expect(unknown).toEqual([]);
  });

  test('every one sets only allowlisted properties', () => {
    const offenders = layoutRules.flatMap((r) =>
      r.declarations
        .filter(([prop]) => !prop.startsWith('--') && !ALLOWED_PROPERTIES.has(prop))
        .map(([prop]) => `${r.selector} { ${prop} }`));
    expect(offenders).toEqual([]);
  });

  test('none of them hardcodes a colour', () => {
    // Colour is the token layer's job. A layout rule may reference var(--rule),
    // never a literal.
    const offenders = layoutRules.flatMap((r) =>
      r.declarations
        .filter(([, value]) => colourLiterals(value).length > 0)
        .map(([prop, value]) => `${r.selector} { ${prop}: ${value} }`));
    expect(offenders).toEqual([]);
  });
});
```

- [ ] **Step 2: Relax the token-only assertion in `theme.test.js`**

The existing `declares no selector that is not a theme block` test forbids the whole layout section. Replace it:

```js
  test('declares no unscoped selector', () => {
    // Layout rules are allowed, but only scoped to one theme — src/layout.test.js
    // governs which properties they may set.
    const allowed = new Set(THEME_IDS.map((id) => `:root[data-theme="${id}"]`));
    const stray = Object.keys(themeBlocks).filter(
      (s) => !allowed.has(s) && !/^:root\[data-theme="[a-z]+"\]\s+\S/.test(s)
    );
    expect(stray).toEqual([]);
  });
```

Note `parseBlocks` only records blocks containing custom properties, so the layout rules are invisible to `themeBlocks` — this test now guards the Blueprint grid rule and anything like it.

- [ ] **Step 3: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=layout`

Expected: FAIL on `every one is scoped to a single theme` — the existing Blueprint grid rule is `:root[data-theme="blueprint"] body`, which passes, so the suite may in fact pass here. That is fine: the allowlist tests are a guard for Step 4, and Step 4's rules are what exercise them.

- [ ] **Step 4: Write the layout section**

Append to `src/theme.css`, after the Blueprint grid rule:

```css
/* ==========================================================================
   Layout rules.

   Everything a mode needs that could not be expressed as a token. Each rule is
   scoped to one theme, and src/layout.test.js enforces two things about them:
   the selector names a real theme, and the declarations are drawn from a narrow
   allowlist of layout properties with no colour literals. Colour stays the
   token layer's job.

   The hard constraint these must not break: every project card keeps at least
   one visible control that opens the modal. The only two are the .card-media
   button and the Details button in .card-footer, so a mode hiding one keeps the
   other. Index sets --card-media: none, which is exactly why its footer stays.
   ========================================================================== */

/* --- Index — cards collapse to hairline-separated directory rows. -------- */
:root[data-theme="index"] .project-card {
  flex-direction: row;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 1rem;
  border: 0;
  border-bottom: var(--rule-w) solid var(--rule);
  border-radius: 0;
  padding: 0.85rem 0;
}

/* display: contents lifts the body's children into the card's flex row, so the
   type, title, period and footer lay out as one line without new markup. */
:root[data-theme="index"] .card-body {
  display: contents;
}

:root[data-theme="index"] .card-description,
:root[data-theme="index"] .card-chips {
  display: none;
}

:root[data-theme="index"] .card-title {
  font-size: var(--t-base);
}

/* Kept deliberately: with --card-media: none this is the only way into the
   project modal. */
:root[data-theme="index"] .card-footer {
  margin: 0;
  margin-inline: auto 0;
  padding: 0;
}

/* --- Gallery — the screenshot is the content; text is a caption. --------- */
:root[data-theme="gallery"] .card-media {
  aspect-ratio: 16 / 10;
}

:root[data-theme="gallery"] .card-description,
:root[data-theme="gallery"] .card-chips {
  display: none;
}

:root[data-theme="gallery"] .card-title {
  font-size: var(--t-lg);
}

/* --- Zine — one narrow centred column, oversized display type. ----------- */
:root[data-theme="zine"] .hero-lead {
  text-align: center;
  margin-inline: auto;
}

:root[data-theme="zine"] .hero-actions,
:root[data-theme="zine"] .hero-contact,
:root[data-theme="zine"] .hero-eyebrow {
  justify-content: center;
}

:root[data-theme="zine"] .hero-name {
  font-size: clamp(3rem, 13vw, 6rem);
  line-height: 0.95;
}

:root[data-theme="zine"] .masthead-rule {
  justify-content: center;
  gap: 0.75rem;
}

:root[data-theme="zine"] .card-body {
  text-align: center;
}

/* --- Console — compressed rows in four narrow tracks. ------------------- */
:root[data-theme="console"] .card-title {
  font-size: var(--t-sm);
  letter-spacing: 0;
}

:root[data-theme="console"] .card-description {
  display: none;
}

:root[data-theme="console"] .card-media {
  aspect-ratio: 4 / 3;
}
```

- [ ] **Step 5: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS. If the allowlist rejects a property, the correct response is to decide whether that property is genuinely layout — if so add it to `ALLOWED_PROPERTIES` in the same commit; if it is colour, move it to a token.

- [ ] **Step 6: Commit**

```bash
git add src/theme.css src/theme.test.js src/layout.test.js
git commit -m "feat: add the four layout rule sets

Scoped to one theme each, restricted to an allowlist of layout properties with
no colour literals, so theme.css cannot become a second component stylesheet."
```

---

## Task 4: Group the switcher menu

Ten rows is roughly 620px and overflows a short laptop viewport.

**Files:**
- Modify: `src/components/ThemeSwitcher.js`, `src/components/ThemeSwitcher.css`, `src/components/ThemeSwitcher.test.js`

**Interfaces:**
- Consumes: `theme.group` from Task 2.

- [ ] **Step 1: Write the failing test**

In `src/components/ThemeSwitcher.test.js`, update the count assertion and add group tests:

```js
  test('opens to all ten themes, with the active one checked', () => {
    setup();
    userEvent.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toHaveLength(10);
    expect(option(/paper/i)).toHaveAttribute('aria-checked', 'true');
    expect(option(/terminal/i)).toHaveAttribute('aria-checked', 'false');
  });

  test('splits the list into Colour and Layout', () => {
    setup();
    userEvent.click(trigger());
    expect(screen.getByText('Colour')).toBeInTheDocument();
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  test('the headings are decoration, not menu items', () => {
    setup();
    userEvent.click(trigger());
    // Ten radios and nothing else: a heading must not be focusable or
    // announced as a choice.
    expect(options()).toHaveLength(10);
    expect(screen.getByText('Colour')).toHaveAttribute('aria-hidden', 'true');
  });

  test('arrow keys cross the group boundary', () => {
    setup();
    userEvent.click(trigger());
    const items = options();

    // Paper (0) is active; five ArrowDowns lands on Solar (5), the last of the
    // colour group. One more must reach Index (6), the first layout mode.
    for (let i = 0; i < 6; i += 1) fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(items[6]).toHaveFocus();
  });

  test('a long list stays scrollable rather than overflowing', () => {
    setup();
    userEvent.click(trigger());
    expect(menu()).toHaveClass('theme-menu');
    // The cap itself is CSS; assert the hook the CSS targets exists.
    expect(menu().querySelectorAll('.theme-group')).toHaveLength(2);
  });
```

Also update the existing wrap test, since the list is now ten long:

```js
  test('arrow keys move through the list and wrap', () => {
    setup();
    userEvent.click(trigger());
    const items = options();

    fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();

    fireEvent.keyDown(menu(), { key: 'ArrowUp' });
    fireEvent.keyDown(menu(), { key: 'ArrowUp' });
    expect(items[9]).toHaveFocus();
  });
```

- [ ] **Step 2: Run it to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=ThemeSwitcher`

Expected: FAIL — no `Colour` or `Layout` headings; ten radios render but ungrouped.

- [ ] **Step 3: Group the rendered list**

In `src/components/ThemeSwitcher.js`, replace the `themes.map(...)` block inside the menu. The flat `itemRefs` index must stay in step with `themes` order so arrow keys still traverse all ten — that is what `flatIndex` is for.

```jsx
          <p className="theme-menu-title">Appearance</p>
          {[
            { key: 'colour', label: 'Colour' },
            { key: 'layout', label: 'Layout' },
          ].map((group) => (
            <div className="theme-group" key={group.key}>
              <p className="theme-group-label" aria-hidden="true">{group.label}</p>
              {themes
                .map((option, flatIndex) => ({ option, flatIndex }))
                .filter(({ option }) => option.group === group.key)
                .map(({ option, flatIndex }) => (
                  <button
                    key={option.id}
                    ref={(node) => { itemRefs.current[flatIndex] = node; }}
                    type="button"
                    role="menuitemradio"
                    aria-checked={option.id === theme}
                    className={`theme-option ${option.id === theme ? 'is-active' : ''}`}
                    onClick={() => {
                      setTheme(option.id);
                      close();
                    }}
                  >
                    <span className="theme-chips" aria-hidden="true">
                      {option.swatch.map((colour, i) => (
                        <span key={i} className="theme-chip" style={{ background: colour }} />
                      ))}
                    </span>
                    <span className="theme-option-text">
                      <span className="theme-option-label">{option.label}</span>
                      <span className="theme-option-hint">{option.hint}</span>
                    </span>
                    <span className="theme-option-check" aria-hidden="true">
                      {option.id === theme ? <FaCheck /> : null}
                    </span>
                  </button>
                ))}
            </div>
          ))}
```

- [ ] **Step 4: Cap the height and style the headings**

In `src/components/ThemeSwitcher.css`, add to the `.theme-menu` rule:

```css
  max-height: min(70vh, 40rem);
  overflow-y: auto;
```

and append:

```css
.theme-group + .theme-group {
  margin-top: 0.35rem;
  padding-top: 0.35rem;
  border-top: var(--rule-w) solid var(--rule);
}

.theme-group-label {
  padding: 0.3rem 0.5rem;
  font-family: var(--font-mono);
  font-size: var(--t-2xs);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--ink-4);
}
```

- [ ] **Step 5: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS.

- [ ] **Step 6: Commit**

```bash
git add src/components/ThemeSwitcher.js src/components/ThemeSwitcher.css src/components/ThemeSwitcher.test.js
git commit -m "feat: group the switcher into Colour and Layout"
```

---

## Task 5: Browser verification

jsdom does no layout, so nothing so far proves the layouts actually differ. This task is the only check that does.

**Files:**
- Modify: the Playwright script from the previous cycle (recreate it if absent; it lives in the scratchpad, not the repo)

- [ ] **Step 1: Build and serve**

```bash
npm run build
cd build && python3 -m http.server 4173 &
```

- [ ] **Step 2: Write the verification script**

Create `verify-layout.mjs` in the scratchpad. It needs `playwright` available — `npm i playwright` in the scratchpad if it is not.

```js
import { chromium } from 'playwright';
import fs from 'fs';

const OUT = './shots-layout';
fs.mkdirSync(OUT, { recursive: true });
const BASE = 'http://localhost:4173';

// The whole point of the four new modes: they must render different geometry.
const EXPECTED_COLUMNS = {
  paper: 3, ink: 3, midnight: 3, blueprint: 3, terminal: 3, solar: 3,
  index: 1, gallery: 2, zine: 1, console: 4,
};
const ALL = Object.keys(EXPECTED_COLUMNS);

const browser = await chromium.launch();
const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

const errors = [];
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });

const results = [];
const check = (name, pass, detail = '') => results.push({ name, pass, detail });

for (const id of ALL) {
  await page.goto(`${BASE}/?theme=${id}`, { waitUntil: 'networkidle' });

  const seen = await page.evaluate(() => {
    const grid = document.querySelector('.projects-grid');
    const cols = getComputedStyle(grid).gridTemplateColumns.split(/\s+/).filter(Boolean).length;
    const card = document.querySelector('.project-card');
    // A control is usable only if it renders a box.
    const usable = (el) => !!el && el.getClientRects().length > 0;
    return {
      cols,
      mediaVisible: usable(card.querySelector('.card-media')),
      detailsVisible: usable(card.querySelector('.card-details')),
      fontFamily: getComputedStyle(document.body).fontFamily,
      containerW: document.querySelector('.container').getBoundingClientRect().width,
    };
  });

  check(`${id}: ${seen.cols} project column(s)`,
    seen.cols === EXPECTED_COLUMNS[id], `expected ${EXPECTED_COLUMNS[id]}`);

  // The functional constraint: never strand a card with no way into the modal.
  check(`${id}: card has a way into the modal`,
    seen.mediaVisible || seen.detailsVisible,
    `media=${seen.mediaVisible} details=${seen.detailsVisible}`);

  results.push({ name: `  ${id}`, pass: true,
    detail: `container=${Math.round(seen.containerW)}px font=${seen.fontFamily.split(',')[0]}` });

  await page.screenshot({ path: `${OUT}/${id}.png`, fullPage: false });
}

// Console must actually be mono; Index must actually hide its screenshots.
await page.goto(`${BASE}/?theme=console`, { waitUntil: 'networkidle' });
const consoleFont = await page.evaluate(() => getComputedStyle(document.body).fontFamily);
check('console is mono', /Mono/i.test(consoleFont), consoleFont);

await page.goto(`${BASE}/?theme=index`, { waitUntil: 'networkidle' });
const indexMedia = await page.evaluate(() =>
  document.querySelector('.card-media').getClientRects().length);
check('index hides screenshots', indexMedia === 0, `rects=${indexMedia}`);

// And the modal must still open there, since media is gone.
await page.click('.card-details');
await page.waitForTimeout(250);
check('index can still open a project',
  await page.locator('[role="dialog"], .project-modal').first().isVisible().catch(() => false));

await browser.close();

let failed = 0;
for (const r of results) {
  if (r.name.startsWith('  ')) { console.log(`     ${r.name.trim()}  ${r.detail}`); continue; }
  if (!r.pass) failed += 1;
  console.log(`${r.pass ? 'ok  ' : 'FAIL'} ${r.name}${r.detail ? '  — ' + r.detail : ''}`);
}
console.log(errors.length ? `\nPAGE ERRORS:\n${errors.join('\n')}` : '\nno page errors');
console.log(failed ? `\n${failed} CHECKS FAILED` : '\nALL CHECKS PASSED');
```

- [ ] **Step 3: Run it**

```bash
node verify-layout.mjs
```

Expected: ALL CHECKS PASSED. The likely first failures and their fixes:

- **Console reports 3 or 5 columns, not 4.** `--grid-min: 240px` with `--grid-gap: 0.75rem` at 1280px was computed to give 4; if the real gutter differs, adjust `--grid-min` until it lands, and change `EXPECTED_COLUMNS` only if you have decided a different count is better.
- **Gallery reports 1 column.** `--grid-min: 460px` is too large for the available width; lower it.
- **Index's modal check fails.** The footer is being hidden somewhere — that is the functional constraint breaking, and it must be fixed in the CSS, never by relaxing the check.

- [ ] **Step 4: Look at the four new screenshots**

Open `shots-layout/index.png`, `gallery.png`, `zine.png`, `console.png`. Judge them as designs, not as passing checks:

- Index: does it read as a directory, or as broken cards? Row height should be tight and even.
- Gallery: do the screenshots dominate, with the title reading as a caption?
- Zine: is the column genuinely narrow and centred, with display type much larger?
- Console: is it dense-but-legible, or cramped? If cramped, raise `--grid-min` to give three columns.

- [ ] **Step 5: Stop the server and commit any adjustments**

```bash
pkill -f "http.server 4173"
git add -A src
git commit -m "fix: tune layout mode geometry against the browser"
```

Skip the commit if nothing needed adjusting.

---

## Self-Review Notes

Checked against the spec:

- Four modes with the stated grounds and layouts — Tasks 2, 3
- Five layout tokens, three rules consuming them — Task 1
- Scoped layout section with a property allowlist — Task 3
- Grouped switcher with a scroll cap — Task 4
- Colour-is-information across all ten, Zine's violet plum — Task 2 (enforced by the existing hue test)
- Layout-token completeness, allowlist enforcement, group integrity, rendered column count — Tasks 1, 3, 4, 5

Two additions beyond the spec, both discovered while planning:

- **Border properties in the allowlist, plus a no-colour-literals rule.** Index's hairline rows need `border: 0; border-bottom: …`, which the spec's allowlist omitted. Allowing borders without also forbidding literal colours would have opened the door the allowlist exists to keep shut.
- **The modal-entry constraint.** The spec did not note that `.card-media` and `.card-details` are the only two ways into a project modal, so Index's `--card-media: none` could have stranded every card. Now a Global Constraint and a browser check.

---

## Task 6: Per-mode header arrangement

The four layout modes currently share the site's one header arrangement — wordmark left, nav centre, actions right. This gives three of them their own. Console is handled in Task 7.

**Files:**
- Modify: `src/theme.css` (layout section), `src/layout.test.js` (allowlist)

**Interfaces:**
- Consumes: the layout section and allowlist from Task 3.
- Produces: nothing later tasks depend on.

**Hard constraint:** every rule here must be inside `@media (min-width: 721px)`. Below that the header switches to a hamburger and `.navigation` becomes a slide-in drawer (`.navigation.mobile-open`); rearranging it there would break the drawer. The mobile header must stay exactly as it is in all ten modes.

- [ ] **Step 1: Extend the allowlist and its test**

`src/layout.test.js`'s `ALLOWED_PROPERTIES` needs three more layout properties. Add them with the others:

```js
  'align-self', 'justify-self', 'row-gap',
```

Then add a test proving the media-query scoping rule, since the layout-rule parser must now cope with rules nested inside `@media`:

```js
  test('header rearrangement is confined to desktop widths', () => {
    // Below 721px the header becomes a hamburger + slide-in drawer. Rearranging
    // it there breaks the drawer, so every rule touching header internals must
    // sit inside a min-width media query.
    const css = readCss('theme.css').replace(/\/\*[\s\S]*?\*\//g, '');
    const HEADER_TARGETS = /\.header-content|\.navigation|\.wordmark|\.contact-info|\.main-header/;

    // Split the file into top-level chunks and remember which are inside @media.
    const desktopGuarded = [];
    const bare = [];
    let depth = 0;
    let inMedia = false;
    let buf = '';
    for (const line of css.split('\n')) {
      if (/@media[^{]*min-width/.test(line)) inMedia = true;
      buf += line + '\n';
      depth += (line.match(/\{/g) || []).length;
      depth -= (line.match(/\}/g) || []).length;
      if (depth === 0 && buf.trim()) {
        (inMedia ? desktopGuarded : bare).push(buf.trim());
        buf = '';
        inMedia = false;
      }
    }

    const offenders = bare
      .filter((chunk) => /:root\[data-theme=/.test(chunk) && HEADER_TARGETS.test(chunk))
      .map((chunk) => chunk.split('\n')[0]);
    expect(offenders).toEqual([]);
  });
```

- [ ] **Step 2: Run it to verify it passes on the current file**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=layout`

Expected: PASS — no header rules exist yet, so `offenders` is empty. Then sanity-check it can fail: temporarily add `:root[data-theme="zine"] .header-content { text-align: center; }` at the top level of `theme.css`, confirm the test goes red, and remove it. Report that you did this.

- [ ] **Step 3: Write the three header arrangements**

Append to the layout section of `src/theme.css`:

```css
/* --------------------------------------------------------------------------
   Per-mode header arrangement.

   All of it is confined to desktop. Below 721px the header collapses to a
   hamburger and .navigation becomes a slide-in drawer; rearranging it there
   would break the drawer, so the mobile header stays identical in every mode.
   -------------------------------------------------------------------------- */

@media (min-width: 721px) {
  /* --- Zine — a centred masthead: name, then nav, then actions. ---------
     --header-h is raised in Zine's token block rather than here, because it
     also drives .main-content's top padding and html's scroll-padding-top. */
  :root[data-theme="zine"] .header-content {
    flex-direction: column;
    justify-content: center;
    row-gap: 0.5rem;
  }

  :root[data-theme="zine"] .contact-info {
    padding-left: 0;
    margin-left: 0;
    border: 0;
  }

  /* --- Index — utilitarian: nav pulled hard against the wordmark. ------- */
  :root[data-theme="index"] .navigation {
    margin-inline: 0.5rem auto;
  }

  :root[data-theme="index"] .contact-links {
    display: none;
  }

  /* --- Gallery — a quiet centred bar so the images lead. ---------------- */
  :root[data-theme="gallery"] .wordmark {
    margin-inline: auto 0;
  }

  :root[data-theme="gallery"] .navigation {
    margin-inline: auto;
  }

  :root[data-theme="gallery"] .contact-links {
    display: none;
  }
}
```

- [ ] **Step 4: Raise Zine's header height**

In Zine's token block in `src/theme.css`, beside its other layout tokens, add:

```css
  --header-h: 132px;
```

Everything that positions against the header — the fixed header's own height, `.main-content`'s top padding, and `html`'s `scroll-padding-top` — already reads this token, so the stacked masthead does not need any of them restated.

- [ ] **Step 5: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, 223 tests. The allowlist test must accept every new property; if it rejects one, decide whether it is genuinely layout before adding it, and say so in your report.

- [ ] **Step 6: Commit**

```bash
git add src/theme.css src/layout.test.js
git commit -m "feat: give Index, Gallery and Zine their own header arrangement"
```

---

## Task 7: Console as a left rail

The most dramatic arrangement available without conditional rendering: Console's header becomes a fixed vertical sidebar and the page shifts right.

**Files:**
- Modify: `src/App.css`, `src/theme.css`, `src/layout.test.js`

**Interfaces:**
- Consumes: the layout section and allowlist from Task 3, the media-query rule from Task 6.
- Produces: a `--rail-w` token, base value `0px`.

- [ ] **Step 1: Add the `--rail-w` token and wire the offsets**

Keeping the content offset token-driven avoids a second scoped rule and keeps it in step with `--header-h`.

In `src/App.css`'s `:root`, beside the other layout tokens:

```css
  --rail-w: 0px;   /* width of the vertical nav rail; 0 unless a mode uses one */
```

Then `.main-content` (around line 665) becomes:

```css
.main-content {
  padding-top: var(--header-h);
  padding-left: var(--rail-w);
}
```

and the footer needs the same shift. In `src/components/Footer.css`, add to the `.site-footer` rule:

```css
  padding-left: var(--rail-w);
```

- [ ] **Step 2: Extend the allowlist**

The rail genuinely needs positioning properties. Add to `ALLOWED_PROPERTIES` in `src/layout.test.js`:

```js
  'position', 'inset', 'top', 'right', 'bottom', 'left', 'height', 'min-height',
  'border-right', 'flex', 'writing-mode',
```

Note in your report that this is a deliberate widening, and why: a rail cannot be expressed without positioning.

- [ ] **Step 3: Write the rail**

Append to the `@media (min-width: 721px)` block in `src/theme.css`'s layout section:

```css
  /* --- Console — the header becomes a fixed vertical rail. -------------
     Console sets --header-h: 0px and --rail-w: 216px in its token block, so
     .main-content and .site-footer shift right instead of down without either
     of them being restated here. */
  :root[data-theme="console"] .main-header {
    inset: 0 auto 0 0;
    width: var(--rail-w);
    height: 100%;
    align-items: stretch;
    border-bottom: 0;
    border-right: var(--rule-w) solid var(--rule);
  }

  :root[data-theme="console"] .header-content {
    flex-direction: column;
    align-items: flex-start;
    height: 100%;
    padding-block: 1.25rem;
    row-gap: 1.25rem;
  }

  :root[data-theme="console"] .navigation {
    flex-direction: column;
    align-items: stretch;
    width: 100%;
  }

  /* Pushed to the foot of the rail. */
  :root[data-theme="console"] .contact-info {
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    margin-top: auto;
    margin-left: 0;
    padding-left: 0;
    border-left: 0;
    row-gap: 0.75rem;
  }

  /* The progress bar tracks the bottom edge of a horizontal header; on a rail
     it would be a 2px sliver down one side. Hidden rather than reoriented. */
  :root[data-theme="console"] .scroll-progress {
    display: none;
  }
```

- [ ] **Step 4: Set Console's tokens**

In Console's token block in `src/theme.css`, beside its other layout tokens:

```css
  --header-h: 0px;
  --rail-w: 216px;
```

Leave `--container-w: 100%` as it is — the content area is already full-bleed and now simply starts after the rail.

- [ ] **Step 5: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS, 223 tests.

- [ ] **Step 6: Verify in a browser — this task is not done until you have looked**

Build, serve on 4173, and check Console at 1280x900 and at 700x800 (below the 721px breakpoint):

- At 1280: the rail is on the left, full height, nav stacked, actions at the foot. Content and footer both start after it with no overlap and no horizontal scrollbar.
- At 700: the rail is **gone** — the header is back to the normal top bar with a working hamburger, because every rail rule sits inside `min-width: 721px`. `--rail-w` still resolves to `216px` from Console's token block below that width, so confirm `.main-content`'s left padding does not strand the content. If it does, move `--rail-w` out of the token block into the media-scoped rule, or zero it in a `max-width: 720px` block, and say which you chose.
- The mobile drawer still opens and closes.
- Switching away from Console restores the top bar with no leftover offset.

- [ ] **Step 7: Commit**

```bash
git add src/App.css src/theme.css src/components/Footer.css src/layout.test.js
git commit -m "feat: render Console as a fixed left nav rail"
```
