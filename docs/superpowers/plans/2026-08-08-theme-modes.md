# Theme Modes Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add six switchable visual modes (Paper, Ink, Midnight, Blueprint, Terminal, Solar) to the portfolio, driven entirely by CSS custom properties, with a header switcher, ⌘K commands, a `Shift+T` shortcut, and a shareable `?theme=` URL param.

**Architecture:** A `data-theme` attribute on `<html>` selects one of six token blocks in a new `src/theme.css`. Every colour in the site already resolves through semantic tokens (`--ink`, `--paper`, `--c-*`), so no component logic changes. Theme state lives in a new `ThemeContext`, separate from the existing filter-oriented `SiteContext`. Tests parse `theme.css` as text and assert contrast and completeness, because jsdom does not resolve CSS custom properties.

**Tech Stack:** React 19, Create React App (`react-scripts` 5), Jest + React Testing Library, plain CSS with custom properties. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-08-08-portfolio-theme-modes-design.md`

## Global Constraints

These apply to every task.

- **Run tests with** `CI=true npx react-scripts test --watchAll=false` (CRA's watch mode never exits). Scope to one file with `--testPathPattern=<name>`.
- **The six theme ids, in cycle order:** `paper`, `ink`, `midnight`, `blueprint`, `terminal`, `solar`. `paper` is the default.
- **`prefers-color-scheme` is never consulted.** A first-time visitor always gets Paper.
- **Paper's rendered appearance must not change.** It is the approved existing design. Tasks 1 and 3 are pure refactors — if Paper looks different, the refactor is wrong.
- **Every `--ink*`, `--c-*` (non-tint), `--inv-ink*`, `--inv-c-*` (non-tint), `--paper`, `--paper-2`, `--card`, `--inv-ground`, `--inv-paper` and `--inv-card` value must be an opaque hex colour.** Only `*-tint` tokens and scrims may use `rgba()`. The contrast test depends on this.
- **URL writes use `history.replaceState`, never `pushState`** — matching the existing filter convention in `SiteContext.js`.
- **Colour encodes meaning.** All six `--c-*` hues exist in every theme; a theme may never collapse them toward its accent.
- **Verified contrast thresholds** (these exact numbers — they were checked against all six palettes and against the existing Paper design):
  - `--ink`, `--ink-2`, `--ink-3`, and all six `--c-*`: **≥ 4.5:1** against `--paper`, `--paper-2` and `--card`
  - `--ink-4`: **≥ 2.4:1** (faint by design — Paper ships at 2.48:1; this is an "is it visible at all" floor, not a WCAG conformance claim)
  - the `--inv-*` counterparts: same thresholds against `--inv-ground`
  - hue separation between any two of the six `--c-*`: **≥ 18°**
- **Commit after every task.**

---

## File Structure

**New**

| File | Responsibility |
|------|----------------|
| `src/data/themes.js` | The six theme descriptors (id, label, hint, scheme, swatch) and pure helpers over them. No CSS, no React. |
| `src/data/themes.test.js` | Metadata tests for the above. |
| `src/theme.css` | Six `[data-theme="…"]` token blocks. Tokens only — never selects a component. |
| `src/theme.test.js` | Parses `theme.css` and `App.css`; asserts token completeness, contrast, hue separation, distinct grounds. |
| `src/testUtils/css.js` | Test-only helpers: read/parse CSS files, contrast ratio, hue angle. Not a test file itself. |
| `src/ThemeContext.js` | `ThemeProvider`, `useTheme()`, and the pure `resolveTheme()`. Owns persistence and DOM side effects. |
| `src/ThemeContext.test.js` | Resolution order, persistence, DOM attributes. |
| `src/components/ThemeSwitcher.js` | Header trigger + popover listing all six. |
| `src/components/ThemeSwitcher.css` | Styles for the above. |
| `src/components/ThemeSwitcher.test.js` | Rendering, selection, keyboard, ARIA. |

**Modified**

| File | Change |
|------|--------|
| `src/App.css` | `:root` gains `--rule-w`, shadow, scrim and `--inv-*` tokens; imports `theme.css`; literals replaced |
| `src/App.js` | Wrap in `ThemeProvider`, mount `ThemeSwitcher`, add `Shift+T` |
| `src/components/Workflows.css` | Inversion literals → `--inv-*` |
| `src/components/Footer.css` | Inversion literals → `--inv-*` |
| `src/components/Projects.css` | Scrim literals → tokens; `1px solid` → `var(--rule-w)` |
| `src/components/CommandPalette.css` | Same |
| `src/components/CommandPalette.js` | Six `Theme: …` commands |
| `src/components/Hero.css`, `src/components/Skills.css` | `1px solid` → `var(--rule-w)` |
| `public/index.html` | Pre-paint theme script |

---

## Task 1: Token groundwork — texture and scrim tokens

Pure refactor. Introduces the knobs themes will later turn, and removes every colour literal from the four non-inverted CSS files. **Paper must look identical afterwards.**

**Files:**
- Create: `src/testUtils/css.js`, `src/theme.test.js`
- Modify: `src/App.css`, `src/components/Projects.css`, `src/components/CommandPalette.css`, `src/components/Hero.css`, `src/components/Skills.css`, `src/components/Workflows.css`

**Interfaces:**
- Produces: `src/testUtils/css.js` exporting `readCss(relPath) → string`, `parseBlocks(css) → { [selectorKey]: { '--token': 'value' } }`, `contrastRatio(hexA, hexB) → number`, `hueAngle(hex) → number`, `hueSeparation(hexA, hexB) → number`, `colourLiterals(css) → string[]`. Tasks 3 and 4 consume all of these.

- [ ] **Step 1: Write the CSS test helper**

Create `src/testUtils/css.js`. This is not a test file — CRA only treats `*.test.js` and `__tests__/` as tests, so it will not be collected.

```js
// Test-only helpers for asserting on CSS files as text.
//
// jsdom does not resolve CSS custom properties, so getComputedStyle cannot tell
// us what --ink is under [data-theme="terminal"]. Reading the stylesheet as text
// and parsing it ourselves is the only way to test the token layer.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..');

function readCss(relPath) {
  return fs.readFileSync(path.join(SRC, relPath), 'utf8');
}

// Strips comments, then pulls every `selector { --token: value; }` block.
// Keyed by the selector text with whitespace collapsed.
function parseBlocks(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  const blocks = {};
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = blockRe.exec(clean)) !== null) {
    const selector = match[1].trim().replace(/\s+/g, ' ');
    const tokens = {};
    const tokenRe = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let decl;
    while ((decl = tokenRe.exec(match[2])) !== null) {
      tokens[decl[1]] = decl[2].trim();
    }
    if (Object.keys(tokens).length) {
      blocks[selector] = { ...(blocks[selector] || {}), ...tokens };
    }
  }
  return blocks;
}

function toRgb(colour) {
  const value = colour.trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!hexMatch) throw new Error(`Not an opaque hex colour: "${colour}"`);
  let hex = hexMatch[1];
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function relativeLuminance(colour) {
  const [r, g, b] = toRgb(colour).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function hueAngle(colour) {
  const [r, g, b] = toRgb(colour).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  if (delta === 0) return 0;
  let sector;
  if (max === r) sector = ((g - b) / delta) % 6;
  else if (max === g) sector = (b - r) / delta + 2;
  else sector = (r - g) / delta + 4;
  return (sector * 60 + 360) % 360;
}

function hueSeparation(a, b) {
  const d = Math.abs(hueAngle(a) - hueAngle(b)) % 360;
  return d > 180 ? 360 - d : d;
}

// Every hex or rgb()/rgba() literal in the file, ignoring comments.
function colourLiterals(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return clean.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) || [];
}

module.exports = {
  readCss,
  parseBlocks,
  contrastRatio,
  hueAngle,
  hueSeparation,
  colourLiterals,
};
```

- [ ] **Step 2: Write the failing hygiene test**

Create `src/theme.test.js`. Task 4 will add the palette tests to this same file.

```js
const { readCss, colourLiterals } = require('./testUtils/css');

// Files whose colour must come entirely from tokens. App.css is exempt because
// :root is where the tokens are defined; Workflows.css and Footer.css join this
// list in Task 3, once their inversion moves to --inv-*.
const TOKEN_ONLY = [
  'components/Projects.css',
  'components/CommandPalette.css',
  'components/Hero.css',
  'components/Skills.css',
];

describe('colour literals', () => {
  test.each(TOKEN_ONLY)('%s contains no colour literals', (file) => {
    expect(colourLiterals(readCss(file))).toEqual([]);
  });

  test('App.css declares literals only inside :root', () => {
    const css = readCss('App.css');
    // Everything before the first rule after :root is the token block.
    const afterRoot = css.slice(css.indexOf('/* ---'), css.length);
    const outsideRoot = afterRoot.slice(afterRoot.indexOf('Reset & base'));
    expect(colourLiterals(outsideRoot)).toEqual([]);
  });
});
```

- [ ] **Step 3: Run the test to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=theme`

Expected: FAIL. `Projects.css` reports four literals (`rgba(18, 20, 15, 0.82)`, `rgba(18, 20, 15, 0.55)`, `rgba(251, 250, 247, 0.9)`, `rgba(251, 250, 247, 0.92)`), `CommandPalette.css` reports two, and `App.css` reports the `#fff`, `rgba(18, 20, 15, 0.34)`, `rgba(18, 20, 15, 0.5)` and four `rgba(251, 250, 247, …)` values outside `:root`. `Hero.css` and `Skills.css` should already pass.

- [ ] **Step 4: Add the new tokens to `:root`**

In `src/App.css`, inside the `:root` block, after the `--radius-lg: 6px;` line, add:

```css
  /* --- Texture ----------------------------------------------------------
     The knobs a theme turns to stop being merely a recolour. Border weight is
     a token because Terminal and Solar want a heavier hairline; the three
     shadows are the site's entire elevation vocabulary. */
  --rule-w: 1px;
  --shadow-card: 0 10px 24px -22px rgba(18, 20, 15, 0.5);
  --shadow-modal: 0 32px 64px -32px rgba(18, 20, 15, 0.5);

  /* --- Overlays ---------------------------------------------------------- */
  --scrim: rgba(18, 20, 15, 0.34);          /* behind the mobile drawer */
  --scrim-strong: rgba(18, 20, 15, 0.55);   /* behind modals and the palette */
  --media-badge: rgba(18, 20, 15, 0.82);    /* label chip over a screenshot */
  --glass: rgba(251, 250, 247, 0.9);        /* floating control over media */
  --on-accent: #ffffff;                     /* text on an accent-filled ground */
```

- [ ] **Step 5: Replace the literals in `App.css`**

Four edits in `src/App.css`:

```css
/* ::selection — was: color: #fff; */
::selection {
  background: var(--accent);
  color: var(--on-accent);
}
```

```css
/* .main-header.scrolled — was: box-shadow: 0 10px 24px -22px rgba(18, 20, 15, 0.5); */
.main-header.scrolled {
  border-bottom-color: var(--rule);
  box-shadow: var(--shadow-card);
}
```

```css
/* .nav-scrim — was: background: rgba(18, 20, 15, 0.34); */
.nav-scrim {
  position: fixed;
  inset: 0;
  background: var(--scrim);
```

The `.copy-email.on-ink` rules (around line 645) use `rgba(251, 250, 247, …)`. Leave them for now — they are part of the inversion and Task 3 converts them. Add this comment above them so the intent is obvious:

```css
/* On the inverted footer the same control has to flip. Converted to --inv-* in
   Task 3; until then these literals are the known exception. */
```

Then widen the `App.css` assertion in `src/theme.test.js` to tolerate exactly that block for now:

```js
  test('App.css declares literals only inside :root', () => {
    const css = readCss('App.css');
    const afterRoot = css.slice(css.indexOf('Reset & base'));
    // .copy-email.on-ink is the inversion holdout; Task 3 removes this allowance.
    const withoutOnInk = afterRoot.replace(/\.copy-email\.on-ink[\s\S]*?\n}\n/g, '');
    expect(colourLiterals(withoutOnInk)).toEqual([]);
  });
```

- [ ] **Step 6: Replace the literals in `Projects.css` and `CommandPalette.css`**

`src/components/Projects.css` — four replacements:

```css
/* the small label chip over a screenshot (~line 192) */
  background: var(--media-badge);
```
```css
/* the modal backdrop (~line 898) */
  background: var(--scrim-strong);
```
```css
/* the two floating controls over media (~lines 934 and 990). The originals were
   0.9 and 0.92 — deliberately consolidated to one token; the 2% is invisible. */
  background: var(--glass);
```

`src/components/CommandPalette.css` — two replacements:

```css
/* the palette backdrop (~line 16) — was rgba(18, 20, 15, 0.5) */
  background: var(--scrim-strong);
```
```css
/* the palette panel (~line 35) */
  box-shadow: var(--shadow-modal);
```

- [ ] **Step 7: Replace the border weights**

46 declarations across six files read `1px solid var(--rule…)`. Run the mechanical replacement:

```bash
cd /Users/rv/Documents/Developments/my-portofolio
sed -i '' -E 's/1px solid var\(--rule/var(--rule-w) solid var(--rule/g' \
  src/App.css src/components/Projects.css src/components/CommandPalette.css \
  src/components/Hero.css src/components/Skills.css src/components/Workflows.css
```

Verify the count changed and nothing else did:

```bash
grep -rc 'var(--rule-w) solid' src/App.css src/components/*.css
grep -rn '1px solid var(--rule' src/App.css src/components/*.css   # expect no output
```

Expected: 46 total across the six files, and the second grep prints nothing.

- [ ] **Step 8: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS — the new `theme.test.js` hygiene tests plus the four existing `App.test.js` tests and the 21 in `projects.test.js`.

- [ ] **Step 9: Verify Paper is visually unchanged**

Run `npm start`, open the site, and confirm nothing moved: header shadow on scroll, project card borders, the modal backdrop, the ⌘K palette. This task is a refactor; any visible difference is a mistake.

- [ ] **Step 10: Commit**

```bash
git add src/testUtils/css.js src/theme.test.js src/App.css src/components/*.css
git commit -m "refactor: extract texture and overlay tokens

Border weight, the three shadows and every overlay colour become tokens so a
theme can turn them. No visual change to Paper."
```

---

## Task 2: Theme descriptors

Pure data and pure functions. No CSS, no React.

**Files:**
- Create: `src/data/themes.js`, `src/data/themes.test.js`

**Interfaces:**
- Produces: `THEMES` (ordered array), `THEME_IDS`, `DEFAULT_THEME`, `isThemeId(value) → boolean`, `themeById(id) → theme`, `nextThemeId(id) → string`. Tasks 4–8 all consume these.

- [ ] **Step 1: Write the failing test**

Create `src/data/themes.test.js`:

```js
import {
  THEMES,
  THEME_IDS,
  DEFAULT_THEME,
  isThemeId,
  themeById,
  nextThemeId,
} from './themes';

describe('theme descriptors', () => {
  test('there are six, in cycle order, starting with the default', () => {
    expect(THEME_IDS).toEqual([
      'paper', 'ink', 'midnight', 'blueprint', 'terminal', 'solar',
    ]);
    expect(DEFAULT_THEME).toBe('paper');
    expect(THEMES).toHaveLength(6);
  });

  test('every theme is fully described', () => {
    THEMES.forEach((theme) => {
      expect(typeof theme.label).toBe('string');
      expect(theme.label.length).toBeGreaterThan(0);
      expect(typeof theme.hint).toBe('string');
      expect(theme.hint.length).toBeGreaterThan(0);
      expect(['light', 'dark']).toContain(theme.scheme);
      // ground, accent, ink — the three chips the switcher renders
      expect(theme.swatch).toHaveLength(3);
      theme.swatch.forEach((c) => expect(c).toMatch(/^#[0-9a-f]{6}$/));
    });
  });

  test('labels and swatches are unique, so two rows never look alike', () => {
    expect(new Set(THEMES.map((t) => t.label)).size).toBe(6);
    expect(new Set(THEMES.map((t) => t.swatch[0])).size).toBe(6);
  });

  test('isThemeId rejects anything that is not one of the six', () => {
    expect(isThemeId('terminal')).toBe(true);
    expect(isThemeId('Terminal')).toBe(false);
    expect(isThemeId('dracula')).toBe(false);
    expect(isThemeId(null)).toBe(false);
    expect(isThemeId(undefined)).toBe(false);
    expect(isThemeId('')).toBe(false);
  });

  test('themeById falls back to the default rather than returning undefined', () => {
    expect(themeById('solar').id).toBe('solar');
    expect(themeById('nonsense').id).toBe(DEFAULT_THEME);
  });

  test('nextThemeId cycles and wraps', () => {
    expect(nextThemeId('paper')).toBe('ink');
    expect(nextThemeId('solar')).toBe('paper');
    expect(nextThemeId('nonsense')).toBe('ink');
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=themes`

Expected: FAIL — `Cannot find module './themes'`.

- [ ] **Step 3: Write the implementation**

Create `src/data/themes.js`:

```js
/**
 * The six visual modes.
 *
 * This file is metadata only — labels, and the three chips the switcher paints.
 * The actual palettes live in `src/theme.css`, keyed by the same ids. If you add
 * a theme here you must add a matching `[data-theme="<id>"]` block there, and
 * `src/theme.test.js` will fail until you do.
 */

export const THEMES = [
  {
    id: 'paper',
    label: 'Paper',
    hint: 'Ink on warm paper',
    scheme: 'light',
    swatch: ['#fbfaf7', '#0e6e4e', '#12140f'],
  },
  {
    id: 'ink',
    label: 'Ink',
    hint: 'The same page, at night',
    scheme: 'dark',
    swatch: ['#101210', '#5fd39b', '#f2f1ea'],
  },
  {
    id: 'midnight',
    label: 'Midnight',
    hint: 'Neutral greys, softer edges',
    scheme: 'dark',
    swatch: ['#0e0f11', '#8ab4ff', '#e8eaed'],
  },
  {
    id: 'blueprint',
    label: 'Blueprint',
    hint: 'Drafting cyan on navy',
    scheme: 'dark',
    swatch: ['#0b1a2e', '#7cc4ff', '#e4eefc'],
  },
  {
    id: 'terminal',
    label: 'Terminal',
    hint: 'Phosphor on black',
    scheme: 'dark',
    swatch: ['#080a08', '#4ade80', '#c8f5d2'],
  },
  {
    id: 'solar',
    label: 'Solar',
    hint: 'Hard shadows, warm light',
    scheme: 'light',
    swatch: ['#fff6e6', '#a8500a', '#1c1408'],
  },
];

export const THEME_IDS = THEMES.map((theme) => theme.id);

export const DEFAULT_THEME = 'paper';

export function isThemeId(value) {
  return typeof value === 'string' && THEME_IDS.includes(value);
}

export function themeById(id) {
  return THEMES.find((theme) => theme.id === id) || THEMES[0];
}

// Used by Shift+T. An unknown id starts the cycle from the beginning rather
// than throwing, so a stale URL param cannot wedge the shortcut.
export function nextThemeId(id) {
  const index = THEME_IDS.indexOf(id);
  return THEME_IDS[(index + 1) % THEME_IDS.length];
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=themes`

Expected: PASS, 6 tests.

- [ ] **Step 5: Commit**

```bash
git add src/data/themes.js src/data/themes.test.js
git commit -m "feat: add theme descriptors"
```

---

## Task 3: Move the inversion onto its own tokens

The Automation band and the Footer currently hardcode "dark band, light type". That assumption breaks on a dark theme. This task moves the inversion to an `--inv-*` set so each theme decides what "inverted" means. **Paper must still look identical.**

