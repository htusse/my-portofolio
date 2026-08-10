# Multi-language content — design

**Date:** 2026-08-08
**Revised:** 2026-08-09 — rebased onto `main` after theme modes, layout modes
and architecture diagrams landed. See *Revision notes* at the end for what
changed and why.
**Status:** Approved, ready for planning

## Goal

A visitor can read the whole portfolio — not just its chrome — in their own
language, chosen from a switcher or detected from their browser, with the choice
surviving a reload and travelling in a shareable link.

Twelve languages ship alongside English. Arabic brings right-to-left layout.

## Constraints

- Create React App, no router, no backend, no build step beyond `react-scripts`.
- No API keys and no per-view cost: translations are static files in the repo.
- The existing interaction layer (`SiteContext`, the ⌘K palette, tech-chip
  filtering, URL round-tripping) keeps working unchanged in every language.
- No new runtime dependencies.

## Decisions taken

| Question | Decision |
|---|---|
| How translations are produced | Pre-generated JSON, committed to the repo |
| What gets translated | Everything: UI chrome, all project prose, all workflow prose |
| How many languages | 12 + English, including Arabic with RTL |
| How a language is chosen | `?lang=` → `localStorage` → `navigator.languages` → `en` |
| Where the switcher lives | Header, ⌘K palette, and footer |
| Data architecture | Overlay by ID over an English base, hand-rolled provider |

Rejected: runtime translation APIs (needs a backend and costs per view),
path-prefix routing (needs a router, a prerender step and hosting rewrites),
`react-i18next` (~40 KB for content that is object-shaped, not sentence-shaped;
the project/workflow overlay would still be hand-rolled).

## Language set

Thirteen locales. English is the base, held in the data files. Twelve overlays:

| Code | Native name | Dir |
|---|---|---|
| `fr` | Français | ltr |
| `es` | Español | ltr |
| `pt` | Português | ltr |
| `de` | Deutsch | ltr |
| `nl` | Nederlands | ltr |
| `it` | Italiano | ltr |
| `zh-Hans` | 中文（简体） | ltr |
| `ja` | 日本語 | ltr |
| `hi` | हिन्दी | ltr |
| `ar` | العربية | **rtl** |
| `af` | Afrikaans | ltr |
| `zu` | isiZulu | ltr |

## Architecture

### Module layout

```
src/i18n/
  index.js       — I18nProvider, useI18n, useT, useContent
  languages.js   — [{ code, nativeName, englishName, dir }]
  format.js      — formatPeriod, locale-aware helpers
  locales/
    en.json      — UI catalog only; statically imported, always the fallback
    fr.json      — ui + projects + workflows + skills
    …            — 11 more, one per language
```

`en.json` is imported statically because it is the fallback for every lookup and
is always needed. The twelve overlays are loaded with a dynamic import, so
webpack emits one chunk per locale and a visitor downloads exactly one
(~30 KB). English visitors download none.

### Locale file shape

```jsonc
{
  "ui":        { "nav.work": "Travaux", "hero.lede": "…" },
  "projects":  { "secret-sale": { "title": "…", "type": "…",
                                  "description": "…", "benefits": ["…"] } },
  "workflows": { "job-board-aggregator": { "name": "…", "type": "…",
                                           "cadence": "…", "problem": "…",
                                           "stages": [{ "label": "…", "detail": "…" }],
                                           "facts":  [{ "key": "…", "value": "…" }] } },
  "skills":    { "frontend": "Interface" },
  "themes":    { "paper": { "label": "Papier", "hint": "Encre sur papier chaud" } },
  "architectures": { "secret-sale": { "layers": ["Client", "Service", "Données"],
                                      "nodes":  { "store": "Boutique" },
                                      "edges":  { "api>meili": "indexer" } } }
}
```

`en.json` carries only `ui`. English content already lives in the data files and
is never duplicated.

`en.json` is the single canonical catalog of every UI string. Components call
`t('nav.work')` with no inline English default — keeping English in one place is
what makes adding a thirteenth language a copy-and-translate job rather than a
hunt through JSX.

The catalog covers accessibility text as well as visible text: `aria-label`s,
`alt` attributes, `title` attributes, and the button labels that swap on state
(`Copy` / `Copied` in `CopyEmail.js`, `Open menu` / `Close menu` in `App.js`).
A screen-reader user in French must not hit English labels.

### Stable IDs

Every content record already carries a stable `id`: the seventeen projects
(`secret-sale`, `jaride`, `jacasa`, …), the workflows, the skill groups, and the
themes. `src/data/architectures.js` is already keyed by project id.

Those ids are the join key between a record and its translations. They must not
change once a locale file references them — they are now load-bearing in three
places rather than one.

### I18nProvider

