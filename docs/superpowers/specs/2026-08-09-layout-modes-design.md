# Layout modes — design

**Date:** 2026-08-09
**Status:** Approved, ready for planning
**Builds on:** `2026-08-08-portfolio-theme-modes-design.md`

## Goal

Add four more showcase modes that change **layout**, not only colour, bringing the
total to ten. The existing six deliberately shared one arrangement; these four
exist to show the same content structured four different ways.

## Scope

**In:** four new modes, each pairing a palette with a layout; five new layout
tokens; a bounded set of scoped layout rules in `theme.css`; a grouped switcher
menu.

**Out:** conditional rendering. Every mode still renders one DOM — layout varies
through CSS alone. No new content sections (the standing content-scope rule).

## The four modes

| id | Ground | Layout |
|----|--------|--------|
| `index` | `#ffffff` | dense single-column text list; no screenshots |
| `gallery` | `#efeeec` | two wide columns, oversized media, text as caption |
| `zine` | `#faf6f0` | one narrow centred column, oversized display type |
| `console` | `#12161a` | four columns, full-bleed, compressed, all mono |

- **Index** is the biggest departure: `--card-media: none` collapses the project
  grid to a hairline-separated directory. Reads as a table of contents.
- **Gallery** is its inverse — the page becomes a lookbook, screenshots carrying
  it, title and stack demoted to a caption beneath.
- **Zine** narrows to a single 60ch column with large type and wide section gaps;
  something you scroll rather than scan.
- **Console** goes full-bleed with four narrow columns and mono throughout.

Palettes were chosen to suit the layout: Index is achromatic with one red accent
(a printed directory), Gallery is a deliberately quiet grey so images dominate,
Zine is warm cream with a plum accent, Console is dark slate with amber.

The full token sets are settled in the implementation plan. All four have
already been checked against the thresholds in the previous spec and pass,
including the requirement that no two of the ten themes share a page ground.

### Colour is still information

Unchanged: all ten themes define six mutually distinguishable `--c-*` hues, and
the hue-separation test enforces it. One adjustment surfaced during
verification — Zine's `--c-plum` had to move from `#7a2f52` to a violet `#6e2f80`
because it sat 17° from `--c-rose`, under the 18° floor. Zine's *accent* stays
the rose-plum `#7a2f52`: the accent carries no categorical meaning, so it is not
subject to the separation rule.

## Architecture

### Layout as tokens

Most of the variation becomes tokens, so the existing discipline holds. Five new
ones, added to `:root` in `App.css` with today's values as the base:

| Token | Base | Purpose |
|-------|------|---------|
| `--container-w` | `1180px` | page width; Zine narrows, Console goes full-bleed |
| `--grid-min` | `300px` | the `minmax()` floor on `.projects-grid` |
| `--grid-gap` | `clamp(1.25rem, 2.5vw, 1.75rem)` | grid gutter |
| `--hero-cols` | `1.05fr 0.95fr` | hero columns; `1fr` stacks it |
| `--card-media` | `block` | `none` collapses cards to text rows |

`--grid-min` alone drives one-column, two-column and four-column: a large floor
forces fewer, wider tracks; a small one allows more. `--section-y`, `--measure`
and the whole `--t-*` type scale are already tokens, so density and type size
need no new machinery.

Three existing rules change to consume them: `.container` (`max-width`),
`.projects-grid` (`grid-template-columns`, `gap`) and `.hero-grid`
(`grid-template-columns`).

### Layout rules that cannot be tokens

Centring Zine's copy, moving Gallery's title below its image, forcing Console to
mono — these are structural and get a clearly-marked **layout section** at the
foot of `theme.css`:

```css
:root[data-theme="zine"] .hero-copy { text-align: center; margin-inline: auto; }
```

This changes an existing guarantee. `theme.test.js` currently asserts `theme.css`
contains nothing but token blocks. That assertion relaxes to: every selector is
either a `:root[data-theme=…]` token block, or a scoped layout rule whose
selector begins with `:root[data-theme=…]` **and** whose declarations are drawn
from a fixed allowlist of layout properties — `display`, `grid-template-columns`,
`grid-column`, `flex-direction`, `order`, `text-align`, `margin`, `margin-inline`,
`padding`, `max-width`, `width`, `gap`, `aspect-ratio`, `font-family`,
`font-size`, `letter-spacing`, `text-transform`, `background-image`,
`background-size`.

The allowlist is the point: it keeps `theme.css` from quietly becoming a second
component stylesheet. A mode that needs a colour changes a token, not a rule.

### The switcher at ten entries

Ten rows is roughly 620px, which overflows a short laptop viewport. The menu
gains two group headings — **Colour** (the original six) and **Layout** (these
four) — and `max-height: min(70vh, 40rem); overflow-y: auto`.

`THEMES` in `src/data/themes.js` gains a `group` field (`'colour' | 'layout'`).
Arrow-key navigation continues to move through the flat list of all ten; the
headings are presentational, marked `aria-hidden`, with the menu's radio group
semantics unchanged.

## Testing

The existing per-theme suite iterates `THEME_IDS`, so completeness, contrast on
all three surfaces, the inverted surface, hue separation, scheme sanity and
distinct grounds extend to all ten with no new code. Added:

1. **Layout-token completeness** — every theme declares all five.
2. **Allowlist enforcement** — every non-token selector in `theme.css` is scoped
   to a `:root[data-theme=…]` prefix and touches only allowlisted properties.
3. **Group integrity** — every theme declares a valid `group`; both groups are
   non-empty.
4. **Rendered column count** — in the browser pass, `.projects-grid`'s computed
   `grid-template-columns` resolves to the intended number of tracks per mode
   (1 for Index and Zine, 2 for Gallery, 4 for Console). This is the only check
   that proves the layouts actually differ; the unit tests cannot, because jsdom
   does no layout.

The browser pass extends from six modes to ten, screenshotting each.

## Risks

- **Four columns with the existing card markup will be cramped.** Console's cards
  carry a title, stack chips and a year in a ~260px track. If it reads as broken
  rather than dense, the fix is a larger `--grid-min` (three columns), not new
  markup.
- **Index hides `.card-media`.** That element carries `aspect-ratio` and flex
  rules tuned in earlier work; `display: none` should bypass them cleanly, but
  the rendered-column check will not catch a collapsed row height — the
  screenshots are the check there.
- **The allowlist will feel restrictive.** That is intended. If a mode genuinely
  needs a property outside it, the property gets added deliberately, with the
  test updated in the same commit.