**Files:**
- Modify: `src/App.css`, `src/components/Workflows.css`, `src/components/Footer.css`, `src/theme.test.js`

**Interfaces:**
- Consumes: `readCss`, `colourLiterals` from `src/testUtils/css.js` (Task 1).
- Produces: the `--inv-*` token contract that Task 4's six theme blocks must satisfy: `--inv-ground`, `--inv-paper`, `--inv-card`, `--inv-ink`, `--inv-ink-2`, `--inv-ink-3`, `--inv-ink-4`, `--inv-rule`, `--inv-rule-strong`, `--inv-c-{green,blue,amber,plum,teal,rose}` and their `-tint` variants.

- [ ] **Step 1: Extend the hygiene test to cover the inverted files**

In `src/theme.test.js`, add the two files to `TOKEN_ONLY` and drop the `.copy-email.on-ink` allowance:

```js
const TOKEN_ONLY = [
  'components/Projects.css',
  'components/CommandPalette.css',
  'components/Hero.css',
  'components/Skills.css',
  'components/Workflows.css',
  'components/Footer.css',
];
```

```js
  test('App.css declares literals only inside :root', () => {
    const css = readCss('App.css');
    const afterRoot = css.slice(css.indexOf('Reset & base'));
    expect(colourLiterals(afterRoot)).toEqual([]);
  });
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=theme`

Expected: FAIL — `Workflows.css` reports 21 literals, `Footer.css` reports 13, and `App.css` reports the four `.copy-email.on-ink` values.

- [ ] **Step 3: Add the `--inv-*` tokens to `:root`**

In `src/App.css`, inside `:root`, after the `--on-accent` line added in Task 1:

```css
  /* --- Inverted surface --------------------------------------------------
     The Automation band and the footer are a different sheet, not the same
     paper. They used to hardcode "dark ground, light type", which is
     meaningless once the page itself is dark — so each theme now says what its
     inverted surface is. On light themes it goes dark, as it always has; on
     dark themes it goes *lighter* than the page, so the band still reads as a
     separate chapter.

     Written as literal colours on purpose. `--inv-ink: var(--paper)` would
     resolve against whatever --paper is in the consuming block, which is how
     headings go invisible. */
  --inv-ground: #12140f;
  --inv-paper: rgba(251, 250, 247, 0.04);
  --inv-card: rgba(251, 250, 247, 0.06);
  --inv-ink: #fbfaf7;
  --inv-ink-2: #cfcec7;
  --inv-ink-3: #a5a49c;
  --inv-ink-4: #93958c;
  --inv-rule: rgba(251, 250, 247, 0.14);
  --inv-rule-strong: rgba(251, 250, 247, 0.28);

  /* Components set --tone inline as var(--c-teal); inside an inverted band that
     has to resolve to the inverted palette, not the page-tuned one. */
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

  /* Controls that sit on the inverted surface. */
  --inv-hairline: rgba(251, 250, 247, 0.22);
  --inv-wash: rgba(251, 250, 247, 0.1);
```

- [ ] **Step 4: Rewrite the `.workflows` token block**

Replace lines 17–54 of `src/components/Workflows.css` (the whole `.workflows` rule) with:

```css
.workflows {
  /* The band redefines the site's semantic tokens in terms of the theme's
     inverted surface, so every rule below — and every component inside — keeps
     using --ink / --paper / --c-* and lands in the right register. */
  --ink: var(--inv-ink);
  --ink-2: var(--inv-ink-2);
  --ink-3: var(--inv-ink-3);
  --ink-4: var(--inv-ink-4);
  --rule: var(--inv-rule);
  --rule-strong: var(--inv-rule-strong);
  --paper: var(--inv-paper);
  --card: var(--inv-card);

  --c-green: var(--inv-c-green);
  --c-blue: var(--inv-c-blue);
  --c-amber: var(--inv-c-amber);
  --c-plum: var(--inv-c-plum);
  --c-teal: var(--inv-c-teal);
  --c-rose: var(--inv-c-rose);

  --c-green-tint: var(--inv-c-green-tint);
  --c-blue-tint: var(--inv-c-blue-tint);
  --c-amber-tint: var(--inv-c-amber-tint);
  --c-plum-tint: var(--inv-c-plum-tint);
  --c-teal-tint: var(--inv-c-teal-tint);
  --c-rose-tint: var(--inv-c-rose-tint);

  --tone: var(--c-teal);
  --tone-tint: var(--c-teal-tint);

  padding: var(--section-y) 0;
  background: var(--inv-ground);
  color: var(--ink-2);
}
```

Note the trap that made the original use literals is now handled differently: `--ink: var(--inv-ink)` is safe because `--inv-ink` is *not* redefined in this block — only `--ink`, `--paper` and friends are. Never point one of these at a token the same block also redefines.

- [ ] **Step 5: Convert `Footer.css`**

Thirteen replacements in `src/components/Footer.css`. The footer is an inverted surface, so it gets the same treatment. Replace each literal:

| Line (approx) | Was | Becomes |
|------|-----|---------|
| 8 | `background: var(--ink);` | `background: var(--inv-ground);` |
| 9 | `color: rgba(251, 250, 247, 0.72);` | `color: var(--inv-ink-2);` |
| 31 | `color: rgba(251, 250, 247, 0.45);` | `color: var(--inv-ink-3);` |
| 38 | `color: var(--paper);` | `color: var(--inv-ink);` |
| 47 | `color: rgba(251, 250, 247, 0.66);` | `color: var(--inv-ink-2);` |
| 89 | `border-color: rgba(251, 250, 247, 0.28);` | `border-color: var(--inv-rule-strong);` |
| 95 | `background: rgba(251, 250, 247, 0.08);` | `background: var(--inv-wash);` |
| 107 | `border-bottom: 1px solid rgba(251, 250, 247, 0.2);` | `border-bottom: var(--rule-w) solid var(--inv-rule-strong);` |
| 113 | `color: rgba(251, 250, 247, 0.45);` | `color: var(--inv-ink-3);` |
| 130 | `color: rgba(251, 250, 247, 0.66);` | `color: var(--inv-ink-2);` |
| 136 | `color: rgba(251, 250, 247, 0.4);` | `color: var(--inv-ink-4);` |
| 156 | `border: 1px solid rgba(251, 250, 247, 0.18);` | `border: var(--rule-w) solid var(--inv-rule);` |
| 158 | `color: rgba(251, 250, 247, 0.7);` | `color: var(--inv-ink-2);` |
| 180 | `border-top: 1px solid rgba(251, 250, 247, 0.14);` | `border-top: var(--rule-w) solid var(--inv-rule);` |
| 188 | `color: rgba(251, 250, 247, 0.45);` | `color: var(--inv-ink-3);` |

Also check for any `var(--ink)` / `var(--paper)` left in the file: inside the footer those now mean the wrong thing. Run `grep -n 'var(--ink\|var(--paper' src/components/Footer.css` and convert each to its `--inv-*` counterpart.

- [ ] **Step 6: Convert `.copy-email.on-ink` in `App.css`**

```css
/* On the inverted footer the same control has to flip. */
.copy-email.on-ink {
  border-color: var(--inv-hairline);
  background: transparent;
  color: var(--inv-ink-2);
}

.copy-email.on-ink:hover,
.copy-email.on-ink.is-copied {
  color: var(--inv-ink);
  border-color: var(--inv-ink);
  background: var(--inv-wash);
}
```

- [ ] **Step 7: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS. All six files in `TOKEN_ONLY` report zero literals, and `App.css` has none outside `:root`.

- [ ] **Step 8: Verify Paper is visually unchanged**

Run `npm start` and compare the Automation band and the footer against `git stash` / before. Ground colour, text greys, the hairlines between footer columns, the CopyEmail control's hover state, and the workflow tone colours must all look the same. The greys are now opaque hex rather than alpha-over-ink, which is why they were picked to match the composited result — but check.

- [ ] **Step 9: Commit**

```bash
git add src/App.css src/components/Workflows.css src/components/Footer.css src/theme.test.js
git commit -m "refactor: move the inverted band onto --inv-* tokens

The Automation band and footer hardcoded 'dark ground, light type', which is
meaningless once the page itself is dark. Each theme now declares its own
inverted surface. No visual change to Paper."
```

---

## Task 4: The six palettes

**Files:**
- Create: `src/theme.css`
- Modify: `src/App.css` (import), `src/theme.test.js` (palette assertions)

**Interfaces:**
- Consumes: `readCss`, `parseBlocks`, `contrastRatio`, `hueSeparation` from `src/testUtils/css.js`; `THEMES`, `THEME_IDS` from `src/data/themes.js`.
- Produces: `src/theme.css` with a `[data-theme="<id>"]` block per theme.

Every value below has been checked against the thresholds in Global Constraints. Type them exactly.

- [ ] **Step 1: Write the failing palette tests**

Append to `src/theme.test.js`:

```js
const { readCss, parseBlocks, contrastRatio, hueSeparation } = require('./testUtils/css');
const { THEMES, THEME_IDS } = require('./data/themes');

const CATEGORIES = ['green', 'blue', 'amber', 'plum', 'teal', 'rose'];

// Every token a theme block must declare. A theme that quietly inherits one of
// Paper's colours is exactly the bug this catches.
const REQUIRED = [
  '--ink', '--ink-2', '--ink-3', '--ink-4',
  '--paper', '--paper-2', '--card',
  '--rule', '--rule-strong',
  '--accent', '--accent-deep', '--accent-tint',
  '--radius', '--radius-lg', '--rule-w',
  '--shadow-card', '--shadow-modal',
  '--scrim', '--scrim-strong', '--media-badge', '--glass', '--on-accent',
  '--inv-ground', '--inv-paper', '--inv-card',
  '--inv-ink', '--inv-ink-2', '--inv-ink-3', '--inv-ink-4',
  '--inv-rule', '--inv-rule-strong', '--inv-hairline', '--inv-wash',
  ...CATEGORIES.flatMap((c) => [`--c-${c}`, `--c-${c}-tint`]),
  ...CATEGORIES.flatMap((c) => [`--inv-c-${c}`, `--inv-c-${c}-tint`]),
];

const themeBlocks = parseBlocks(readCss('theme.css'));
const tokensFor = (id) => themeBlocks[`[data-theme="${id}"]`];

describe('theme.css', () => {
  test('declares a block for each of the six themes', () => {
    THEME_IDS.forEach((id) => {
      expect(tokensFor(id)).toBeDefined();
    });
  });

  test('declares no selector that is not a theme block', () => {
    const allowed = new Set(THEME_IDS.map((id) => `[data-theme="${id}"]`));
    // Blueprint's grid is the one permitted exception.
    allowed.add('[data-theme="blueprint"] body');
    Object.keys(themeBlocks).forEach((selector) => {
      expect(allowed.has(selector)).toBe(true);
    });
  });

  describe.each(THEME_IDS)('%s', (id) => {
    const tokens = () => tokensFor(id) || {};

    test('declares every required token', () => {
      const missing = REQUIRED.filter((token) => !(token in tokens()));
      expect(missing).toEqual([]);
    });

    // Collected rather than asserted one at a time: a failure then names every
    // offending token and its actual ratio, instead of stopping at the first.
    const failures = (pairs) =>
      pairs
        .filter(([fg, bg, min]) => contrastRatio(fg.value, bg.value) < min)
        .map(([fg, bg, min]) =>
          `${fg.name} on ${bg.name} = ${contrastRatio(fg.value, bg.value).toFixed(2)} (need ${min})`
        );

    test('ink and category colours clear 4.5:1 on every surface', () => {
      const t = tokens();
      const named = (name) => ({ name, value: t[name] });
      const surfaces = ['--paper', '--paper-2', '--card'].map(named);
      const foregrounds = ['--ink', '--ink-2', '--ink-3',
        ...CATEGORIES.map((c) => `--c-${c}`)].map(named);

      const pairs = [];
      surfaces.forEach((surface) => {
        foregrounds.forEach((fg) => pairs.push([fg, surface, 4.5]));
        // --ink-4 is faint by design: placeholders and disabled text. The floor
        // is "still visible", not a WCAG conformance claim. Paper ships at 2.48.
        pairs.push([named('--ink-4'), surface, 2.4]);
      });

      expect(failures(pairs)).toEqual([]);
    });

    test('the inverted surface clears the same thresholds', () => {
      const t = tokens();
      const named = (name) => ({ name, value: t[name] });
      const ground = named('--inv-ground');

      const pairs = ['--inv-ink', '--inv-ink-2', '--inv-ink-3',
        ...CATEGORIES.map((c) => `--inv-c-${c}`)]
        .map((name) => [named(name), ground, 4.5]);
      pairs.push([named('--inv-ink-4'), ground, 2.4]);

      expect(failures(pairs)).toEqual([]);
    });

    test('the six category hues stay tellable apart', () => {
      const t = tokens();
      for (let i = 0; i < CATEGORIES.length; i += 1) {
        for (let j = i + 1; j < CATEGORIES.length; j += 1) {
          const a = CATEGORIES[i];
          const b = CATEGORIES[j];
          expect(hueSeparation(t[`--c-${a}`], t[`--c-${b}`])).toBeGreaterThanOrEqual(18);
          expect(hueSeparation(t[`--inv-c-${a}`], t[`--inv-c-${b}`])).toBeGreaterThanOrEqual(18);
        }
      }
    });

    test('the declared scheme matches the actual ground', () => {
      const t = tokens();
      const descriptor = THEMES.find((theme) => theme.id === id);
      // White contrasts more with a dark ground than black does.
      const groundIsDark =
        contrastRatio('#ffffff', t['--paper']) > contrastRatio('#000000', t['--paper']);
      expect(groundIsDark).toBe(descriptor.scheme === 'dark');
    });

    test('the descriptor swatch matches the palette', () => {
      const t = tokens();
      const descriptor = THEMES.find((theme) => theme.id === id);
      expect(descriptor.swatch).toEqual([t['--paper'], t['--accent'], t['--ink']]);
    });
  });

  test('no two themes share a page ground', () => {
    const grounds = THEME_IDS.map((id) => tokensFor(id)['--paper']);
    expect(new Set(grounds).size).toBe(THEME_IDS.length);
  });
});
```

- [ ] **Step 2: Run the tests to verify they fail**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=theme`

Expected: FAIL — `ENOENT` on `src/theme.css`.

- [ ] **Step 3: Write `src/theme.css`**

Create the file. Paper is restated in full rather than relying on `:root`, so all six palettes read side by side and the test finds them in one place.

```css
/* ==========================================================================
   Theme modes.

   Six palettes, selected by `data-theme` on <html>. Tokens only — nothing in
   this file may select a component. `:root` in App.css stays as the fallback
   base, so a token a theme forgets still resolves to something legible; the
   completeness test in theme.test.js is what stops that happening silently.

   Rules that keep this file honest:
   - Every ink and category colour is opaque hex. Only tints and scrims use
     rgba(), because the contrast test cannot composite.
   - Every theme declares all six --c-* hues. Colour is information here: hue
     maps to a project category. A theme may not collapse them to its accent.
   - The --inv-* set is the "other sheet of paper" the Automation band and the
     footer sit on. On light themes it is darker than the page; on dark themes
     it is *lighter*, so the band stays a visible chapter break either way.
   ========================================================================== */