Mirrors `src/ThemeContext.js`, which is now the established pattern for a
persisted user preference and solves the same problems. Specifically:

- A **pure `resolveLanguage({ search, stored, languages })`** function, testable
  without a DOM, exactly as `resolveTheme` is.
- `STORAGE_KEY = 'ht-lang'`, alongside the existing `'ht-theme'`.
- The same guarded `localStorage` access. Private-mode Safari throws on read and
  write; losing the preference is acceptable, taking the page down is not.
  `ThemeContext` keeps private `readStored`/`writeStored` helpers — these move to
  a shared `src/storage.js` and both providers use it, rather than the second
  copy being written.
- The same `replaceState` URL round-trip, omitting the parameter at its default.

**Prepaint.** `public/index.html` runs an inline script before React loads that
resolves the theme and sets `data-theme`, because otherwise the first paint
flashes the wrong theme. Language has the same problem and it is worse: an
Arabic reader would see a left-to-right layout snap to right-to-left. The
inline script therefore also resolves the language and sets `lang` and `dir` on
the document element.

`src/prepaint.test.js` already fails when the inline script and `resolveTheme`
drift apart. It is extended to guard `resolveLanguage` the same way. The inline
script does *not* load a locale file — it only sets the direction and language
attributes, which is all that first paint needs.

Resolution order on first paint:

1. `?lang=` in the URL
2. `localStorage` key `lang`
3. Negotiation against `navigator.languages`, matching on the base subtag so
   `fr-CA` resolves to `fr` and `zh-CN` to `zh-Hans`
4. `en`

After the first visit an explicit choice always wins and is written to
`localStorage`.

On every language change the provider:

- sets `document.documentElement.lang` and `dir`
- updates `<title>` and `<meta name="description">` from the `ui` catalog
- mirrors `?lang=` into the address bar with `replaceState`, omitting the
  parameter when the language is `en`

`public/index.html` gains a static block of `<link rel="alternate" hreflang="…">`
tags — one per language plus `x-default` — pointing at the corresponding
`?lang=` URL. The SEO value of query-parameter alternates is modest, but the
tags are static, cost nothing, and are the only crawler-facing signal available
without path-prefix routing.

The URL write is a read-modify-write over `URLSearchParams`, matching the
existing filter effect in `SiteContext.js`, so the two effects do not clobber
each other's parameters when both run on mount.

While a locale chunk is in flight the previous dictionary stays on screen, so
switching never flashes back to English. A failed import falls back to English
and warns in the console.

### Translation lookup

`t(key, vars)` resolves `dict.ui[key]` → `en.ui[key]` → the key itself, warning
in development when a key is missing. Interpolation is a single `{name}`
substitution; there is no plural or gender machinery, because no string on the
site needs one.

### useContent()

Returns `{ projects, workflows, skillCategories }` already merged for the active
language, memoised on the loaded dictionary.

The merge is per-field: a missing or empty translated field falls through to the
English value from the data file. A partially translated locale therefore
degrades field by field instead of rendering blanks — which matters across
twelve files maintained by hand.

Arrays (`benefits`, `stages`, `facts`) are replaced wholesale rather than merged
element-wise. A parity test enforces that a translated array has the same length
as its English counterpart, so a dropped bullet fails CI rather than silently
shortening a project.

Fields that are never translated: `technologies`, `links`, `images`, `category`,
`tone`, `featured`, `id`, `start`, `end`.

## Architecture diagrams and the label cap

`src/data/architectures.test.js` enforces `GEOMETRY.MAX_LABEL` — no node label
longer than 22 characters — because the SVG box geometry is sized against it.
Translation breaks this immediately: *"Relational store"* fits at 16 characters,
*"Relationaler Datenspeicher"* does not at 26.

Three ways out, and the choice matters because it is the only place where
translation collides with a layout invariant:

1. Leave diagram labels in English. Cheapest, but *Client*, *Service*, *Data*,
   *Storefront* and *Cache* are ordinary words, and an otherwise-French page
   with an English diagram looks unfinished.
2. Translate and make the geometry elastic — shrink or wrap long labels.
   Removes the invariant that keeps the diagrams tidy, and the diagrams look
   the way they do because of it.
3. **Translate and enforce the cap per locale.** Chosen.

The existing cap test is extended to run across every locale, so an over-long
translation fails CI rather than silently overflowing a box. This pushes the
constraint onto the translation: labels are short role words, and a 22-character
equivalent exists in every target language if the phrasing is chosen for it —
German *"Datenspeicher"*, not *"Relationaler Datenspeicher"*.

Where no honest 22-character translation exists, that label stays English rather
than being mistranslated into fitting. The test allows this because English is
the per-field fallback everywhere else too.

Edge labels are keyed `"from>to"` to match the `["api", "meili", "index"]` tuple
shape without restructuring the data.

