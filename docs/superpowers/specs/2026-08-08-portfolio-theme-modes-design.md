# Portfolio theme modes — design

**Date:** 2026-08-08
**Status:** Approved, ready for planning

## Goal

Add six switchable visual modes to the portfolio, with a discoverable switcher.
The purpose is showcase: a visitor should be able to see the same site rendered as
six distinct designs, and Herve should be able to jump between them quickly when
demoing.

## Scope

**In:** token-level theming (colour, radius, border weight, shadow), a header
switcher, ⌘K commands, a keyboard shortcut, persistence, and a shareable URL param.

**Out:** layout variants. All six modes share one DOM structure, one spacing
scale, and one type scale. No new content sections (see the standing content-scope
rule: presentation is open to change, content is not).

Per-theme `--font-body` / `--measure` overrides are deliberately *not* included.
If a mode ends up under-differentiated — Terminal reading as merely a green-tinted
dark, say — that is the cheap next lever, but it is a follow-up, not part of this
work.

## The six modes

Paper is the default and is exactly today's design. The other five are new.

| id | Ground | Ink | Accent | Radius | Rule | Shadow |
|----|--------|-----|--------|--------|------|--------|
| `paper` | `#fbfaf7` warm | `#12140f` | deep green | 4px | 1px | soft |
| `ink` | `#101210` warm dark | `#f2f1ea` | bright green | 4px | 1px | soft |
| `midnight` | `#0e0f11` neutral | `#e8eaed` | cool indigo | 8px | 1px | soft, deeper |
| `blueprint` | `#0b1a2e` navy | `#e2eefc` | cyan | 0 | 1px | soft |
| `terminal` | `#080a08` | `#c8f5d2` phosphor | phosphor green | 0 | 2px | none |
| `solar` | `#fff6e6` | `#1c1408` | burnt orange | 0 | 2px | hard offset |

Four of the six are dark, so they have to earn their separation rather than being
four tints of black:

- **Ink** is the paper design inverted — warm-toned greys, the same green accent,
  the same 4px document radius. It reads as "this page, at night".
- **Midnight** is the conventional app dark mode — genuinely neutral cool greys, a
  cool indigo accent, and the one place radius goes *up* (8px) with deeper, softer
  shadows. Rounder and more product-like than everything else on the list.
- **Blueprint** is saturated navy with a drafting grid and zero radius.
- **Terminal** is near-black with phosphor text, 2px rules and no shadow at all.

If Ink and Midnight end up hard to tell apart in review, Midnight's radius and
shadow depth are the levers to push further — not its hue.

Blueprint additionally paints a faint hairline grid on the page ground via a
`background-image` on `body`. That is the one texture that is not a token; it is
scoped to `[data-theme="blueprint"] body` and nothing else depends on it.

The colour values above are starting points. They are settled by the contrast test
described under Testing, not by eye — where a value fails, it is tuned until it
passes rather than the test being relaxed.

### Colour is still information

The standing rule is that hue encodes meaning: six `--c-*` hues map to project
categories and stack areas, and `toneStyle(category)` in `src/data/projects.js` is
the single source of that mapping.

Therefore **every one of the six themes defines all six `--c-*` hues and all six
`--c-*-tint` variants.** A theme may not collapse them toward its accent. Terminal
is the constraining case: a green-phosphor mode still needs six mutually
distinguishable hues, so it uses desaturated-but-separated hues rather than shades
of green. This is enforced by test, not by convention.

## Architecture

### Theme state

New `src/ThemeContext.js`, separate from `SiteContext`. `SiteContext` owns
filtering; theme is unrelated state and folding it in would blur a boundary that is
currently clean. Exposes:

```js
const { theme, setTheme, cycleTheme } = useTheme();
```

Resolution order on first render, highest priority first:

1. `?theme=` URL param, if it names a known theme
2. `localStorage` (`ht-theme`)
3. `paper`

The OS `prefers-color-scheme` is **not** consulted. Paper is the design the site was
built around and a first-time visitor always sees it.