/* --- Paper — ink on warm paper. The default and the original design. ------ */
[data-theme="paper"] {
  --ink: #12140f;
  --ink-2: #3b3f36;
  --ink-3: #6b6e66;
  --ink-4: #9a9c93;

  --paper: #fbfaf7;
  --paper-2: #f4f2ec;
  --card: #ffffff;

  --rule: #e4e2da;
  --rule-strong: #cbc8bd;

  --accent: #0e6e4e;
  --accent-deep: #0a5239;
  --accent-tint: #e9f2ed;

  --c-green: #0e6e4e;
  --c-blue: #1f5aa8;
  --c-amber: #8f5410;
  --c-plum: #74357f;
  --c-teal: #0f666e;
  --c-rose: #a1364f;

  --c-green-tint: #e9f2ed;
  --c-blue-tint: #e8eef8;
  --c-amber-tint: #f6efe4;
  --c-plum-tint: #f2eaf4;
  --c-teal-tint: #e6f0f1;
  --c-rose-tint: #f8eaee;

  --radius: 4px;
  --radius-lg: 6px;
  --rule-w: 1px;
  --shadow-card: 0 10px 24px -22px rgba(18, 20, 15, 0.5);
  --shadow-modal: 0 32px 64px -32px rgba(18, 20, 15, 0.5);

  --scrim: rgba(18, 20, 15, 0.34);
  --scrim-strong: rgba(18, 20, 15, 0.55);
  --media-badge: rgba(18, 20, 15, 0.82);
  --glass: rgba(251, 250, 247, 0.9);
  --on-accent: #ffffff;

  --inv-ground: #12140f;
  --inv-paper: rgba(251, 250, 247, 0.04);
  --inv-card: rgba(251, 250, 247, 0.06);
  --inv-ink: #fbfaf7;
  --inv-ink-2: #cfcec7;
  --inv-ink-3: #a5a49c;
  --inv-ink-4: #93958c;
  --inv-rule: rgba(251, 250, 247, 0.14);
  --inv-rule-strong: rgba(251, 250, 247, 0.28);
  --inv-hairline: rgba(251, 250, 247, 0.22);
  --inv-wash: rgba(251, 250, 247, 0.1);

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

/* --- Ink — the same page, at night. Warm greys, same green, same radius. -- */
[data-theme="ink"] {
  --ink: #f2f1ea;
  --ink-2: #c6c5bb;
  --ink-3: #9d9c93;
  --ink-4: #74736c;

  --paper: #101210;
  --paper-2: #171a17;
  --card: #1b1e1b;

  --rule: #2b2f2b;
  --rule-strong: #3f443f;

  --accent: #5fd39b;
  --accent-deep: #86e4b5;
  --accent-tint: rgba(95, 211, 155, 0.14);

  --c-green: #5fd39b;
  --c-blue: #7fb3f5;
  --c-amber: #e6b566;
  --c-plum: #c9a2e0;
  --c-teal: #58cfc4;
  --c-rose: #f0929f;

  --c-green-tint: rgba(95, 211, 155, 0.14);
  --c-blue-tint: rgba(127, 179, 245, 0.14);
  --c-amber-tint: rgba(230, 181, 102, 0.14);
  --c-plum-tint: rgba(201, 162, 224, 0.14);
  --c-teal-tint: rgba(88, 207, 196, 0.14);
  --c-rose-tint: rgba(240, 146, 159, 0.14);

  --radius: 4px;
  --radius-lg: 6px;
  --rule-w: 1px;
  --shadow-card: 0 10px 24px -20px rgba(0, 0, 0, 0.8);
  --shadow-modal: 0 32px 64px -28px rgba(0, 0, 0, 0.85);

  --scrim: rgba(0, 0, 0, 0.5);
  --scrim-strong: rgba(0, 0, 0, 0.7);
  --media-badge: rgba(8, 10, 8, 0.86);
  --glass: rgba(27, 30, 27, 0.92);
  --on-accent: #0a120d;

  /* Inverted goes *lighter* here — the band is a sheet of paper laid on ink. */
  --inv-ground: #f4f2ec;
  --inv-paper: rgba(18, 20, 15, 0.04);
  --inv-card: rgba(18, 20, 15, 0.06);
  --inv-ink: #12140f;
  --inv-ink-2: #3b3f36;
  --inv-ink-3: #6b6e66;
  --inv-ink-4: #9a9c93;
  --inv-rule: rgba(18, 20, 15, 0.14);
  --inv-rule-strong: rgba(18, 20, 15, 0.26);
  --inv-hairline: rgba(18, 20, 15, 0.22);
  --inv-wash: rgba(18, 20, 15, 0.08);

  --inv-c-green: #0e6e4e;
  --inv-c-blue: #1f5aa8;
  --inv-c-amber: #8f5410;
  --inv-c-plum: #74357f;
  --inv-c-teal: #0f666e;
  --inv-c-rose: #a1364f;

  --inv-c-green-tint: rgba(14, 110, 78, 0.12);
  --inv-c-blue-tint: rgba(31, 90, 168, 0.12);
  --inv-c-amber-tint: rgba(143, 84, 16, 0.12);
  --inv-c-plum-tint: rgba(116, 53, 127, 0.12);
  --inv-c-teal-tint: rgba(15, 102, 110, 0.12);
  --inv-c-rose-tint: rgba(161, 54, 79, 0.12);
}

/* --- Midnight — the conventional app dark. Neutral greys, rounder. ------- */
[data-theme="midnight"] {
  --ink: #e8eaed;
  --ink-2: #bcc0c7;
  --ink-3: #93989f;
  --ink-4: #6b7078;

  --paper: #0e0f11;
  --paper-2: #16181c;
  --card: #1a1d21;

  --rule: #292d33;
  --rule-strong: #3b4048;

  --accent: #8ab4ff;
  --accent-deep: #a9c8ff;
  --accent-tint: rgba(138, 180, 255, 0.14);

  --c-green: #5ddba0;
  --c-blue: #8ab4ff;
  --c-amber: #e8b569;
  --c-plum: #c4a5f0;
  --c-teal: #4fd4d4;
  --c-rose: #f4909f;

  --c-green-tint: rgba(93, 219, 160, 0.14);
  --c-blue-tint: rgba(138, 180, 255, 0.14);
  --c-amber-tint: rgba(232, 181, 105, 0.14);
  --c-plum-tint: rgba(196, 165, 240, 0.14);
  --c-teal-tint: rgba(79, 212, 212, 0.14);
  --c-rose-tint: rgba(244, 144, 159, 0.14);

  /* The one theme where radius goes up. Deeper, softer shadows to match. */
  --radius: 8px;
  --radius-lg: 12px;
  --rule-w: 1px;
  --shadow-card: 0 14px 34px -20px rgba(0, 0, 0, 0.85);
  --shadow-modal: 0 40px 80px -30px rgba(0, 0, 0, 0.9);

  --scrim: rgba(0, 0, 0, 0.5);
  --scrim-strong: rgba(0, 0, 0, 0.72);
  --media-badge: rgba(6, 7, 9, 0.86);
  --glass: rgba(26, 29, 33, 0.92);
  --on-accent: #0b1220;

  --inv-ground: #eceef1;
  --inv-paper: rgba(14, 15, 17, 0.04);
  --inv-card: rgba(14, 15, 17, 0.06);
  --inv-ink: #14161a;
  --inv-ink-2: #3a3f47;
  --inv-ink-3: #666c76;
  --inv-ink-4: #8d939c;
  --inv-rule: rgba(14, 15, 17, 0.14);
  --inv-rule-strong: rgba(14, 15, 17, 0.26);
  --inv-hairline: rgba(14, 15, 17, 0.22);
  --inv-wash: rgba(14, 15, 17, 0.08);

  --inv-c-green: #0f7146;
  --inv-c-blue: #1f52c4;
  --inv-c-amber: #8c5210;
  --inv-c-plum: #6d33a8;
  --inv-c-teal: #0d6a72;
  --inv-c-rose: #b52a4d;

  --inv-c-green-tint: rgba(15, 113, 70, 0.12);
  --inv-c-blue-tint: rgba(31, 82, 196, 0.12);
  --inv-c-amber-tint: rgba(140, 82, 16, 0.12);
  --inv-c-plum-tint: rgba(109, 51, 168, 0.12);
  --inv-c-teal-tint: rgba(13, 106, 114, 0.12);
  --inv-c-rose-tint: rgba(181, 42, 77, 0.12);
}

/* --- Blueprint — drafting cyan on navy, square corners, hairline grid. --- */
[data-theme="blueprint"] {
  --ink: #e4eefc;
  --ink-2: #b6cde8;
  --ink-3: #8ba7c8;
  --ink-4: #65809f;

  --paper: #0b1a2e;
  --paper-2: #0f2038;
  --card: #12263f;

  --rule: #1e3a5c;
  --rule-strong: #2d5480;

  --accent: #7cc4ff;
  --accent-deep: #a3d6ff;
  --accent-tint: rgba(124, 196, 255, 0.14);

  --c-green: #6ee7a8;
  --c-blue: #7cc4ff;
  --c-amber: #f0c274;
  --c-plum: #cbaaf0;
  --c-teal: #4fd8d0;
  --c-rose: #ff9ab0;

  --c-green-tint: rgba(110, 231, 168, 0.14);
  --c-blue-tint: rgba(124, 196, 255, 0.14);
  --c-amber-tint: rgba(240, 194, 116, 0.14);
  --c-plum-tint: rgba(203, 170, 240, 0.14);
  --c-teal-tint: rgba(79, 216, 208, 0.14);
  --c-rose-tint: rgba(255, 154, 176, 0.14);

  --radius: 0;
  --radius-lg: 0;
  --rule-w: 1px;
  --shadow-card: 0 10px 24px -20px rgba(0, 0, 0, 0.75);
  --shadow-modal: 0 32px 64px -28px rgba(0, 0, 0, 0.8);

  --scrim: rgba(4, 12, 22, 0.55);
  --scrim-strong: rgba(4, 12, 22, 0.75);
  --media-badge: rgba(4, 12, 22, 0.86);
  --glass: rgba(18, 38, 63, 0.92);
  --on-accent: #06182b;

  --inv-ground: #dde8f5;
  --inv-paper: rgba(11, 26, 46, 0.04);
  --inv-card: rgba(11, 26, 46, 0.06);
  --inv-ink: #08131f;
  --inv-ink-2: #2c3f55;
  --inv-ink-3: #556880;
  --inv-ink-4: #7a8ea3;
  --inv-rule: rgba(11, 26, 46, 0.14);
  --inv-rule-strong: rgba(11, 26, 46, 0.26);
  --inv-hairline: rgba(11, 26, 46, 0.22);
  --inv-wash: rgba(11, 26, 46, 0.08);

  --inv-c-green: #0d6b46;
  --inv-c-blue: #14509e;
  --inv-c-amber: #8a5310;
  --inv-c-plum: #6d3383;
  --inv-c-teal: #0d626c;
  --inv-c-rose: #a82f4e;

  --inv-c-green-tint: rgba(13, 107, 70, 0.12);
  --inv-c-blue-tint: rgba(20, 80, 158, 0.12);
  --inv-c-amber-tint: rgba(138, 83, 16, 0.12);
  --inv-c-plum-tint: rgba(109, 51, 131, 0.12);
  --inv-c-teal-tint: rgba(13, 98, 108, 0.12);
  --inv-c-rose-tint: rgba(168, 47, 78, 0.12);
}

/* --- Terminal — phosphor on black. Heavy rules, no shadow, no radius. ---- */
[data-theme="terminal"] {
  --ink: #c8f5d2;
  --ink-2: #94d6a4;
  --ink-3: #71ab7f;
  --ink-4: #527d5d;

  --paper: #080a08;
  --paper-2: #0d100d;
  --card: #0f130f;

  --rule: #1d2a1f;
  --rule-strong: #2f4433;

  --accent: #4ade80;
  --accent-deep: #7af0a4;
  --accent-tint: rgba(74, 222, 128, 0.14);

  /* Six hues that survive on near-black. A green-phosphor mode still has to
     encode six categories, so these are separated by hue, not by brightness. */
  --c-green: #4ade80;
  --c-blue: #7aa2ff;
  --c-amber: #ffc857;
  --c-plum: #d0a2ff;
  --c-teal: #2dd4bf;
  --c-rose: #ff8fa3;

  --c-green-tint: rgba(74, 222, 128, 0.14);
  --c-blue-tint: rgba(122, 162, 255, 0.14);
  --c-amber-tint: rgba(255, 200, 87, 0.14);
  --c-plum-tint: rgba(208, 162, 255, 0.14);
  --c-teal-tint: rgba(45, 212, 191, 0.14);
  --c-rose-tint: rgba(255, 143, 163, 0.14);

  --radius: 0;
  --radius-lg: 0;
  --rule-w: 2px;
  --shadow-card: none;
  --shadow-modal: none;

  --scrim: rgba(0, 0, 0, 0.6);
  --scrim-strong: rgba(0, 0, 0, 0.82);
  --media-badge: rgba(0, 0, 0, 0.88);
  --glass: rgba(15, 19, 15, 0.94);
  --on-accent: #04180b;

  /* Reverse video. */
  --inv-ground: #c8f5d2;
  --inv-paper: rgba(5, 10, 6, 0.05);
  --inv-card: rgba(5, 10, 6, 0.08);
  --inv-ink: #050a06;
  --inv-ink-2: #1d3524;
  --inv-ink-3: #365943;
  --inv-ink-4: #4f7d5d;
  --inv-rule: rgba(5, 10, 6, 0.18);
  --inv-rule-strong: rgba(5, 10, 6, 0.32);
  --inv-hairline: rgba(5, 10, 6, 0.26);
  --inv-wash: rgba(5, 10, 6, 0.1);

  --inv-c-green: #0b6b34;
  --inv-c-blue: #1e40af;
  --inv-c-amber: #7c4a06;
  --inv-c-plum: #6b21a8;
  --inv-c-teal: #0d6d63;
  --inv-c-rose: #a3123a;

  --inv-c-green-tint: rgba(11, 107, 52, 0.12);
  --inv-c-blue-tint: rgba(30, 64, 175, 0.12);
  --inv-c-amber-tint: rgba(124, 74, 6, 0.12);
  --inv-c-plum-tint: rgba(107, 33, 168, 0.12);
  --inv-c-teal-tint: rgba(13, 109, 99, 0.12);
  --inv-c-rose-tint: rgba(163, 18, 58, 0.12);
}

/* --- Solar — warm light, thick rules, hard offset shadows. --------------- */
[data-theme="solar"] {
  --ink: #1c1408;
  --ink-2: #3d2f18;
  --ink-3: #645032;
  --ink-4: #8a7350;

  --paper: #fff6e6;
  --paper-2: #ffedd0;
  --card: #fffdf8;

  --rule: #e8d2a8;
  --rule-strong: #d4b273;

  --accent: #a8500a;
  --accent-deep: #7d3a06;
  --accent-tint: #ffe9c9;

  --c-green: #126b33;
  --c-blue: #1d4ed8;
  --c-amber: #a8500a;
  --c-plum: #7e22ce;
  --c-teal: #0f766e;
  --c-rose: #be123c;

  --c-green-tint: rgba(18, 107, 51, 0.12);
  --c-blue-tint: rgba(29, 78, 216, 0.12);
  --c-amber-tint: rgba(168, 80, 10, 0.12);
  --c-plum-tint: rgba(126, 34, 206, 0.12);
  --c-teal-tint: rgba(15, 118, 110, 0.12);
  --c-rose-tint: rgba(190, 18, 60, 0.12);

  --radius: 0;
  --radius-lg: 0;
  --rule-w: 2px;
  --shadow-card: 3px 3px 0 var(--ink);
  --shadow-modal: 6px 6px 0 var(--ink);

  --scrim: rgba(28, 20, 8, 0.4);
  --scrim-strong: rgba(28, 20, 8, 0.6);
  --media-badge: rgba(28, 20, 8, 0.85);
  --glass: rgba(255, 253, 248, 0.93);
  --on-accent: #fff6e6;

  --inv-ground: #1c1408;
  --inv-paper: rgba(255, 246, 230, 0.05);
  --inv-card: rgba(255, 246, 230, 0.07);
  --inv-ink: #fff6e6;
  --inv-ink-2: #d9cbb2;
  --inv-ink-3: #ab9d85;
  --inv-ink-4: #7e7160;
  --inv-rule: rgba(255, 246, 230, 0.16);
  --inv-rule-strong: rgba(255, 246, 230, 0.3);
  --inv-hairline: rgba(255, 246, 230, 0.24);
  --inv-wash: rgba(255, 246, 230, 0.1);

  --inv-c-green: #5fd39b;
  --inv-c-blue: #9ab8f7;
  --inv-c-amber: #f0bd6a;
  --inv-c-plum: #d4aae8;
  --inv-c-teal: #58cfc4;
  --inv-c-rose: #f79aa6;

  --inv-c-green-tint: rgba(95, 211, 155, 0.14);
  --inv-c-blue-tint: rgba(154, 184, 247, 0.14);
  --inv-c-amber-tint: rgba(240, 189, 106, 0.14);
  --inv-c-plum-tint: rgba(212, 170, 232, 0.14);
  --inv-c-teal-tint: rgba(88, 207, 196, 0.14);
  --inv-c-rose-tint: rgba(247, 154, 166, 0.14);
}

/* Blueprint's drafting grid. The one texture in this file that is not a token;
   nothing depends on it, and it can be deleted if it fights the content. */
[data-theme="blueprint"] body {
  background-image:
    linear-gradient(rgba(124, 196, 255, 0.05) 1px, transparent 1px),
    linear-gradient(90deg, rgba(124, 196, 255, 0.05) 1px, transparent 1px);
  background-size: 32px 32px;
}
```

- [ ] **Step 4: Import the theme layer**

At the very top of `src/App.css`, before the comment header:

```css
@import './theme.css';
```

CSS requires `@import` to precede all other rules. Because `[data-theme]` blocks have higher specificity than `:root`, import order does not affect the cascade here — but the linter will complain if it is not first.

- [ ] **Step 5: Run the tests to verify they pass**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=theme`

Expected: PASS. If a contrast assertion fails, adjust the *colour*, never the threshold — the thresholds in Global Constraints were verified against all six palettes.

- [ ] **Step 6: Eyeball each theme**

Temporarily hardcode `<html data-theme="terminal">` in `public/index.html` (or set it from devtools) and walk the page for each of the six. Check specifically: the Automation band still reads as a separate chapter, project card tone colours are distinct, and the footer is legible. Revert the hardcoded attribute before committing.

- [ ] **Step 7: Commit**

```bash
git add src/theme.css src/App.css src/theme.test.js
git commit -m "feat: add the six theme palettes"
```

---

## Task 5: Theme state

**Files:**
- Create: `src/ThemeContext.js`, `src/ThemeContext.test.js`

**Interfaces:**
- Consumes: `THEMES`, `THEME_IDS`, `DEFAULT_THEME`, `isThemeId`, `themeById`, `nextThemeId` from `src/data/themes.js`.
- Produces: `ThemeProvider` (component), `useTheme() → { theme, setTheme, cycleTheme, themes }` where `theme` is the id string and `themes` is `THEMES`; `resolveTheme({ search, stored }) → id` (pure); `STORAGE_KEY` (`'ht-theme'`).

- [ ] **Step 1: Write the failing test**

Create `src/ThemeContext.test.js`:

```js
import { render, screen, act } from '@testing-library/react';
import { ThemeProvider, useTheme, resolveTheme, STORAGE_KEY } from './ThemeContext';

function Probe() {
  const { theme, setTheme, cycleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <button onClick={() => setTheme('solar')}>solar</button>
      <button onClick={cycleTheme}>cycle</button>
    </div>
  );
}

const renderWith = ({ search = '', stored = null } = {}) => {
  window.history.replaceState(null, '', `/${search}`);
  localStorage.clear();
  if (stored) localStorage.setItem(STORAGE_KEY, stored);
  document.documentElement.removeAttribute('data-theme');
  return render(<ThemeProvider><Probe /></ThemeProvider>);
};

describe('resolveTheme', () => {
  test('prefers the URL param', () => {
    expect(resolveTheme({ search: '?theme=terminal', stored: 'solar' })).toBe('terminal');
  });

  test('falls back to storage', () => {
    expect(resolveTheme({ search: '', stored: 'solar' })).toBe('solar');
  });

  test('falls back to paper — the OS preference is never consulted', () => {
    expect(resolveTheme({ search: '', stored: null })).toBe('paper');
  });

  test('ignores an unknown value rather than throwing', () => {
    expect(resolveTheme({ search: '?theme=dracula', stored: null })).toBe('paper');
    expect(resolveTheme({ search: '?theme=dracula', stored: 'ink' })).toBe('ink');
    expect(resolveTheme({ search: '', stored: 'nonsense' })).toBe('paper');
  });
});

describe('ThemeProvider', () => {
  test('starts on the resolved theme', () => {
    renderWith({ stored: 'blueprint' });
    expect(screen.getByTestId('theme')).toHaveTextContent('blueprint');
  });

  test('stamps data-theme and color-scheme on <html>', () => {
    renderWith({ stored: 'terminal' });
    expect(document.documentElement).toHaveAttribute('data-theme', 'terminal');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  test('a light theme declares a light color-scheme', () => {
    renderWith({ stored: 'solar' });
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  test('setTheme persists and updates the URL without a history entry', () => {
    renderWith();
    const before = window.history.length;

    act(() => { screen.getByText('solar').click(); });

    expect(screen.getByTestId('theme')).toHaveTextContent('solar');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('solar');
    expect(window.location.search).toBe('?theme=solar');
    expect(window.history.length).toBe(before);
  });

  test('the default theme is not written to the URL', () => {
    renderWith({ stored: 'ink' });
    act(() => { screen.getByText('cycle').click(); });   // ink -> midnight
    act(() => { screen.getByText('cycle').click(); });   // -> blueprint
    act(() => { screen.getByText('cycle').click(); });   // -> terminal
    act(() => { screen.getByText('cycle').click(); });   // -> solar
    act(() => { screen.getByText('cycle').click(); });   // -> paper
    expect(screen.getByTestId('theme')).toHaveTextContent('paper');
    expect(window.location.search).toBe('');
  });

  test('preserves other query params', () => {
    renderWith({ search: '?category=mobile' });
    act(() => { screen.getByText('solar').click(); });
    expect(window.location.search).toContain('category=mobile');
    expect(window.location.search).toContain('theme=solar');
  });

  test('survives localStorage being unavailable', () => {
    const getItem = jest.spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => { throw new Error('denied'); });
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => { throw new Error('denied'); });

    expect(() => renderWith()).not.toThrow();
    expect(screen.getByTestId('theme')).toHaveTextContent('paper');
    act(() => { screen.getByText('solar').click(); });
    expect(screen.getByTestId('theme')).toHaveTextContent('solar');

    getItem.mockRestore();
    setItem.mockRestore();
  });

  test('useTheme outside the provider is a clear error', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    quiet.mockRestore();
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=ThemeContext`

Expected: FAIL — `Cannot find module './ThemeContext'`.

- [ ] **Step 3: Write the implementation**

Create `src/ThemeContext.js`:

```js
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { THEMES, DEFAULT_THEME, isThemeId, themeById, nextThemeId } from './data/themes';

/**
 * Which of the six visual modes is showing.
 *
 * Kept apart from SiteContext on purpose: that one owns filtering, this one owns
 * appearance, and they never talk to each other. The choice round-trips through
 * the URL the same way filters do, so `?theme=terminal` is a link you can send.
 */

const ThemeContext = createContext(null);

export const STORAGE_KEY = 'ht-theme';

export const useTheme = () => {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useTheme must be used inside <ThemeProvider>');
  return value;
};

// Private-mode Safari throws on localStorage. Losing the preference is fine;
// taking the whole page down with it is not.
function readStored() {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStored(id) {
  try {
    localStorage.setItem(STORAGE_KEY, id);
  } catch {
    /* not fatal */
  }
}

/**
 * Pure so it can be tested without a DOM, and so the inline script in
 * public/index.html can mirror it exactly.
 *
 * KEEP IN SYNC with that script — it runs before this module loads, and a
 * disagreement shows up as a flash of the wrong theme on first paint.
 */
export function resolveTheme({ search = '', stored = null } = {}) {
  const fromUrl = new URLSearchParams(search).get('theme');
  if (isThemeId(fromUrl)) return fromUrl;
  if (isThemeId(stored)) return stored;
  return DEFAULT_THEME;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() =>
    resolveTheme({
      search: typeof window === 'undefined' ? '' : window.location.search,
      stored: readStored(),
    })
  );

  useEffect(() => {
    const root = document.documentElement;
    const descriptor = themeById(theme);

    root.setAttribute('data-theme', theme);
    // Gets the browser's own chrome — scrollbars, form controls, the overscroll
    // ground — to match, which CSS variables alone cannot do.
    root.style.colorScheme = descriptor.scheme;

    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', descriptor.swatch[0]);

    writeStored(theme);

    // replaceState, not pushState: switching themes is not navigation, and
    // stacking history entries would make the back button feel broken.
    const params = new URLSearchParams(window.location.search);
    if (theme === DEFAULT_THEME) params.delete('theme');
    else params.set('theme', theme);

    const search = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
    );
  }, [theme]);

  const setTheme = useCallback((id) => {
    if (isThemeId(id)) setThemeState(id);
  }, []);

  const cycleTheme = useCallback(() => {
    setThemeState((current) => nextThemeId(current));
  }, []);

  const value = useMemo(
    () => ({ theme, setTheme, cycleTheme, themes: THEMES }),
    [theme, setTheme, cycleTheme]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
```

- [ ] **Step 4: Run the test to verify it passes**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=ThemeContext`

Expected: PASS, 13 tests.

- [ ] **Step 5: Commit**

```bash
git add src/ThemeContext.js src/ThemeContext.test.js
git commit -m "feat: add theme state, persistence and ?theme= round-trip"
```

---

## Task 6: The switcher control

**Files:**
- Create: `src/components/ThemeSwitcher.js`, `src/components/ThemeSwitcher.css`, `src/components/ThemeSwitcher.test.js`

**Interfaces:**
- Consumes: `useTheme()` from `src/ThemeContext.js`; `THEMES` shape from `src/data/themes.js`.
- Produces: default-exported `<ThemeSwitcher />`, taking no props. Task 7 mounts it.

- [ ] **Step 1: Write the failing test**

Create `src/components/ThemeSwitcher.test.js`:

```js
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../ThemeContext';
import ThemeSwitcher from './ThemeSwitcher';

const setup = () => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  return {
    user: userEvent.setup(),
    ...render(<ThemeProvider><ThemeSwitcher /></ThemeProvider>),
  };
};