## Theme names

`src/data/themes.js` holds ten themes with a `label` and a `hint`
(*Paper* / "Ink on warm paper"). Both are translated.

Labels are common nouns rather than brand names, so they translate. Where the
natural term in a language *is* the English word — *Terminal*, *Console*, *Zine*
are widely used as loanwords — the locale repeats it. That is a normal
translation outcome, not a missing entry, and the parity test treats it as
present.

The theme `id` values are untouched, so `?theme=terminal` keeps working in every
language.

## Structured dates

`periodEnd()` currently parses English prose — `"January 2024 - March 2024"`,
`"Present"`, a bare `"2024"` — to sort the grid. Translating `period` would
break sorting silently, and would cost seventeen hand-translated date strings
per language.

Instead each project gains `start` and `end`, each `"YYYY-MM"`, `"YYYY"`, or the
literal `"present"`, and the hand-written `period` string is removed.

- `periodEnd(project)` derives its sort key from `end` alone. No string parsing,
  no language dependence. Ongoing work still sorts above everything finished; a
  bare year still counts as December of that year.
- `formatPeriod(project, locale, t)` renders the display string through
  `Intl.DateTimeFormat`, giving correct month names, ordering, and numerals in
  all thirteen languages. `"Present"` is the one piece that needs a `ui` key.
- A start and end that are the same bare year render as that year alone
  (`"2024"`), matching today's output.

This rewrites the four `periodEnd` tests in `src/data/projects.test.js`,
preserving their intent against the new signature.

## Search, sort and filtering

`selectProjects(options, list)` takes the project list as a second argument,
defaulting to the English array so existing call sites and tests keep working.
`Projects.js` and `CommandPalette.js` pass the translated list from
`useContent()`.

The search haystack is built from **both** the translated and the English text
for each project. Searching `medusa` therefore still finds the project while
reading in Japanese, and technology names always match regardless of language.

`az` sort uses `localeCompare` with the active locale, so accented and
non-Latin titles order correctly.

`techIndex`, `canonicalTech` and `normalizeTech` are untouched. Technology names
stay English proper nouns in every language by design, which also keeps the
`?tech=` URL parameter language-independent.

Category labels (`All Projects`, `Mobile Apps`, …) and sort labels (`Newest`,
`Oldest`, `A–Z`) move to `ui` keys; their `key` values stay English so existing
URLs keep resolving.

## Switcher

Three entry points, one shared `useI18n().setLanguage`.

**Header** — a globe button showing the current language code, opening a menu of
the twelve native names plus English.

`src/components/ThemeSwitcher.js` already solves this exact interaction —
trigger button, popover anchored to the viewport, arrow-key traversal, Escape to
close, current entry marked — and carries its own test file. `LanguageSwitcher`
follows its structure rather than reinventing it, and the shared menu behaviour
moves into one place rather than being copied a second time.

The header now carries a wordmark, nav, search, theme switcher, CV button and
four contact links. Another control does not fit at every width, so below the
narrow breakpoint the language trigger collapses to the globe icon alone, and
the footer and palette entries carry the load on small screens.

**⌘K palette** — a Language group in the existing `CommandPalette`. Each entry
matches on native name, English name, and code, so `fr`, `French` and
`Français` all find the same command.

**Footer** — a quiet inline row of native names, low visual weight.

Per the site's design system, the two-letter code in the header reads as data
and takes the mono face; native names in the menu take the body face.

## Right-to-left

Arabic sets `dir="rtl"` on the document element.

The stylesheets contain 67 physical-direction declarations against 8 logical
ones — the theme and layout work added 19 more. These convert to
logical properties — `margin-inline-start`, `padding-inline`,
`inset-inline-start`, `text-align: start` — rather than being overridden by a
parallel RTL stylesheet. The count is small enough that the honest conversion is
cheaper to maintain than a set of overrides.

Two things need explicit handling beyond that:

- Directional icons (the arrow on "See every project", chevrons) mirror via
  `[dir="rtl"] .icon-directional { transform: scaleX(-1); }`.
- The scroll-progress bar is driven by `transform: scaleX(progress)`, so its
  `transform-origin` flips to the right edge in RTL.

The four layout-changing themes (`index`, `gallery`, `zine`, `console`) each
rearrange the page, so RTL has to hold across all of them, not just the default.
`src/layout.test.js` and `src/testUtils/css.js` already assert layout
invariants; the RTL checks extend those rather than starting a new harness.

Verified with Playwright screenshots in Arabic at desktop and mobile widths,
across the default theme and the four layout themes.

## Fonts and numerals

The site loads Geist and Geist Mono from Google Fonts. Neither covers CJK,
Devanagari, or Arabic.