The provider then:

- sets `data-theme="<id>"` on `<html>`
- sets `color-scheme: light | dark` on `<html>` so scrollbars, form controls and
  the browser's own overscroll ground follow the theme
- writes the choice to `localStorage`
- mirrors it into the URL with `history.replaceState` — never `pushState`, matching
  the existing filter convention, so `?theme=terminal` is a shareable link and the
  back button stays intact
- updates `<meta name="theme-color">` so mobile browser chrome matches

### Pre-paint application

A small inline script in `public/index.html`, before the app bundle, reads the URL
param and `localStorage` and stamps `data-theme` on `<html>`. Without it, every
visit with a stored non-Paper theme flashes Paper first. The script duplicates the
resolution order above; that duplication is deliberate and must stay in sync — both
sites carry a comment pointing at the other.

### Theme definitions

New `src/data/themes.js`, matching the existing `src/data/` convention. Exports an
ordered `THEMES` array; each entry:

```js
{
  id: 'blueprint',
  label: 'Blueprint',
  hint: 'Drafting cyan on navy',
  scheme: 'dark',            // drives color-scheme + meta theme-color
  swatch: ['#0b1a2e', '#57c8ff', '#e2eefc'],  // ground, accent, ink
}
```

`swatch` exists for the switcher UI only. The actual colours live in CSS.

### The token layer

New `src/theme.css`, imported by `App.css`. **Six** `[data-theme="…"]` blocks —
including `[data-theme="paper"]`, which restates Paper's values rather than relying
on `:root`. Two reasons: the test parses `theme.css` and needs all six themes
findable in one place, and it keeps every theme's full token set readable
side by side. `:root` in `App.css` stays as the fallback base, so a token a theme
forgets falls back to something legible rather than breaking. Nothing in
`theme.css` selects a component — tokens only.

Two new knobs are introduced:

- **`--rule-w`** — border weight. 46 declarations currently read
  `1px solid var(--rule…)`; they become `var(--rule-w) solid var(--rule…)`. This is
  a mechanical replacement across six CSS files.
- **`--shadow-card` / `--shadow-modal`** — only three `box-shadow` declarations
  exist site-wide, so this is a small change. Solar sets a hard offset shadow
  (`3px 3px 0 var(--ink)`), Terminal sets `none`, Midnight sets a deeper softer
  pair than Paper's.

`--radius` / `--radius-lg` already exist and simply take new values per theme. The
table's Radius column is `--radius`; `--radius-lg` tracks it (Paper 4/6,
Midnight 8/12, and 0/0 for the three square themes).

### The inverted-band problem

This is the substantive work, not the palettes.

`Workflows.css` and `Footer.css` currently express their inversion as **literal**
colours — `--ink: #fbfaf7`, `background: #12140f`, and thirteen
`rgba(251, 250, 247, …)` values in the footer. That encodes an assumption that the
page is light and the band is dark. On Ink, Blueprint or Terminal that assumption
is false: an ink-dark band on an already-dark page reads as nothing at all.

Fix: promote the inversion into its own per-theme token set.

```
--inv-ground   --inv-ink   --inv-ink-2/3/4   --inv-rule   --inv-rule-strong
--inv-card     --inv-c-green … --inv-c-rose  (+ tints)
```

- Light themes (Paper, Solar) resolve these dark — visually identical to today.
- Dark themes (Ink, Midnight, Blueprint, Terminal) resolve them to a *lighter*
  surface, so the band still reads as a distinct chapter. On Terminal this lands as
  a reverse-video band, which suits the mode.

Two traps carry over from the existing inverted-section work and still apply:

1. Write the overrides as **literal colours**. `--inv-ink: var(--paper)` resolves
   against the same block's redefined `--paper` and renders headings invisible.
2. The `--c-*` palette must be overridden inside the band too, because components
   set `--tone: var(--c-teal)` inline and would otherwise pick up the
   ground-tuned hue.