const trigger = () => screen.getByRole('button', { name: /theme/i });

describe('ThemeSwitcher', () => {
  test('starts closed', () => {
    setup();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('opens to all six themes, with the active one checked', async () => {
    const { user } = setup();
    await user.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    const items = screen.getAllByRole('menuitemradio');
    expect(items).toHaveLength(6);
    expect(screen.getByRole('menuitemradio', { name: /paper/i }))
      .toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: /terminal/i }))
      .toHaveAttribute('aria-checked', 'false');
  });

  test('choosing a theme applies it and closes the popover', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.click(screen.getByRole('menuitemradio', { name: /blueprint/i }));

    expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  test('Escape closes it and returns focus', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  test('clicking outside closes it', async () => {
    const { user } = setup();
    await user.click(trigger());
    await user.click(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  test('arrow keys move through the list and wrap', async () => {
    const { user } = setup();
    await user.click(trigger());

    const items = screen.getAllByRole('menuitemradio');
    expect(items[0]).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(items[1]).toHaveFocus();

    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(items[5]).toHaveFocus();
  });

  test('names the current theme for screen readers', async () => {
    const { user } = setup();
    expect(trigger()).toHaveAccessibleName(/paper/i);

    await user.click(trigger());
    await user.click(screen.getByRole('menuitemradio', { name: /solar/i }));
    expect(trigger()).toHaveAccessibleName(/solar/i);
  });
});
```

- [ ] **Step 2: Run the test to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=ThemeSwitcher`

Expected: FAIL — `Cannot find module './ThemeSwitcher'`.

- [ ] **Step 3: Write the component**

Create `src/components/ThemeSwitcher.js`:

```js
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaCheck } from 'react-icons/fa';
import { useTheme } from '../ThemeContext';
import './ThemeSwitcher.css';

/**
 * The header control for switching visual modes.
 *
 * A menu rather than a dialog: it is small and transient, so it deliberately
 * does not take a body scroll lock the way the palette and project modal do.
 */
function ThemeSwitcher() {
  const { theme, setTheme, themes } = useTheme();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  const active = themes.find((t) => t.id === theme) || themes[0];
  const activeIndex = themes.findIndex((t) => t.id === theme);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus && triggerRef.current) triggerRef.current.focus();
  }, []);

  // Focus the active row when the menu opens, so the keyboard lands somewhere
  // meaningful rather than on the first item every time.
  useEffect(() => {
    if (!open) return;
    const target = itemRefs.current[activeIndex >= 0 ? activeIndex : 0];
    if (target) target.focus();
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        close(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, close]);

  const onMenuKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    event.preventDefault();
    const current = itemRefs.current.indexOf(document.activeElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = (current + step + themes.length) % themes.length;
    const target = itemRefs.current[next];
    if (target) target.focus();
  };

  return (
    <div className="theme-switcher" ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        className="theme-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={`Theme: ${active.label}`}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span className="theme-chips" aria-hidden="true">
          {active.swatch.map((colour, index) => (
            <span
              key={index}
              className="theme-chip"
              style={{ background: colour }}
            />
          ))}
        </span>
        <span className="theme-trigger-text">{active.label}</span>
      </button>

      {open && (
        <div
          className="theme-menu"
          role="menu"
          aria-label="Appearance"
          onKeyDown={onMenuKeyDown}
        >
          <p className="theme-menu-title">Appearance</p>
          {themes.map((option, index) => (
            <button
              key={option.id}
              ref={(node) => { itemRefs.current[index] = node; }}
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
      )}
    </div>
  );
}

export default ThemeSwitcher;
```

- [ ] **Step 4: Write the styles**

Create `src/components/ThemeSwitcher.css`:

```css
/* ==========================================================================
   Theme switcher — the header control for the six visual modes.

   Written entirely against the semantic tokens, so it themes itself along with
   everything else.
   ========================================================================== */

.theme-switcher {
  position: relative;
}

.theme-trigger {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem 0.6rem;
  border: var(--rule-w) solid var(--rule);
  border-radius: var(--radius);
  background: var(--card);
  color: var(--ink-3);
  font-family: var(--font-mono);
  font-size: var(--t-2xs);
  letter-spacing: 0.04em;
  transition: border-color 0.2s var(--ease), color 0.2s var(--ease);
}

.theme-trigger:hover {
  border-color: var(--rule-strong);
  color: var(--ink);
}

.theme-chips {
  display: inline-flex;
  flex: none;
}

.theme-chip {
  width: 9px;
  height: 14px;
  border: var(--rule-w) solid var(--rule);
}

.theme-chip + .theme-chip {
  border-left: none;
}

.theme-menu {
  position: absolute;
  top: calc(100% + 0.5rem);
  right: 0;
  z-index: var(--z-drawer);
  width: 16rem;
  padding: 0.4rem;
  border: var(--rule-w) solid var(--rule-strong);
  border-radius: var(--radius-lg);
  background: var(--card);
  box-shadow: var(--shadow-modal);
}

.theme-menu-title {
  padding: 0.4rem 0.5rem 0.5rem;
  font-family: var(--font-mono);
  font-size: var(--t-2xs);
  font-weight: 600;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: var(--ink-4);
}

.theme-option {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  width: 100%;
  padding: 0.5rem;
  border-radius: var(--radius);
  text-align: left;
  color: var(--ink-2);
}

.theme-option:hover {
  background: var(--paper-2);
  color: var(--ink);
}

.theme-option.is-active {
  color: var(--ink);
}

.theme-option-text {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
  flex: 1;
}

.theme-option-label {
  font-size: var(--t-sm);
  font-weight: 550;
}

.theme-option-hint {
  font-size: var(--t-2xs);
  color: var(--ink-4);
}

.theme-option-check {
  flex: none;
  display: grid;
  place-items: center;
  width: 1rem;
  font-size: 0.7rem;
  color: var(--accent);
}

/* On a narrow header the label goes, the swatches stay — they are the part that
   tells you what you are looking at. */
@media (max-width: 900px) {
  .theme-trigger-text {
    display: none;
  }
}

@media (max-width: 420px) {
  .theme-menu {
    width: min(16rem, calc(100vw - 2rem));
  }
}
```

- [ ] **Step 5: Run the test to verify it passes**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=ThemeSwitcher`

Expected: PASS, 7 tests.

- [ ] **Step 6: Commit**

```bash
git add src/components/ThemeSwitcher.js src/components/ThemeSwitcher.css src/components/ThemeSwitcher.test.js
git commit -m "feat: add the theme switcher control"
```

---

## Task 7: Wire it into the site

**Files:**
- Modify: `src/App.js`, `src/App.test.js`

**Interfaces:**
- Consumes: `ThemeProvider`, `useTheme` from `src/ThemeContext.js`; `ThemeSwitcher` from `src/components/ThemeSwitcher.js`.

- [ ] **Step 1: Write the failing test**

Append to `src/App.test.js`:

```js
import userEvent from '@testing-library/user-event';

describe('theme switching', () => {
  beforeEach(() => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  test('starts on Paper', () => {
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'paper');
  });

  test('offers the switcher in the header', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /theme/i })).toBeInTheDocument();
  });

  test('Shift+T cycles to the next theme', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.keyboard('{Shift>}T{/Shift}');
    expect(document.documentElement).toHaveAttribute('data-theme', 'ink');

    await user.keyboard('{Shift>}T{/Shift}');
    expect(document.documentElement).toHaveAttribute('data-theme', 'midnight');
  });

  test('Shift+T does not fire while typing', async () => {
    const user = userEvent.setup();
    render(<App />);

    const search = screen.getByRole('button', { name: /search projects/i });
    await user.click(search);
    const input = await screen.findByRole('combobox');
    await user.type(input, 'T');

    expect(document.documentElement).toHaveAttribute('data-theme', 'paper');
  });
});
```

If the palette input is not exposed as `combobox`, use `screen.getByPlaceholderText(...)` with whatever placeholder `CommandPalette.js` sets — check the component and adjust this one query.

- [ ] **Step 2: Run the test to verify it fails**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern=App`