Rather than adding four more webfonts, the `--font-body` and `--font-display`
stacks gain **system** script fallbacks — PingFang SC, Hiragino Sans, Noto Sans
CJK, Noto Sans Devanagari, Geeza Pro. Every target platform ships these, so
there is no additional network cost.

Geist Mono has no Arabic glyphs, and the site's mono columns hold numeric data.
Arabic therefore formats numbers with `ar-u-nu-latn` — Latin digits, which is
standard on the web and keeps the data columns visually intact.

## Testing

`src/i18n/locales.test.js`:

- every locale file parses as JSON
- each file's `ui` key set matches `en.json` exactly — no missing keys, no
  orphans
- every `projects`, `workflows`, `skills`, `themes` and `architectures` key maps
  to a real id
- translated arrays match their English counterparts in length
- no translated string is empty or identical to its key
- every translated architecture node label is within `GEOMETRY.MAX_LABEL`, the
  existing cap test extended across all locales

`src/data/projects.test.js`, updated:

- the four `periodEnd` cases rewritten against structured `start`/`end`
- `formatPeriod` renders a French month name and Arabic-locale output correctly
- `selectProjects` finds a project by a French search term when passed the
  French list, and still finds it by an English technology name

`src/i18n/index.test.js`, modelled on the existing `ThemeContext.test.js`:

- `resolveLanguage` is tested as a pure function, no DOM required
- `?lang=` takes precedence over `localStorage`
- an unsupported code falls back to `en`
- `navigator.languages` negotiation matches on the base subtag
- `document.documentElement.dir` flips to `rtl` for `ar` and back
- a failed locale import leaves the site on English rather than blank
- `localStorage` throwing does not take the page down

`src/prepaint.test.js`, extended: the inline script in `public/index.html`
resolves language identically to `resolveLanguage`, so the two cannot drift.

Manual: Playwright screenshot pass in `ar` and `ja`.

## Translation rules

Applied consistently across all twelve files.

**Never translated:** technology and product names (MedusaJS, Next.js, n8n,
Strapi, Google Sheets, WordPress), the person's name, URLs, email addresses,
phone numbers.

**Project titles** keep the brand and translate the descriptive tail —
*"Secret Sale — Plateforme e-commerce"*, not *"Vente Secrète"*.

**Tone** matches the English: plain, concrete, first person where the original
is first person. No inflation, no marketing register the English does not have.

**Dates and numbers** always come from `Intl`, never from hand-written strings
in a locale file.

## Phasing

Roughly 66,000 words of translation — the architecture diagrams and theme
descriptions added about a thousand words per language on top of the original
estimate. The implementation plan sequences it so each stage is independently
verifiable:

1. **Infrastructure** — provider, prepaint, shared storage helper, `useContent`,
   structured dates, search/sort changes, switcher UI, `en.json` extraction.
   English-only, everything still works, tests green.
2. **French** — the proving locale. Exercises every code path end to end.
3. **Arabic** — brings the RTL pass and the font/numeral work.
4. **The remaining ten** — in reviewable batches, one language per commit, so
   any single file can later be revised or replaced by a native speaker without
   touching the others.

## Out of scope

- Path-prefix URLs and prerendered per-language pages.
- Translating the README or any repository documentation.
- Localising the résumé PDF.
- Native-speaker review of the generated translations. The files are structured
  so a single language can be corrected in isolation when that review happens.

## Revision notes — 2026-08-09

The spec was written against a tree that has since gained theme modes, layout
modes and architecture diagrams. What that changed:

**Already done.** All seventeen projects now carry an `id` matching the slugs
this spec proposed, and `src/data/architectures.js` is keyed by them. The "add
slugs" work is gone from stage 1.

**Better pattern available.** `src/ThemeContext.js` now solves persisted
preference, guarded storage, URL round-trip and first-paint flash — with a pure
resolver and a `prepaint.test.js` that stops the inline script drifting. The
provider mirrors it instead of `SiteContext`, and picks up prepaint, which the
original spec missed. Without it an Arabic reader sees the layout flip after
hydration.

**New translatable surface.** `src/data/themes.js` (ten labels and hints) and
`src/data/architectures.js` (layer, node and edge labels), plus the strings in
`ThemeSwitcher.js` and `Architecture.js`. Roughly +1,000 words per language.

**One new conflict.** The diagram label cap is the only place translation
collides with a layout invariant. Resolved above: translate, and extend the
existing cap test across every locale so an over-long translation fails CI.

**Bigger RTL job.** 48 physical-direction declarations became 67, and RTL now
has to hold across four layout-changing themes rather than one arrangement.

**Unchanged.** Everything else — the overlay-by-id architecture, the twelve
languages, `?lang=` plus `localStorage`, structured dates, the search and sort
changes, and the translation rules — survives the rebase intact.