At the same time, the six remaining scrim and overlay literals in `Projects.css`
and `CommandPalette.css` become `--scrim` / `--scrim-strong` tokens. After this
work, no colour literal exists outside `App.css` `:root` and `theme.css`.

### The switcher

New `src/components/ThemeSwitcher.js` + `.css`, mounted in the header next to the
existing Search button.

The trigger shows the active theme's three swatches. It opens a popover listing all
six — swatches, name, hint, and a check on the active one. Behaviour:

- click-outside and `Escape` close it; focus returns to the trigger
- `aria-expanded` on the trigger, `role="menu"` / `role="menuitemradio"` with
  `aria-checked` on the list
- arrow keys move between items, `Enter` / `Space` selects
- on mobile the trigger collapses to swatches only and the popover anchors to the
  right edge so it cannot overflow the viewport

Two secondary entry points:

- Six `Theme: …` commands in the existing ⌘K palette (`CommandPalette.js`)
- `Shift+T` cycles forward through the six, guarded so it does not fire while
  focus is in an `input` / `textarea` / `contenteditable`, or while the palette is
  open

The popover does not need a scroll lock — it is a small transient menu, not an
overlay, so it stays out of `scrollLock.js`.

## Files

**New**
- `src/ThemeContext.js`
- `src/data/themes.js`
- `src/data/themes.test.js`
- `src/theme.css`
- `src/components/ThemeSwitcher.js`
- `src/components/ThemeSwitcher.css`

**Modified**
- `src/App.css` — `:root` gains `--rule-w`, shadow tokens, `--inv-*`, `--scrim*`; imports `theme.css`
- `src/App.js` — wrap in `ThemeProvider`, mount `ThemeSwitcher`, add `Shift+T`
- `src/components/Workflows.css` — literals → `--inv-*`
- `src/components/Footer.css` — literals → `--inv-*`
- `src/components/Projects.css` — scrim literals → tokens; `1px solid` → `var(--rule-w)`
- `src/components/CommandPalette.css` — same
- `src/components/CommandPalette.js` — six theme commands
- `src/components/Hero.css`, `src/components/Skills.css` — `1px solid` → `var(--rule-w)`
- `public/index.html` — pre-paint script

## Testing

`src/data/themes.test.js`, following the existing `projects.test.js` pattern of
testing rules rather than decoration. It parses `theme.css` and asserts, for each of
the six themes:

1. **Completeness** — every token in the contract is defined. A theme that silently
   inherits a Paper colour is the failure mode this catches.
2. **Category distinctness** — the six `--c-*` hues are mutually distinct by a
   minimum perceptual distance, on the page ground *and* on the inverted ground.
3. **Contrast**, computed rather than eyeballed:
   - `--ink`, `--ink-2`, `--ink-3` and all six `--c-*` clear **4.5:1** on `--paper`
     and on `--card`
   - `--ink-4` clears **3:1** (it is placeholder/disabled text by definition)
   - the same thresholds hold for every `--inv-*` counterpart on `--inv-ground`
4. **Scheme sanity** — each theme's declared `scheme` matches its actual ground
   luminance.
5. **Theme distinctness** — no two themes share a page ground. Cheap guard against
   the four dark modes drifting into each other.

Plus a `ThemeContext` test for resolution order (URL beats storage beats Paper), an
unknown `?theme=` value falling back rather than throwing, and `cycleTheme`
wrapping.

## Risks

- **The mechanical `1px solid` replacement touches 46 declarations across six
  files.** Low risk individually, but it is the change most likely to produce a
  silent visual regression. It should land as its own step, verified against Paper
  looking unchanged, before any new theme is added.
- **Blueprint's grid background** is the one non-token flourish. If it fights the
  content it gets dropped; it is not load-bearing.
- **Contrast tuning may push a theme off its intended character** — Terminal's six
  hues are the likeliest to need compromise. The rule stands: the test wins, the
  swatch gets adjusted.