Expected: FAIL — no `data-theme` attribute, no theme button.

- [ ] **Step 3: Add the provider**

In `src/App.js`, add the imports:

```js
import ThemeSwitcher from './components/ThemeSwitcher';
import { ThemeProvider, useTheme } from './ThemeContext';
```

and wrap the tree — `ThemeProvider` outermost, since appearance is independent of filter state:

```js
function App() {
  return (
    <ThemeProvider>
      <SiteProvider>
        <SiteShell />
      </SiteProvider>
    </ThemeProvider>
  );
}
```

- [ ] **Step 4: Mount the switcher**

In `SiteShell`, inside `<div className="contact-info">`, immediately after the `header-search` button and before the CV link:

```jsx
              <ThemeSwitcher />
```

- [ ] **Step 5: Add the shortcut**

In `SiteShell`, call the hook near the other state:

```js
  const { cycleTheme } = useTheme();
```

Then extend the existing ⌘K effect. Replace it with:

```js
  // ⌘K / Ctrl+K opens the palette from anywhere; Shift+T cycles the theme.
  useEffect(() => {
    const isTyping = (target) =>
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable);

    const handleKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }

      // Plain Shift+T only: no modifier combinations, never while typing, and
      // not while the palette owns the keyboard.
      if (
        e.shiftKey &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey &&
        e.key.toLowerCase() === 't' &&
        !isTyping(e.target)
      ) {
        setPaletteOpen((open) => {
          if (!open) cycleTheme();
          return open;
        });
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [cycleTheme]);
```

Reading `paletteOpen` through the state setter avoids adding it to the dependency array and re-binding the listener on every open and close.

- [ ] **Step 6: Run the tests**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS — all suites.

- [ ] **Step 7: Commit**

```bash
git add src/App.js src/App.test.js
git commit -m "feat: mount the theme switcher and add Shift+T"
```

---

## Task 8: Palette commands and the pre-paint script

**Files:**
- Modify: `src/components/CommandPalette.js`, `public/index.html`
- Create: `src/prepaint.test.js`

**Interfaces:**
- Consumes: `useTheme()` from `src/ThemeContext.js`; `THEME_IDS`, `THEMES` from `src/data/themes.js`.

- [ ] **Step 1: Read the palette's command structure**

Open `src/components/CommandPalette.js` and find how commands are declared — the shape of each entry (label, hint, keywords, action) and where the list is assembled. The next step follows that existing shape rather than inventing one.

- [ ] **Step 2: Write the failing tests**

Add to `src/App.test.js`, inside the `theme switching` describe block:

```js
  test('the palette offers every theme', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /search projects/i }));
    const input = await screen.findByRole('combobox');
    await user.type(input, 'theme');

    // All six, by label.
    ['Paper', 'Ink', 'Midnight', 'Blueprint', 'Terminal', 'Solar'].forEach((label) => {
      expect(screen.getByText(new RegExp(`theme: ${label}`, 'i'))).toBeInTheDocument();
    });
  });

  test('a palette theme command applies the theme', async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole('button', { name: /search projects/i }));
    const input = await screen.findByRole('combobox');
    await user.type(input, 'terminal');
    await user.click(screen.getByText(/theme: terminal/i));

    expect(document.documentElement).toHaveAttribute('data-theme', 'terminal');
  });
```

Create `src/prepaint.test.js` — this one guards the duplication between the inline script and `resolveTheme`:

```js
const fs = require('fs');
const path = require('path');
const { THEME_IDS, DEFAULT_THEME } = require('./data/themes');

const html = fs.readFileSync(
  path.resolve(__dirname, '../public/index.html'),
  'utf8'
);

describe('pre-paint theme script', () => {
  test('exists, and runs before the bundle', () => {
    expect(html).toContain('data-theme');
    // It must be in <head>, otherwise the page has already painted.
    const head = html.slice(0, html.indexOf('</head>'));
    expect(head).toContain('data-theme');
  });

  test('knows every theme id', () => {
    // If a theme is added to themes.js and not here, a stored value for it
    // would be rejected on first paint and flash the default.
    THEME_IDS.forEach((id) => {
      expect(html).toContain(`'${id}'`);
    });
  });

  test('uses the same storage key and default as ThemeContext', () => {
    const { STORAGE_KEY } = require('./ThemeContext');
    expect(html).toContain(STORAGE_KEY);
    expect(html).toContain(`'${DEFAULT_THEME}'`);
  });
});
```

- [ ] **Step 3: Run the tests to verify they fail**

Run: `CI=true npx react-scripts test --watchAll=false --testPathPattern="App|prepaint"`

Expected: FAIL — no theme commands in the palette, no script in the HTML.

- [ ] **Step 4: Add the palette commands**

In `src/components/CommandPalette.js`, import:

```js
import { useTheme } from '../ThemeContext';
```

Take the hook alongside the existing `useSite()` call:

```js
  const { setTheme, themes } = useTheme();
```

Then build the six commands and append them to the existing command list, matching the shape you found in Step 1. Using the common shape of `{ id, label, hint, keywords, run }`:

```js
  // One command per theme. Grouped under "Appearance" so they do not crowd the
  // navigation commands at the top of an empty query.
  const themeCommands = themes.map((theme) => ({
    id: `theme-${theme.id}`,
    group: 'Appearance',
    label: `Theme: ${theme.label}`,
    hint: theme.hint,
    keywords: ['theme', 'appearance', 'colour', 'color', 'mode', theme.id],
    run: () => {
      setTheme(theme.id);
      onClose();
    },
  }));
```

Adjust property names to match the file. If commands are memoised with `useMemo`, add `themes` and `setTheme` to the dependency array.

- [ ] **Step 5: Add the pre-paint script**

In `public/index.html`, immediately before `</head>`:

```html
    <!--
      Applies the stored theme before the bundle loads. Without this, a visitor
      who chose Terminal sees a flash of Paper on every page load.

      KEEP IN SYNC with resolveTheme() in src/ThemeContext.js. src/prepaint.test.js
      fails if the theme list, storage key or default drift apart.
    -->
    <script>
      (function () {
        var ids = ['paper', 'ink', 'midnight', 'blueprint', 'terminal', 'solar'];
        var dark = { ink: 1, midnight: 1, blueprint: 1, terminal: 1 };
        var chosen = null;
        try {
          var fromUrl = new URLSearchParams(window.location.search).get('theme');
          if (ids.indexOf(fromUrl) > -1) chosen = fromUrl;
          if (!chosen) {
            var stored = localStorage.getItem('ht-theme');
            if (ids.indexOf(stored) > -1) chosen = stored;
          }
        } catch (e) {
          /* private mode; fall through to the default */
        }
        chosen = chosen || 'paper';
        document.documentElement.setAttribute('data-theme', chosen);
        document.documentElement.style.colorScheme = dark[chosen] ? 'dark' : 'light';
      })();
    </script>
```

- [ ] **Step 6: Run the full suite**

Run: `CI=true npx react-scripts test --watchAll=false`

Expected: PASS — every suite.

- [ ] **Step 7: Verify the build**

Run: `npm run build`

Expected: compiles with no errors and no new warnings. The `@import './theme.css'` must resolve.

- [ ] **Step 8: Manual pass**

Run `npm start`, then:

1. Click through all six in the switcher. Each should repaint the whole page, including the Automation band and footer.
2. Reload after choosing Terminal — no flash of Paper.
3. Copy the URL with `?theme=solar` into a fresh tab — it opens on Solar.
4. Press `Shift+T` six times — it cycles and wraps back to Paper.
5. Open ⌘K, type "theme", pick one.
6. Open ⌘K and type a query containing "t" — the theme must not change.
7. Narrow the window to phone width — the switcher collapses to swatches and the menu stays on screen.
8. Check the address bar: on Paper there is no `theme` param; on the others there is. Filters set earlier must survive a theme change.

- [ ] **Step 9: Commit**

```bash
git add src/components/CommandPalette.js public/index.html src/prepaint.test.js src/App.test.js
git commit -m "feat: add theme commands to the palette and a pre-paint script"
```

---

## Self-Review Notes

Checked against the spec:

- Six modes, Paper default, no `prefers-color-scheme` — Tasks 2, 5, 8
- Token-only theming, no layout change — Task 4 (the test forbids non-theme selectors in `theme.css`)
- `--rule-w`, shadows, radius per theme — Tasks 1, 4
- Colour-is-information across all six themes — Task 4 hue-separation test
- Inverted-band fix — Task 3
- No colour literals outside the token files — Tasks 1 and 3 hygiene test
- Switcher, ⌘K, `Shift+T` — Tasks 6, 7, 8
- localStorage + URL round-trip + pre-paint — Tasks 5, 8
- Contrast, completeness, distinctness, scheme sanity, distinct grounds — Task 4

Two things the plan adds beyond the spec, both to keep tasks independently verifiable:

- `src/prepaint.test.js`, guarding the deliberate duplication between the inline script and `resolveTheme()`.
- A `swatch` consistency test tying `themes.js` to `theme.css`, so the switcher chips cannot drift from the real palette.
