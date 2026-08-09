# Multi-language: Infrastructure + French Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make every word on the portfolio translatable, and ship French as the first working language.

**Architecture:** A hand-rolled `I18nProvider` modelled on the existing `ThemeContext` holds the active language. English content stays in the data files; each other language is one lazy-loaded JSON overlay merged over that English base field-by-field, keyed by the `id` every record already carries. UI strings move to a static `en.json` catalog resolved through a `t()` function.

**Tech Stack:** React 19, Create React App (react-scripts 5), Jest + React Testing Library. No new runtime dependencies.

**Spec:** `docs/superpowers/specs/2026-08-08-multi-language-content-design.md`

**Out of scope for this plan** — each gets its own plan against the same spec:
- Arabic, and the RTL/logical-property CSS pass
- The remaining ten languages (`es`, `pt`, `de`, `nl`, `it`, `zh-Hans`, `ja`, `hi`, `af`, `zu`)

## Global Constraints

- **No new runtime dependencies.** No `i18next`, no `react-intl`, no polyfills.
- **Never translated:** technology names, product names (MedusaJS, Next.js, n8n, Strapi, WordPress, Google Sheets), the person's name, URLs, email addresses, phone numbers.
- **Never translated data fields:** `technologies`, `links`, `images`, `category`, `tone`, `featured`, `id`, `start`, `end`, `scheme`, `group`, `swatch`.
- **English is always the fallback.** A missing or empty translated field falls through to English per-field, never to a blank.
- **IDs are load-bearing.** Project, workflow, skill-group and theme `id` values are referenced by `src/data/architectures.js` and by every locale file. Do not rename any.
- **`localStorage` is guarded.** Private-mode Safari throws on read and write. Losing a preference is acceptable; throwing is not.
- **URL writes use `replaceState`** and are read-modify-write over `URLSearchParams`, so `?theme=`, `?category=`, `?tech=`, `?q=`, `?sort=` and `?lang=` coexist. A value at its default is deleted from the URL, not written.
- **Diagram node labels** must stay within `GEOMETRY.MAX_LABEL` (22 characters) in every language.
- **Follow the house test style:** a pure resolver tested without a DOM, a `Probe` component for provider tests, and a `renderWith({ search, stored })` helper. See `src/ThemeContext.test.js`.
- Run the full suite with `CI=true npm test`. Run one file with `CI=true npm test -- src/path/file.test.js`.

---

### Task 1: Shared guarded storage helper

`ThemeContext` keeps private `readStored`/`writeStored` wrappers. The language provider needs the same thing, so it moves to one place rather than being copied.

**Files:**
- Create: `src/storage.js`
- Create: `src/storage.test.js`
- Modify: `src/ThemeContext.js:29-45` (delete the private helpers, import instead)

**Interfaces:**
- Consumes: nothing
- Produces: `readStored(key: string) => string | null`, `writeStored(key: string, value: string) => void`

- [ ] **Step 1: Write the failing test**

```js
// src/storage.test.js
import { readStored, writeStored } from './storage';

describe('guarded storage', () => {
  beforeEach(() => localStorage.clear());

  test('round-trips a value', () => {
    writeStored('k', 'v');
    expect(readStored('k')).toBe('v');
  });

  test('returns null for a key that was never set', () => {
    expect(readStored('missing')).toBeNull();
  });

  test('returns null instead of throwing when reading is denied', () => {
    const spy = jest.spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => { throw new Error('denied'); });
    expect(readStored('k')).toBeNull();
    spy.mockRestore();
  });

  test('swallows a denied write', () => {
    const spy = jest.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => { throw new Error('denied'); });
    expect(() => writeStored('k', 'v')).not.toThrow();
    spy.mockRestore();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/storage.test.js`
Expected: FAIL — `Cannot find module './storage'`

- [ ] **Step 3: Write the implementation**

```js
// src/storage.js

/**
 * localStorage that cannot take the page down.
 *
 * Private-mode Safari throws on both read and write. Losing a stored
 * preference is a fine outcome; an uncaught exception during first paint is
 * not. Shared by ThemeContext and I18nProvider so the guard exists once.
 */

export function readStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStored(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* not fatal */
  }
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `CI=true npm test -- src/storage.test.js`
Expected: PASS

- [ ] **Step 5: Point ThemeContext at the shared helper**

In `src/ThemeContext.js`, delete the `readStored` and `writeStored` function
definitions (and the comment above them at lines 29-30), and add to the imports:

```js
import { readStored, writeStored } from './storage';
```

Then change the two call sites to pass the key:

```js
// in ThemeProvider's useState initialiser
stored: readStored(STORAGE_KEY),

// in the effect
writeStored(STORAGE_KEY, theme);
```

- [ ] **Step 6: Run the theme tests to verify nothing regressed**

Run: `CI=true npm test -- src/ThemeContext.test.js`
Expected: PASS — including `survives localStorage being unavailable`

- [ ] **Step 7: Commit**

```bash
git add src/storage.js src/storage.test.js src/ThemeContext.js
git commit -m "refactor: share the guarded localStorage helper"
```

---

### Task 2: Language registry

**Files:**
- Create: `src/i18n/languages.js`
- Create: `src/i18n/languages.test.js`

**Interfaces:**
- Consumes: nothing
- Produces:
  - `LANGUAGES: Array<{ code, nativeName, englishName, dir }>`
  - `LANGUAGE_CODES: string[]`
  - `DEFAULT_LANGUAGE = 'en'`
  - `isLanguageCode(value) => boolean`
  - `languageByCode(code) => language | undefined`
  - `dirFor(code) => 'ltr' | 'rtl'`

- [ ] **Step 1: Write the failing test**

```js
// src/i18n/languages.test.js
import {
  LANGUAGES, LANGUAGE_CODES, DEFAULT_LANGUAGE,
  isLanguageCode, languageByCode, dirFor,
} from './languages';

describe('language registry', () => {
  test('ships English plus twelve translations', () => {
    expect(LANGUAGES).toHaveLength(13);
    expect(LANGUAGE_CODES).toContain(DEFAULT_LANGUAGE);
  });

  test('every entry is complete and codes are unique', () => {
    LANGUAGES.forEach((lang) => {
      expect(lang.code).toMatch(/^[a-z]{2}(-[A-Za-z]+)?$/);
      expect(lang.nativeName.length).toBeGreaterThan(0);
      expect(lang.englishName.length).toBeGreaterThan(0);
      expect(['ltr', 'rtl']).toContain(lang.dir);
    });
    expect(new Set(LANGUAGE_CODES).size).toBe(LANGUAGE_CODES.length);
  });

  test('Arabic is the only right-to-left language', () => {
    const rtl = LANGUAGES.filter((l) => l.dir === 'rtl').map((l) => l.code);
    expect(rtl).toEqual(['ar']);
  });

  test('recognises a known code and rejects anything else', () => {
    expect(isLanguageCode('fr')).toBe(true);
    expect(isLanguageCode('zh-Hans')).toBe(true);
    expect(isLanguageCode('klingon')).toBe(false);
    expect(isLanguageCode(null)).toBe(false);
    expect(isLanguageCode(undefined)).toBe(false);
  });

  test('looks up a language and its direction', () => {
    expect(languageByCode('ja').nativeName).toBe('日本語');
    expect(languageByCode('nope')).toBeUndefined();
    expect(dirFor('ar')).toBe('rtl');
    expect(dirFor('fr')).toBe('ltr');
    expect(dirFor('nope')).toBe('ltr');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/i18n/languages.test.js`
Expected: FAIL — `Cannot find module './languages'`

- [ ] **Step 3: Write the implementation**

```js
// src/i18n/languages.js

/**
 * Every language the site speaks.
 *
 * `code` is what appears in `?lang=` and in the locale filename, so it is
 * load-bearing and must not change once a locale file exists. Names are given
 * in the language itself — a reader looking for their own language scans for
 * "Français", not "French".
 */

export const LANGUAGES = [
  { code: 'en',      nativeName: 'English',     englishName: 'English',              dir: 'ltr' },
  { code: 'fr',      nativeName: 'Français',    englishName: 'French',               dir: 'ltr' },
  { code: 'es',      nativeName: 'Español',     englishName: 'Spanish',              dir: 'ltr' },
  { code: 'pt',      nativeName: 'Português',   englishName: 'Portuguese',           dir: 'ltr' },
  { code: 'de',      nativeName: 'Deutsch',     englishName: 'German',               dir: 'ltr' },
  { code: 'nl',      nativeName: 'Nederlands',  englishName: 'Dutch',                dir: 'ltr' },
  { code: 'it',      nativeName: 'Italiano',    englishName: 'Italian',              dir: 'ltr' },
  { code: 'zh-Hans', nativeName: '中文（简体）', englishName: 'Chinese (Simplified)', dir: 'ltr' },
  { code: 'ja',      nativeName: '日本語',       englishName: 'Japanese',             dir: 'ltr' },
  { code: 'hi',      nativeName: 'हिन्दी',         englishName: 'Hindi',                dir: 'ltr' },
  { code: 'ar',      nativeName: 'العربية',       englishName: 'Arabic',               dir: 'rtl' },
  { code: 'af',      nativeName: 'Afrikaans',   englishName: 'Afrikaans',            dir: 'ltr' },
  { code: 'zu',      nativeName: 'isiZulu',     englishName: 'Zulu',                 dir: 'ltr' },
];

export const LANGUAGE_CODES = LANGUAGES.map((language) => language.code);

export const DEFAULT_LANGUAGE = 'en';

export function isLanguageCode(value) {
  return typeof value === 'string' && LANGUAGE_CODES.includes(value);
}

export function languageByCode(code) {
  return LANGUAGES.find((language) => language.code === code);
}

export function dirFor(code) {
  return languageByCode(code)?.dir || 'ltr';
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `CI=true npm test -- src/i18n/languages.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/i18n/languages.js src/i18n/languages.test.js
git commit -m "feat: add the language registry"
```

---

### Task 3: `resolveLanguage` — the pure resolver

Mirrors `resolveTheme` in `src/ThemeContext.js:55-60`, with one extra source: the browser's own language preferences.

**Files:**
- Create: `src/i18n/resolve.js`
- Create: `src/i18n/resolve.test.js`

**Interfaces:**
- Consumes: `isLanguageCode`, `LANGUAGE_CODES`, `DEFAULT_LANGUAGE` from Task 2
- Produces: `resolveLanguage({ search?: string, stored?: string | null, languages?: string[] }) => string`

Resolution order: `?lang=` → stored → `navigator.languages` negotiation → `'en'`.

- [ ] **Step 1: Write the failing test**

```js
// src/i18n/resolve.test.js
import { resolveLanguage } from './resolve';

describe('resolveLanguage', () => {
  test('prefers the URL param', () => {
    expect(resolveLanguage({ search: '?lang=ja', stored: 'fr', languages: ['de'] })).toBe('ja');
  });

  test('falls back to storage before the browser', () => {
    expect(resolveLanguage({ search: '', stored: 'fr', languages: ['de'] })).toBe('fr');
  });

  test('falls back to the browser before English', () => {
    expect(resolveLanguage({ search: '', stored: null, languages: ['de'] })).toBe('de');
  });

  test('falls back to English when nothing matches', () => {
    expect(resolveLanguage({ search: '', stored: null, languages: ['kl'] })).toBe('en');
    expect(resolveLanguage()).toBe('en');
  });

  test('ignores an unknown value rather than throwing', () => {
    expect(resolveLanguage({ search: '?lang=klingon', stored: 'fr' })).toBe('fr');
    expect(resolveLanguage({ search: '', stored: 'nonsense' })).toBe('en');
  });

  test('matches a regional tag on its base subtag', () => {
    expect(resolveLanguage({ languages: ['fr-CA'] })).toBe('fr');
    expect(resolveLanguage({ languages: ['pt-BR'] })).toBe('pt');
    expect(resolveLanguage({ languages: ['en-ZA'] })).toBe('en');
  });

  test('maps the Chinese variants onto the one script we ship', () => {
    expect(resolveLanguage({ languages: ['zh-CN'] })).toBe('zh-Hans');
    expect(resolveLanguage({ languages: ['zh'] })).toBe('zh-Hans');
    // Traditional is not shipped; Simplified is the closest thing we have.
    expect(resolveLanguage({ languages: ['zh-TW'] })).toBe('zh-Hans');
  });

  test('takes the first browser language that is supported', () => {
    expect(resolveLanguage({ languages: ['kl', 'xx', 'it', 'fr'] })).toBe('it');
  });

  test('is case-insensitive about what the browser reports', () => {
    expect(resolveLanguage({ languages: ['FR-fr'] })).toBe('fr');
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/i18n/resolve.test.js`
Expected: FAIL — `Cannot find module './resolve'`

- [ ] **Step 3: Write the implementation**

```js
// src/i18n/resolve.js
import { DEFAULT_LANGUAGE, LANGUAGE_CODES, isLanguageCode } from './languages';

/**
 * Which language to show, from the three places a preference can come from.
 *
 * Pure so it can be tested without a DOM, and so the inline script in
 * public/index.html can mirror it exactly.
 *
 * KEEP IN SYNC with that script — it runs before this module loads, and a
 * disagreement shows up as a flash of the wrong direction on first paint.
 * src/prepaint.test.js fails if the two drift apart.
 */

// Codes the browser reports that are not codes we ship, but that have an
// obvious home. Chinese is the only real case: we ship one script.
const ALIASES = { zh: 'zh-Hans', 'zh-cn': 'zh-Hans', 'zh-sg': 'zh-Hans', 'zh-tw': 'zh-Hans', 'zh-hk': 'zh-Hans' };

const LOWER = new Map(LANGUAGE_CODES.map((code) => [code.toLowerCase(), code]));

/** One browser tag ("fr-CA") to a code we ship ("fr"), or null. */
function negotiateOne(tag) {
  if (typeof tag !== 'string' || tag === '') return null;
  const lower = tag.toLowerCase();

  if (ALIASES[lower]) return ALIASES[lower];
  if (LOWER.has(lower)) return LOWER.get(lower);

  const base = lower.split('-')[0];
  if (ALIASES[base]) return ALIASES[base];
  if (LOWER.has(base)) return LOWER.get(base);

  return null;
}

export function negotiate(languages = []) {
  for (const tag of languages) {
    const match = negotiateOne(tag);
    if (match) return match;
  }
  return null;
}

export function resolveLanguage({ search = '', stored = null, languages = [] } = {}) {
  const fromUrl = new URLSearchParams(search).get('lang');
  if (isLanguageCode(fromUrl)) return fromUrl;
  if (isLanguageCode(stored)) return stored;
  return negotiate(languages) || DEFAULT_LANGUAGE;
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `CI=true npm test -- src/i18n/resolve.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/i18n/resolve.js src/i18n/resolve.test.js
git commit -m "feat: resolve the active language from url, storage and browser"
```

---

### Task 4: The English UI catalog and `translate()`

Every UI string on the site, in one file. Components will be pointed at it in Tasks 10–12; this task builds the catalog and the lookup.

**Files:**
- Create: `src/i18n/locales/en.json`
- Create: `src/i18n/translate.js`
- Create: `src/i18n/translate.test.js`

**Interfaces:**
- Consumes: nothing
- Produces: `translate(dict, key, vars?) => string`, where `dict` is the active locale's `ui` object or `null`

Lookup order is `dict[key]` → `en.ui[key]` → the key itself. A missing key warns once in development and never throws.

- [ ] **Step 1: Write the failing test**

```js
// src/i18n/translate.test.js
import { translate } from './translate';
import en from './locales/en.json';

describe('translate', () => {
  test('prefers the active dictionary', () => {
    expect(translate({ 'nav.work': 'Travaux' }, 'nav.work')).toBe('Travaux');
  });

  test('falls back to English when the key is untranslated', () => {
    expect(translate({}, 'nav.work')).toBe(en.ui['nav.work']);
    expect(translate(null, 'nav.work')).toBe(en.ui['nav.work']);
  });

  test('treats an empty translation as missing', () => {
    expect(translate({ 'nav.work': '' }, 'nav.work')).toBe(en.ui['nav.work']);
    expect(translate({ 'nav.work': '   ' }, 'nav.work')).toBe(en.ui['nav.work']);
  });

  test('returns the key itself for something nobody has defined', () => {
    expect(translate({}, 'nothing.at.all')).toBe('nothing.at.all');
  });

  test('interpolates named variables', () => {
    expect(translate({ 'a11y.openProject': 'Ouvrir {title}' }, 'a11y.openProject', { title: 'Vaya X' }))
      .toBe('Ouvrir Vaya X');
  });

  test('leaves a placeholder alone when no value is supplied', () => {
    expect(translate({ 'x': 'Open {title}' }, 'x')).toBe('Open {title}');
  });

  test('substitutes every occurrence of a placeholder', () => {
    expect(translate({ 'x': '{n} of {n}' }, 'x', { n: 3 })).toBe('3 of 3');
  });
});

describe('the English catalog', () => {
  test('has a ui section and no empty strings', () => {
    expect(Object.keys(en.ui).length).toBeGreaterThan(0);
    Object.entries(en.ui).forEach(([key, value]) => {
      expect(`${key}: ${typeof value}`).toBe(`${key}: string`);
      expect(`${key}: ${value.trim().length > 0}`).toBe(`${key}: true`);
    });
  });

  test('carries only a ui section — English content lives in the data files', () => {
    expect(Object.keys(en)).toEqual(['ui']);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/i18n/translate.test.js`
Expected: FAIL — `Cannot find module './translate'`

- [ ] **Step 3: Write the English catalog**

Create `src/i18n/locales/en.json`. These are the strings currently hardcoded in
JSX; Tasks 10–12 replace those literals with `t()` calls against these keys.

```json
{
  "ui": {
    "nav.home": "Home",
    "nav.work": "Work",
    "nav.automation": "Automation",
    "nav.skills": "Skills",

    "header.search": "Search",
    "header.cv": "CV",
    "a11y.searchCommands": "Search projects and commands",
    "a11y.openMenu": "Open menu",
    "a11y.closeMenu": "Close menu",
    "a11y.email": "Send email",
    "a11y.phone": "Call phone",
    "a11y.linkedin": "Visit LinkedIn profile",
    "a11y.github": "Visit GitHub profile",

    "hero.role": "Full Stack Engineer",
    "hero.location": "Pretoria, South Africa",
    "hero.lede": "I build web and mobile applications end to end — React and React Native front ends, the Node.js services and APIs behind them, and the Linux deployments that keep them running.",
    "hero.viewWork": "View the work",
    "hero.downloadCv": "Download CV",
    "hero.recentWork": "Recent work",
    "hero.totalCount": "{count} total",
    "hero.seeEvery": "See every project",
    "a11y.localTime": "Local time {time}",
    "a11y.openProject": "Open {title}",

    "projects.label": "Selected work",
    "projects.title": "Things I have shipped",
    "projects.featured": "Featured",
    "projects.architecture": "Architecture",
    "projects.searchPlaceholder": "Search projects, clients, stack…",
    "projects.sort": "Sort",
    "projects.type": "Type",
    "projects.stack": "Stack",
    "projects.empty": "Nothing matches all of that.",
    "projects.highlights": "Highlights",
    "projects.builtWith": "Built with",
    "projects.present": "Present",
    "a11y.featuredCarousel": "Featured projects — use the left and right arrow keys",
    "a11y.prevFeatured": "Previous featured project",
    "a11y.nextFeatured": "Next featured project",
    "a11y.searchProjects": "Search projects",
    "a11y.clearSearch": "Clear search",
    "a11y.close": "Close",
    "a11y.projectMedia": "Project media",
    "a11y.prevImage": "Previous image",
    "a11y.nextImage": "Next image",

    "category.all": "All Projects",
    "category.mobile": "Mobile Apps",
    "category.web": "Web Applications",
    "category.wordpress": "WordPress Plugins",
    "category.strapi": "Strapi Plugins",

    "sort.recent": "Newest",
    "sort.oldest": "Oldest",
    "sort.az": "A–Z",

    "workflows.label": "Automation",
    "workflows.title": "Work that runs without me",
    "workflows.pipeline": "Pipeline",
    "workflows.notes": "Notes",
    "workflows.atAGlance": "At a glance",
    "workflows.builtWith": "Built with",

    "skills.label": "Skills",
    "skills.title": "What I work with",
    "skills.certified": "Certified",

    "footer.contactLabel": "Contact",
    "footer.contactTitle": "Let’s build something together",
    "footer.direct": "Direct",
    "footer.location": "Pretoria, South Africa",

    "copyEmail.copy": "Copy",
    "copyEmail.copied": "Copied",
    "a11y.copyEmail": "Copy email address",
    "a11y.emailCopied": "Email address copied",

    "palette.copied": "Email copied",
    "a11y.palette": "Search and commands",
    "palette.placeholder": "Search projects, workflows, technologies…",
    "a11y.paletteInput": "Search projects, workflows, technologies",

    "theme.appearance": "Appearance",
    "theme.colour": "Colour",
    "theme.layout": "Layout",
    "a11y.theme": "Theme: {label}",

    "language.label": "Language",
    "a11y.language": "Language: {label}",

    "meta.title": "Herve Tusse - Full Stack Software Engineer",
    "meta.description": "Full Stack Software Engineer building web and mobile applications end to end."
  }
}
```

- [ ] **Step 4: Write the implementation**

```js
// src/i18n/translate.js
import en from './locales/en.json';

/**
 * One UI string, in the active language.
 *
 * Resolution is dictionary → English → the key itself. Returning the key is
 * deliberate: a missing string shows up as `projects.title` on the page, which
 * is obvious in review, rather than as a blank space that looks like a design
 * choice.
 *
 * An empty translation counts as missing. Locale files are written by hand and
 * an empty string is always an oversight, never an intention.
 */

const warned = new Set();

function warnOnce(key) {
  if (process.env.NODE_ENV === 'production' || warned.has(key)) return;
  warned.add(key);
  // eslint-disable-next-line no-console
  console.warn(`[i18n] no string for "${key}"`);
}

const present = (value) => typeof value === 'string' && value.trim() !== '';

export function translate(dict, key, vars) {
  let value = dict && present(dict[key]) ? dict[key] : null;

  if (value === null) {
    const fallback = en.ui[key];
    if (present(fallback)) {
      value = fallback;
    } else {
      warnOnce(key);
      return key;
    }
  }

  if (!vars) return value;

  return Object.entries(vars).reduce(
    (text, [name, replacement]) => text.split(`{${name}}`).join(String(replacement)),
    value
  );
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `CI=true npm test -- src/i18n/translate.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/i18n/locales/en.json src/i18n/translate.js src/i18n/translate.test.js
git commit -m "feat: add the English UI catalog and string lookup"
```

---

### Task 5: `I18nProvider`

**Files:**
- Create: `src/i18n/index.js`
- Create: `src/i18n/index.test.js`

**Interfaces:**
- Consumes: `resolveLanguage` (Task 3), `translate` (Task 4), `dirFor`/`LANGUAGES`/`DEFAULT_LANGUAGE`/`isLanguageCode` (Task 2), `readStored`/`writeStored` (Task 1)
- Produces:
  - `I18nProvider` component
  - `useI18n() => { lang, setLanguage, languages, dict, t, dir }`
  - `useT() => t`
  - `STORAGE_KEY = 'ht-lang'`

`t(key, vars)` is `translate(dict?.ui, key, vars)`. Overlays load with a dynamic
import; the previous dictionary stays on screen while the next one is in flight.

- [ ] **Step 1: Write the failing test**

```js
// src/i18n/index.test.js
import { render, screen, act, waitFor } from '@testing-library/react';
import { I18nProvider, useI18n, STORAGE_KEY } from './index';

function Probe() {
  const { lang, setLanguage, t, dir } = useI18n();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="dir">{dir}</span>
      <span data-testid="work">{t('nav.work')}</span>
      <button onClick={() => setLanguage('fr')}>fr</button>
      <button onClick={() => setLanguage('en')}>en</button>
    </div>
  );
}

const renderWith = ({ search = '', stored = null, languages = [] } = {}) => {
  window.history.replaceState(null, '', `/${search}`);
  localStorage.clear();
  if (stored) localStorage.setItem(STORAGE_KEY, stored);
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
  jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);
  return render(<I18nProvider><Probe /></I18nProvider>);
};

afterEach(() => jest.restoreAllMocks());

describe('I18nProvider', () => {
  test('starts on the resolved language', () => {
    renderWith({ stored: 'fr' });
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
  });

  test('English needs no overlay and renders the catalog immediately', () => {
    renderWith();
    expect(screen.getByTestId('work')).toHaveTextContent('Work');
  });

  test('stamps lang and dir on <html>', async () => {
    renderWith({ stored: 'fr' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('lang', 'fr'));
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
  });

  test('flips dir to rtl for Arabic and back', async () => {
    const { unmount } = renderWith({ stored: 'ar' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('dir', 'rtl'));
    unmount();

    renderWith({ stored: 'fr' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('dir', 'ltr'));
  });

  test('loads the overlay and swaps the strings', async () => {
    renderWith();
    act(() => { screen.getByText('fr').click(); });
    await waitFor(() => expect(screen.getByTestId('work')).toHaveTextContent('Travaux'));
  });

  test('setLanguage persists and updates the URL without a history entry', async () => {
    renderWith();
    const before = window.history.length;

    act(() => { screen.getByText('fr').click(); });

    await waitFor(() => expect(window.location.search).toBe('?lang=fr'));
    expect(localStorage.getItem(STORAGE_KEY)).toBe('fr');
    expect(window.history.length).toBe(before);
  });

  test('English is not written to the URL', async () => {
    renderWith({ stored: 'fr' });
    act(() => { screen.getByText('en').click(); });
    await waitFor(() => expect(screen.getByTestId('lang')).toHaveTextContent('en'));
    expect(window.location.search).toBe('');
  });

  test('preserves other query params', async () => {
    renderWith({ search: '?theme=terminal&category=mobile' });
    act(() => { screen.getByText('fr').click(); });
    await waitFor(() => expect(window.location.search).toContain('lang=fr'));
    expect(window.location.search).toContain('theme=terminal');
    expect(window.location.search).toContain('category=mobile');
  });

  test('ignores an unknown code rather than switching to it', () => {
    // The Probe only offers fr and en, so reach setLanguage through a second
    // probe that tries something the registry has never heard of.
    function Rogue() {
      const { lang, setLanguage } = useI18n();
      return (
        <div>
          <span data-testid="rogue-lang">{lang}</span>
          <button onClick={() => setLanguage('klingon')}>rogue</button>
        </div>
      );
    }

    window.history.replaceState(null, '', '/');
    localStorage.clear();
    render(<I18nProvider><Rogue /></I18nProvider>);

    act(() => { screen.getByText('rogue').click(); });
    expect(screen.getByTestId('rogue-lang')).toHaveTextContent('en');
  });

  test('survives localStorage being unavailable', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    window.history.replaceState(null, '', '/');
    expect(() => render(<I18nProvider><Probe /></I18nProvider>)).not.toThrow();
  });

  test('useI18n outside the provider is a clear error', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/I18nProvider/);
    quiet.mockRestore();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/i18n/index.test.js`
Expected: FAIL — `Cannot find module './index'`

- [ ] **Step 3: Write the implementation**

```jsx
// src/i18n/index.js
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { readStored, writeStored } from '../storage';
import { translate } from './translate';
import { resolveLanguage } from './resolve';
import { DEFAULT_LANGUAGE, LANGUAGES, dirFor, isLanguageCode } from './languages';

/**
 * Which language the site is being read in.
 *
 * Kept apart from ThemeContext and SiteContext for the same reason those are
 * kept apart from each other: this one owns language, they own appearance and
 * filtering, and none of them needs to know about the others. The choice
 * round-trips through the URL the same way, so `?lang=fr` is a link you can
 * send.
 *
 * English is the base: its content lives in the data files and its UI strings
 * are compiled in, so an English reader downloads no locale chunk at all.
 */

const I18nContext = createContext(null);

export const STORAGE_KEY = 'ht-lang';

export const useI18n = () => {
  const value = useContext(I18nContext);
  if (!value) throw new Error('useI18n must be used inside <I18nProvider>');
  return value;
};

export const useT = () => useI18n().t;

/**
 * One locale file. The template literal is what lets webpack split these into
 * a chunk each, so a reader downloads only the language they asked for.
 */
const loadLocale = (code) =>
  import(/* webpackChunkName: "locale-[request]" */ `./locales/${code}.json`)
    .then((module) => module.default || module);

export function I18nProvider({ children }) {
  const [lang, setLangState] = useState(() =>
    resolveLanguage({
      search: typeof window === 'undefined' ? '' : window.location.search,
      stored: readStored(STORAGE_KEY),
      languages: typeof navigator === 'undefined' ? [] : navigator.languages || [],
    })
  );

  // null means "English", which needs no overlay. Kept through a language
  // change until the next file arrives, so switching never flashes English.
  const [dict, setDict] = useState(null);

  useEffect(() => {
    let cancelled = false;

    if (lang === DEFAULT_LANGUAGE) {
      setDict(null);
      return undefined;
    }

    loadLocale(lang)
      .then((loaded) => {
        if (!cancelled) setDict(loaded);
      })
      .catch(() => {
        // A locale that will not load is a deployment problem, not a reason to
        // show the reader a blank page. English is always available.
        if (!cancelled) setDict(null);
        // eslint-disable-next-line no-console
        console.warn(`[i18n] could not load "${lang}", staying on English`);
      });

    return () => { cancelled = true; };
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('lang', lang);
    root.setAttribute('dir', dirFor(lang));

    writeStored(STORAGE_KEY, lang);

    // replaceState, not pushState: choosing a language is not navigation, and
    // stacking history entries would make the back button feel broken.
    const params = new URLSearchParams(window.location.search);
    if (lang === DEFAULT_LANGUAGE) params.delete('lang');
    else params.set('lang', lang);

    const search = params.toString();
    window.history.replaceState(
      null,
      '',
      `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
    );
  }, [lang]);

  // Title and description follow the language too, so a shared link previews
  // in the language it opens in.
  useEffect(() => {
    document.title = translate(dict?.ui, 'meta.title');
    const meta = document.querySelector('meta[name="description"]');
    if (meta) meta.setAttribute('content', translate(dict?.ui, 'meta.description'));
  }, [dict]);

  const setLanguage = useCallback((code) => {
    if (isLanguageCode(code)) setLangState(code);
  }, []);

  const t = useCallback((key, vars) => translate(dict?.ui, key, vars), [dict]);

  const value = useMemo(
    () => ({ lang, setLanguage, languages: LANGUAGES, dict, t, dir: dirFor(lang) }),
    [lang, setLanguage, dict, t]
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}
```

- [ ] **Step 4: Add a minimal French overlay so the load path is exercised**

The full translation lands in Task 14. This stub proves the chunk loads.

```json
// src/i18n/locales/fr.json
{
  "ui": {
    "nav.work": "Travaux"
  }
}
```

- [ ] **Step 5: Run test to verify it passes**

Run: `CI=true npm test -- src/i18n/index.test.js`
Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add src/i18n/index.js src/i18n/index.test.js src/i18n/locales/fr.json
git commit -m "feat: add the language provider"
```

---

### Task 6: Mount the provider and extend the prepaint script

Without prepaint, an Arabic reader gets a left-to-right first paint that snaps
right-to-left on hydration. The inline script only sets `lang` and `dir` — it
loads no locale file.

**Files:**
- Modify: `src/App.js:262-269` (wrap in `I18nProvider`)
- Modify: `public/index.html:96-118` (extend the inline script)
- Modify: `src/prepaint.test.js` (guard the language half)

**Interfaces:**
- Consumes: `I18nProvider` (Task 5), `LANGUAGE_CODES`/`DEFAULT_LANGUAGE` (Task 2), `STORAGE_KEY` (Task 5)
- Produces: nothing new

- [ ] **Step 1: Write the failing test**

Append to `src/prepaint.test.js`, and extend its imports at the top:

```js
const { LANGUAGE_CODES, DEFAULT_LANGUAGE } = require('./i18n/languages');
const { STORAGE_KEY: LANG_KEY } = require('./i18n');
```

```js
describe('pre-paint language script', () => {
  test('sets dir in <head>, before the bundle', () => {
    // Anywhere later and an Arabic reader watches the layout flip.
    expect(head).toContain('dir');
  });

  test('knows every language code', () => {
    const missing = LANGUAGE_CODES
      .filter((code) => code !== DEFAULT_LANGUAGE)
      .filter((code) => !head.includes(`'${code}'`));
    expect(missing).toEqual([]);
  });

  test('uses the same storage key and default as the provider', () => {
    expect(head).toContain(LANG_KEY);
    expect(head).toContain(`'${DEFAULT_LANGUAGE}'`);
  });

  test('reads the URL param before storage', () => {
    const script = head.slice(head.indexOf('var langs'));
    expect(script.indexOf('lang')).toBeLessThan(script.indexOf(LANG_KEY));
  });

  test('its rtl list agrees with the language registry', () => {
    const match = /var rtl = \{([^}]*)\}/.exec(head);
    expect(match).not.toBeNull();
    const rtlCodes = new Set(
      match[1].split(',').map((entry) => entry.split(':')[0].trim().replace(/['"]/g, '')).filter(Boolean)
    );
    const { LANGUAGES } = require('./i18n/languages');
    const mismatched = LANGUAGES
      .filter((language) => rtlCodes.has(language.code) !== (language.dir === 'rtl'))
      .map((language) => `${language.code} (dir: ${language.dir}, in rtl map: ${rtlCodes.has(language.code)})`);
    expect(mismatched).toEqual([]);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/prepaint.test.js`
Expected: FAIL — the `rtl` map and the language codes are not in the head yet

- [ ] **Step 3: Extend the inline script**

In `public/index.html`, inside the existing IIFE, after the
`document.documentElement.style.colorScheme = ...` line and before the closing
`})();`, add:

```js
        // Language. Only lang and dir — the locale file itself is loaded by
        // the bundle. Without this an Arabic reader sees the layout flip.
        //
        // KEEP IN SYNC with resolveLanguage() in src/i18n/resolve.js.
        var langs = ['en', 'fr', 'es', 'pt', 'de', 'nl', 'it', 'zh-Hans', 'ja', 'hi', 'ar', 'af', 'zu'];
        var rtl = { ar: 1 };
        var lang = null;
        try {
          var langFromUrl = new URLSearchParams(window.location.search).get('lang');
          if (langs.indexOf(langFromUrl) > -1) lang = langFromUrl;
          if (!lang) {
            var storedLang = localStorage.getItem('ht-lang');
            if (langs.indexOf(storedLang) > -1) lang = storedLang;
          }
          if (!lang) {
            var preferred = navigator.languages || [navigator.language || ''];
            for (var i = 0; i < preferred.length && !lang; i++) {
              var tag = String(preferred[i]).toLowerCase();
              if (tag.indexOf('zh') === 0) { lang = 'zh-Hans'; break; }
              for (var j = 0; j < langs.length; j++) {
                if (langs[j].toLowerCase() === tag || langs[j].toLowerCase() === tag.split('-')[0]) {
                  lang = langs[j];
                  break;
                }
              }
            }
          }
        } catch (e) {
          /* private mode; fall through to the default */
        }
        lang = lang || 'en';
        document.documentElement.setAttribute('lang', lang);
        document.documentElement.setAttribute('dir', rtl[lang] ? 'rtl' : 'ltr');
```

Also update the comment above the script so it names both resolvers:

```html
    <!--
      Applies the stored theme and language before the bundle loads. Without
      this, a visitor who chose Terminal sees a flash of Paper on every page
      load, and an Arabic reader watches the layout flip after hydration.

      KEEP IN SYNC with resolveTheme() in src/ThemeContext.js and
      resolveLanguage() in src/i18n/resolve.js. src/prepaint.test.js fails if
      the lists, storage keys or defaults drift apart.
    -->
```

- [ ] **Step 4: Run test to verify it passes**

Run: `CI=true npm test -- src/prepaint.test.js`
Expected: PASS

- [ ] **Step 5: Mount the provider**

In `src/App.js`, add the import and wrap. `I18nProvider` goes outermost —
language is upstream of both appearance and filtering, and the other two never
read it.

```jsx
import { I18nProvider } from './i18n';

function App() {
  // I18nProvider outermost: language is upstream of appearance and filtering,
  // and neither of those reads it.
  return (
    <I18nProvider>
      <ThemeProvider>
        <SiteProvider>
          <SiteShell />
        </SiteProvider>
      </ThemeProvider>
    </I18nProvider>
  );
}
```

- [ ] **Step 6: Run the whole suite**

Run: `CI=true npm test`
Expected: PASS — everything still green with the provider mounted

- [ ] **Step 7: Commit**

```bash
git add src/App.js public/index.html src/prepaint.test.js
git commit -m "feat: mount the language provider and set lang/dir before paint"
```

---

### Task 7: Structured project dates

`periodEnd` parses English prose to sort the grid. Translate `period` and
sorting breaks silently. Replace the hand-written string with structured
`start`/`end`, and format for display through `Intl`.

**Files:**
- Modify: `src/data/projects.js` — all 17 records, and `periodEnd` at lines 645-657
- Create: `src/i18n/format.js`
- Create: `src/i18n/format.test.js`
- Modify: `src/data/projects.test.js:9-29` (rewrite the `periodEnd` block)
- Modify: `src/components/Hero.js:10-13` (`endYear` reads `end`)

**Interfaces:**
- Consumes: `translate` (Task 4)
- Produces:
  - `periodEnd(project) => number` — replaces `periodEnd(periodString)`
  - `formatPeriod(project, locale, t) => string`
  - `endYear(project) => string`

Each project gains `start` and `end`, each `"YYYY-MM"`, `"YYYY"`, or `"present"`.
The `period` string is deleted.

- [ ] **Step 1: Write the failing test for the sort key**

Replace the `describe('periodEnd', ...)` block in `src/data/projects.test.js`:

```js
describe('periodEnd', () => {
  test('orders by the end of the period, not the start', () => {
    expect(periodEnd({ start: '2021-01', end: '2022-01' })).toBeGreaterThan(
      periodEnd({ start: '2020-08', end: '2020-09' })
    );
  });

  test('treats a bare year as late in that year', () => {
    expect(periodEnd({ start: '2024', end: '2024' })).toBeGreaterThan(
      periodEnd({ start: '2024-01', end: '2024-03' })
    );
    expect(periodEnd({ start: '2024', end: '2024' })).toBeLessThan(
      periodEnd({ start: '2025', end: '2025' })
    );
  });

  test('sorts ongoing work above everything finished', () => {
    expect(periodEnd({ start: '2025-01', end: 'present' })).toBeGreaterThan(
      periodEnd({ start: '2025-12', end: '2025-12' })
    );
  });

  test('does not throw on a record with no dates', () => {
    expect(periodEnd({})).toBe(0);
    expect(periodEnd()).toBe(0);
    expect(periodEnd({ end: 'sometime' })).toBe(0);
  });

  test('every project carries dates it can be sorted by', () => {
    projects.forEach((project) => {
      expect(`${project.id}: ${periodEnd(project) > 0}`).toBe(`${project.id}: true`);
    });
  });
});
```

- [ ] **Step 2: Write the failing test for display formatting**

```js
// src/i18n/format.test.js
import { formatPeriod, endYear } from './format';
import { translate } from './translate';

const t = (key, vars) => translate(null, key, vars);

describe('formatPeriod', () => {
  test('renders a month range in English', () => {
    expect(formatPeriod({ start: '2025-08', end: '2025-09' }, 'en', t))
      .toBe('August 2025 – September 2025');
  });

  test('renders the same range in French', () => {
    const out = formatPeriod({ start: '2025-08', end: '2025-09' }, 'fr', t);
    expect(out).toContain('août');
    expect(out).toContain('septembre');
    expect(out).toContain('2025');
  });

  test('collapses a bare year to the year alone', () => {
    expect(formatPeriod({ start: '2024', end: '2024' }, 'en', t)).toBe('2024');
  });

  test('collapses a single month to that month', () => {
    expect(formatPeriod({ start: '2024-03', end: '2024-03' }, 'en', t)).toBe('March 2024');
  });

  test('uses the translated word for ongoing work', () => {
    expect(formatPeriod({ start: '2025-01', end: 'present' }, 'en', t))
      .toBe('January 2025 – Present');
    const fr = (key, vars) => translate({ 'projects.present': "Aujourd’hui" }, key, vars);
    expect(formatPeriod({ start: '2025-01', end: 'present' }, 'fr', fr))
      .toContain('Aujourd’hui');
  });

  test('returns an empty string rather than throwing on a dateless record', () => {
    expect(formatPeriod({}, 'en', t)).toBe('');
  });
});

describe('endYear', () => {
  test('is the year the work wrapped up', () => {
    expect(endYear({ end: '2024-03' })).toBe('2024');
    expect(endYear({ end: '2024' })).toBe('2024');
  });

  test('ongoing work reports the current year', () => {
    expect(endYear({ end: 'present' })).toBe(String(new Date().getFullYear()));
  });

  test('is empty when there is nothing to report', () => {
    expect(endYear({})).toBe('');
  });
});
```

- [ ] **Step 3: Run both to verify they fail**

Run: `CI=true npm test -- src/i18n/format.test.js src/data/projects.test.js`
Expected: FAIL — `Cannot find module './format'`, and `periodEnd` still expects a string

- [ ] **Step 4: Write the formatter**

```js
// src/i18n/format.js

/**
 * Project periods, rendered in the reader's language.
 *
 * Projects carry structured `start` and `end` — "YYYY-MM", "YYYY", or the
 * literal "present" — rather than a written-out string, so that the same
 * seventeen records read correctly in thirteen languages without anyone
 * hand-translating a date, and so sorting never depends on parsing prose.
 */

const parse = (value) => {
  if (typeof value !== 'string') return null;
  if (value === 'present') return { present: true };

  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = match[2] ? Number(match[2]) - 1 : null;
  return { year, month };
};

const monthName = (locale, year, month) =>
  new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' })
    .format(new Date(Date.UTC(year, month, 1)));

const one = (locale, part) =>
  part.month === null
    ? new Intl.NumberFormat(locale, { useGrouping: false }).format(part.year)
    : monthName(locale, part.year, part.month);

export function formatPeriod(project = {}, locale = 'en', t = (key) => key) {
  const start = parse(project.start);
  const end = parse(project.end);
  if (!start) return '';

  const from = one(locale, start);

  if (end?.present) return `${from} – ${t('projects.present')}`;
  if (!end) return from;

  const to = one(locale, end);
  return from === to ? from : `${from} – ${to}`;
}

/** Just the year the work wrapped up — the hero index shows nothing else. */
export function endYear(project = {}) {
  const end = parse(project.end);
  if (!end) return '';
  if (end.present) return String(new Date().getFullYear());
  return String(end.year);
}
```

- [ ] **Step 5: Rewrite `periodEnd`**

In `src/data/projects.js`, replace the `MONTHS` map and the `periodEnd` function
(lines 638-657, from the `// --- Sorting` banner through the closing brace) with:

```js
// --- Sorting -------------------------------------------------------------
// Projects carry structured dates — "YYYY-MM", "YYYY", or "present" — so that
// ordering never depends on parsing prose, and so the same records can be read
// in any language. Display formatting lives in src/i18n/format.js.

// Months since year 0, so periods compare as plain numbers. Ongoing work sorts
// above everything finished.
export const periodEnd = (project = {}) => {
  const value = project.end;
  if (value === "present") return Number.MAX_SAFE_INTEGER;
  if (typeof value !== "string") return 0;

  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!match) return 0;

  // A bare year means "some time that year" — treat it as December so it does
  // not sort below January of the same year.
  const month = match[2] ? Number(match[2]) - 1 : 11;
  return Number(match[1]) * 12 + month;
};
```

Then update the two call sites inside `selectProjects` (lines ~717-720):

```js
  } else if (sort === "oldest") {
    sorted.sort((a, b) => periodEnd(a) - periodEnd(b));
  } else {
    sorted.sort((a, b) => periodEnd(b) - periodEnd(a));
  }
```

- [ ] **Step 6: Convert all 17 project records**

For each record in `src/data/projects.js`, delete the `period` line and add
`start` and `end` in its place. The mapping, in file order:

| `id` | `start` | `end` |
|---|---|---|
| `secret-sale` | `"2025-08"` | `"2025-09"` |
| `jaride` | `"2024-01"` | `"2024-03"` |
| `jacasa` | `"2024-06"` | `"2024-11"` |
| `jaride-eat` | `"2024-04"` | `"2024-10"` |
| `esorpa` | `"2024-03"` | `"2024-04"` |
| `rectron-summit` | `"2024-08"` | `"2024-09"` |
| `comic-con-africa` | `"2023-04"` | `"2023-09"` |
| `equity-bank-portal` | `"2021-01"` | `"2022-01"` |
| `cricut-ambassador` | `"2024-10"` | `"2025-03"` |
| `cricut-wishlist` | `"2025-02"` | `"2025-03"` |
| `joj` | `"2022-10"` | `"2023-12"` |
| `vaya-x` | `"2025-01"` | `"present"` |
| `poster-builder` | `"2025-08"` | `"2025-12"` |
| `whatsapp-bot` | `"2025-12"` | `"2026-01"` |
| `strapi-excel-exporter` | `"2024"` | `"2024"` |
| `strapi-ambassador-dashboard` | `"2024"` | `"2024"` |
| `strapi-email-plugin` | `"2024"` | `"2024"` |

So the first record becomes:

```js
    {
      id: "secret-sale",
      title: "Secret Sale - E-commerce Platform",
      start: "2025-08",
      end: "2025-09",
      category: "web",
```

Before editing, confirm each row against the `period` string currently in the
file — the record order is the authority.

**Corrected 2026-08-09 during execution.** Three rows were originally wrong:
`whatsapp-bot`, `strapi-excel-exporter` and `strapi-ambassador-dashboard`. The
author's grep had picked up `period` lines from the two commented-out project
blocks, misaligning the tail of the table. The rows above are now the verified
values. The instruction to check the file rather than trust the table is what
caught it — keep it in any later plan that transcribes data this way.

- [ ] **Step 7: Point Hero at the shared helper**

In `src/components/Hero.js`, delete the local `endYear` function (lines 8-13)
and import the shared one:

```js
import { endYear } from '../i18n/format';
```

The two call sites already read `endYear(project)` — change them from
`endYear(project.period)` to `endYear(project)`, and the sort at line 16 from
`Number(endYear(b.period))` to `Number(endYear(b))`.

- [ ] **Step 8: Run the suite**

Run: `CI=true npm test`
Expected: PASS — `projects.test.js`, `format.test.js` and everything downstream

- [ ] **Step 9: Commit**

```bash
git add src/data/projects.js src/data/projects.test.js src/i18n/format.js src/i18n/format.test.js src/components/Hero.js
git commit -m "refactor: structured project dates, formatted per locale"
```

---

### Task 8: `selectProjects` takes the list it filters

The grid must search what the reader can see. Today `selectProjects` closes over
the English module-level array.

**Files:**
- Modify: `src/data/projects.js` — `searchCorpus` and `selectProjects` (lines ~693-725)
- Modify: `src/data/projects.test.js` (add cases)

**Interfaces:**
- Consumes: nothing new
- Produces: `selectProjects(options, list = projects, locale = 'en')` — the extra
  parameters are optional, so every existing call site keeps working

- [ ] **Step 1: Write the failing test**

Add to the `describe('selectProjects', ...)` block in `src/data/projects.test.js`:

```js
  test('searches the list it is given, not the English one', () => {
    const translated = projects.map((p) =>
      p.id === 'vaya-x' ? { ...p, description: 'Application de covoiturage' } : p
    );
    const hits = selectProjects({ query: 'covoiturage' }, translated);
    expect(hits.map((p) => p.id)).toEqual(['vaya-x']);
  });

  test('still finds a project by its English text when reading translated', () => {
    const translated = projects.map((p) =>
      p.id === 'secret-sale' ? { ...p, description: 'Plateforme e-commerce' } : p
    );
    // Someone searching "medusa" is searching for the technology, which is
    // never translated, so it has to keep working in every language.
    expect(selectProjects({ query: 'medusa' }, translated).length).toBeGreaterThan(0);
  });

  test('sorts alphabetically using the given locale', () => {
    const az = selectProjects({ sort: 'az' }, projects, 'fr').map((p) => p.title);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b, 'fr')));
  });

  test('defaults to the English list when none is given', () => {
    expect(selectProjects({ query: 'medusa' }).length).toBeGreaterThan(0);
  });
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/data/projects.test.js`
Expected: FAIL — `covoiturage` finds nothing, because the English array is searched

- [ ] **Step 3: Write the implementation**

Replace `searchCorpus` and the `selectProjects` signature and body in
`src/data/projects.js`:

```js
// The English original is searched alongside the translation. Someone typing
// "medusa" or "e-commerce" is reaching for a word that was never translated,
// and it would be a poor experience for that to stop working in French.
const ENGLISH_BY_ID = new Map(projects.map((project) => [project.id, project]));

const searchCorpus = (project) => {
  const english = ENGLISH_BY_ID.get(project.id);
  const parts = [project.title, project.type, project.description, ...project.technologies];

  if (english && english !== project) {
    parts.push(english.title, english.type, english.description);
  }

  return parts.join(" ").toLowerCase();
};

/**
 * The one place filtering happens. Category, stack and text narrow the list
 * together — each is an AND — and selecting several technologies requires all
 * of them, which is what "React *and* Firebase" is normally taken to mean.
 *
 * `list` is the projects as the reader sees them, which in a translated
 * language is not the English array this module exports. It defaults to that
 * array so English callers and tests need not pass anything.
 */
export const selectProjects = (
  { query = "", category = "all", techs = [], sort = "recent" } = {},
  list = projects,
  locale = "en"
) => {
  const hasFilters = query.trim() !== "" || category !== "all" || techs.length > 0;
  const needle = query.trim().toLowerCase();

  const result = list.filter((project) => {
    // With nothing selected the grid is the catalogue of everything that isn't
    // already on display in the featured spread above it.
    if (!hasFilters && project.featured) return false;
    if (category !== "all" && project.category !== category) return false;
    if (!techs.every((tech) => projectMatchesTech(project, tech))) return false;
    if (needle && !searchCorpus(project).includes(needle)) return false;
    return true;
  });

  const sorted = [...result];
  if (sort === "az") {
    sorted.sort((a, b) => a.title.localeCompare(b.title, locale));
  } else if (sort === "oldest") {
    sorted.sort((a, b) => periodEnd(a) - periodEnd(b));
  } else {
    sorted.sort((a, b) => periodEnd(b) - periodEnd(a));
  }

  return sorted;
};
```

- [ ] **Step 4: Run test to verify it passes**

Run: `CI=true npm test -- src/data/projects.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/data/projects.js src/data/projects.test.js
git commit -m "feat: filter and sort the list the reader is actually seeing"
```

---

### Task 9: `useContent()` — the overlay merge

**Files:**
- Create: `src/i18n/useContent.js`
- Create: `src/i18n/useContent.test.js`

**Interfaces:**
- Consumes: `useI18n` (Task 5); the English data from `src/data/projects.js`, `workflows.js`, `skills.js`, `themes.js`, `architectures.js`
- Produces: `useContent() => { projects, workflows, skillCategories, themes, architectures }`, and the pure `mergeContent(dict) => sameShape` that it wraps

- [ ] **Step 1: Write the failing test**

```js
// src/i18n/useContent.test.js
import { mergeContent } from './useContent';
import { projects as englishProjects } from '../data/projects';

const dict = {
  projects: {
    'vaya-x': {
      title: 'Vaya X — Covoiturage',
      description: 'Une application de covoiturage.',
      benefits: ['Un', 'Deux'],
    },
  },
  skills: { frontend: 'Interface' },
  themes: { paper: { label: 'Papier', hint: 'Encre sur papier chaud' } },
};

describe('mergeContent', () => {
  test('returns the English content untouched when there is no overlay', () => {
    const merged = mergeContent(null);
    expect(merged.projects).toEqual(englishProjects);
  });

  test('replaces a translated field', () => {
    const vaya = mergeContent(dict).projects.find((p) => p.id === 'vaya-x');
    expect(vaya.description).toBe('Une application de covoiturage.');
    expect(vaya.title).toBe('Vaya X — Covoiturage');
  });

  test('falls through to English field by field', () => {
    const vaya = mergeContent(dict).projects.find((p) => p.id === 'vaya-x');
    const english = englishProjects.find((p) => p.id === 'vaya-x');
    // `type` was not translated, so the English survives rather than blanking.
    expect(vaya.type).toBe(english.type);
  });

  test('leaves untranslated projects entirely alone', () => {
    const merged = mergeContent(dict).projects.find((p) => p.id === 'secret-sale');
    expect(merged).toEqual(englishProjects.find((p) => p.id === 'secret-sale'));
  });

  test('never touches structural fields', () => {
    const vaya = mergeContent(dict).projects.find((p) => p.id === 'vaya-x');
    const english = englishProjects.find((p) => p.id === 'vaya-x');
    expect(vaya.technologies).toEqual(english.technologies);
    expect(vaya.images).toEqual(english.images);
    expect(vaya.links).toEqual(english.links);
    expect(vaya.category).toBe(english.category);
    expect(vaya.end).toBe(english.end);
  });

  test('an empty translated string falls back rather than blanking', () => {
    const merged = mergeContent({ projects: { 'vaya-x': { description: '  ' } } });
    const vaya = merged.projects.find((p) => p.id === 'vaya-x');
    const english = englishProjects.find((p) => p.id === 'vaya-x');
    expect(vaya.description).toBe(english.description);
  });

  test('translates skill group names but not the skills themselves', () => {
    const merged = mergeContent(dict);
    const frontend = merged.skillCategories.find((c) => c.id === 'frontend');
    expect(frontend.name).toBe('Interface');
    expect(frontend.skills[0].name).toBe('React.js');
  });

  test('translates theme labels and hints, never ids or swatches', () => {
    const paper = mergeContent(dict).themes.find((t) => t.id === 'paper');
    expect(paper.label).toBe('Papier');
    expect(paper.hint).toBe('Encre sur papier chaud');
    expect(paper.id).toBe('paper');
    expect(paper.swatch).toEqual(['#fbfaf7', '#0e6e4e', '#12140f']);
  });

  test('ignores a key that matches no record', () => {
    expect(() => mergeContent({ projects: { 'no-such-project': { title: 'x' } } })).not.toThrow();
    expect(mergeContent({ projects: { 'no-such-project': { title: 'x' } } }).projects)
      .toHaveLength(englishProjects.length);
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/i18n/useContent.test.js`
Expected: FAIL — `Cannot find module './useContent'`

- [ ] **Step 3: Write the implementation**

```js
// src/i18n/useContent.js
import { useMemo } from 'react';
import { useI18n } from './index';
import { projects } from '../data/projects';
import { workflows } from '../data/workflows';
import { skillCategories } from '../data/skills';
import { THEMES } from '../data/themes';
import { architectures } from '../data/architectures';

/**
 * The site's content in the reader's language.
 *
 * English lives in the data files and is the base. A locale file carries only
 * the strings that differ, keyed by the `id` every record already has, and is
 * laid over the base one field at a time. A field the translator has not
 * reached falls through to English rather than blanking, which is what makes a
 * half-finished locale safe to ship.
 */

const present = (value) => typeof value === 'string' && value.trim() !== '';

/** Copy `keys` from `overlay` onto `base`, skipping anything not translated. */
function overlayFields(base, overlay, keys) {
  if (!overlay) return base;

  const changed = {};
  keys.forEach((key) => {
    const value = overlay[key];
    if (Array.isArray(value)) {
      if (value.length > 0) changed[key] = value;
    } else if (present(value)) {
      changed[key] = value;
    }
  });

  return Object.keys(changed).length === 0 ? base : { ...base, ...changed };
}

const PROJECT_FIELDS = ['title', 'type', 'description', 'benefits'];
const WORKFLOW_FIELDS = ['name', 'type', 'cadence', 'problem'];

function mergeWorkflow(base, overlay) {
  if (!overlay) return base;

  const merged = overlayFields(base, overlay, WORKFLOW_FIELDS);
  const next = merged === base ? { ...base } : merged;

  // Stages and facts are ordered lists of pairs. A locale is required to keep
  // them the same length — locales.test.js enforces it — so index alignment is
  // safe, and each half still falls back on its own.
  if (Array.isArray(overlay.stages)) {
    next.stages = base.stages.map((stage, i) => overlayFields(stage, overlay.stages[i], ['label', 'detail']));
  }
  if (Array.isArray(overlay.facts)) {
    next.facts = base.facts.map((fact, i) => overlayFields(fact, overlay.facts[i], ['key', 'value']));
  }

  return next;
}

function mergeArchitecture(base, overlay) {
  if (!overlay) return base;

  const layers = base.layers.map((layer, i) => {
    const label = overlay.layers?.[i];
    const nodes = layer.nodes.map((node) =>
      present(overlay.nodes?.[node.id]) ? { ...node, label: overlay.nodes[node.id] } : node
    );
    return { ...layer, label: present(label) ? label : layer.label, nodes };
  });

  const edges = base.edges.map((edge) => {
    const [from, to, label] = edge;
    if (label === undefined) return edge;
    const translated = overlay.edges?.[`${from}>${to}`];
    return present(translated) ? [from, to, translated] : edge;
  });

  return { ...base, layers, edges };
}

export function mergeContent(dict) {
  if (!dict) {
    return { projects, workflows, skillCategories, themes: THEMES, architectures };
  }

  return {
    projects: projects.map((project) =>
      overlayFields(project, dict.projects?.[project.id], PROJECT_FIELDS)
    ),

    workflows: workflows.map((workflow) => mergeWorkflow(workflow, dict.workflows?.[workflow.id])),

    skillCategories: skillCategories.map((group) =>
      present(dict.skills?.[group.id]) ? { ...group, name: dict.skills[group.id] } : group
    ),

    themes: THEMES.map((theme) => overlayFields(theme, dict.themes?.[theme.id], ['label', 'hint'])),

    architectures: Object.fromEntries(
      Object.entries(architectures).map(([id, architecture]) => [
        id,
        mergeArchitecture(architecture, dict.architectures?.[id]),
      ])
    ),
  };
}

export function useContent() {
  const { dict } = useI18n();
  return useMemo(() => mergeContent(dict), [dict]);
}
```

- [ ] **Step 4: Run test to verify it passes**

Run: `CI=true npm test -- src/i18n/useContent.test.js`
Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/i18n/useContent.js src/i18n/useContent.test.js
git commit -m "feat: merge locale overlays over the English content"
```

---

### Task 10: Wire the chrome — App, Hero, Footer, CopyEmail

Replace hardcoded JSX literals with `t()` calls. No behaviour changes; the
English page must look identical afterwards.

**Files:**
- Modify: `src/components/Hero.js`, `src/components/Footer.js`, `src/components/CopyEmail.js`
- Modify: `src/App.js` (`NAV_ITEMS` and the header)
- Modify: `src/App.test.js` if it asserts on any changed string

**Interfaces:**
- Consumes: `useT` (Task 5), `useContent` (Task 9), `formatPeriod`/`endYear` (Task 7)
- Produces: nothing new

- [ ] **Step 1: Make `NAV_ITEMS` translatable**

In `src/App.js`, the labels must be resolved during render, not at module load.
Change the constant to hold keys, and translate at the call site:

```js
const NAV_ITEMS = [
  { id: 'home', key: 'nav.home' },
  { id: 'projects', key: 'nav.work' },
  { id: 'workflows', key: 'nav.automation' },
  { id: 'skills', key: 'nav.skills' },
];
```

Inside `SiteShell`, add `const t = useT();` (importing `useT` from `./i18n`) and
render:

```jsx
{NAV_ITEMS.map(({ id, key }) => (
  <button
    key={id}
    className={`nav-btn ${activeSection === id ? 'active' : ''}`}
    onClick={() => goToSection(id)}
  >
    {t(key)}
  </button>
))}
```

The scroll spy at `src/App.js:51` iterates `NAV_ITEMS` for `id` only, so it is
unaffected.

- [ ] **Step 2: Replace the remaining header strings**

| Location | Was | Becomes |
|---|---|---|
| `aria-label` on the menu toggle | `mobileMenuOpen ? 'Close menu' : 'Open menu'` | `t(mobileMenuOpen ? 'a11y.closeMenu' : 'a11y.openMenu')` |
| `aria-label` on the search button | `"Search projects and commands"` | `t('a11y.searchCommands')` |
| search button text | `Search` | `{t('header.search')}` |
| CV link text | `CV` | `{t('header.cv')}` |
| contact `aria-label`s | `Send email`, `Call phone`, `Visit LinkedIn profile`, `Visit GitHub profile` | `t('a11y.email')`, `t('a11y.phone')`, `t('a11y.linkedin')`, `t('a11y.github')` |

Leave `title` attributes that duplicate an `aria-label` pointing at the same key.
Leave the wordmark (`HT`, `Herve Tusse`) alone — it is a name.

- [ ] **Step 3: Wire Hero**

In `src/components/Hero.js`, add `const t = useT();` and
`const { projects } = useContent();` inside the component. The module-level
`indexEntries` constant must move inside the component, because it now depends
on the translated list:

```jsx
const Hero = () => {
  const { openProject } = useSite();
  const { lang } = useI18n();
  const { projects } = useContent();
  const t = useT();
  const [activeIndex, setActiveIndex] = useState(0);
  const [failed, setFailed] = useState({});
  const time = useLocalTime(lang);

  // Five rows plus the preview: enough to show range without the panel
  // towering over the nameplate column beside it.
  const indexEntries = useMemo(
    () => [...projects].sort((a, b) => Number(endYear(b)) - Number(endYear(a))).slice(0, 5),
    [projects]
  );
  …
```

String replacements:

| Was | Becomes |
|---|---|
| `Full Stack Engineer` | `{t('hero.role')}` |
| `Pretoria, South Africa` | `{t('hero.location')}` |
| the lede paragraph | `{t('hero.lede')}` |
| `View the work` | `{t('hero.viewWork')}` |
| `Download CV` | `{t('hero.downloadCv')}` |
| `Recent work` (both the `aria-label` and `.index-head-label`) | `{t('hero.recentWork')}` |
| `{projects.length} total` | `{t('hero.totalCount', { count: projects.length })}` |
| `See every project` | `{t('hero.seeEvery')}` |
| `` aria-label={`Local time ${time}`} `` | `` aria-label={t('a11y.localTime', { time })} `` |
| `` aria-label={`Open ${active?.title}`} `` | `` aria-label={t('a11y.openProject', { title: active?.title || '' })} `` |
| `endYear(project.period)` | `endYear(project)` |

Also make the clock follow the language — change `useLocalTime` to take the
locale rather than hardcoding `'en-GB'`:

```js
/** Local time where I am — useful context for anyone hiring across timezones. */
const useLocalTime = (locale) => {
  const format = useCallback(
    () =>
      new Intl.DateTimeFormat(locale, {
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Africa/Johannesburg',
      }).format(new Date()),
    [locale]
  );

  const [time, setTime] = useState(format);

  useEffect(() => {
    setTime(format());
    const id = setInterval(() => setTime(format()), 30000);
    return () => clearInterval(id);
  }, [format]);

  return time;
};
```

Add `useCallback` and `useMemo` to the React import, and import
`useI18n`, `useT` from `../i18n`, `useContent` from `../i18n/useContent`, and
`endYear` from `../i18n/format`.

- [ ] **Step 4: Wire Footer and CopyEmail**

`src/components/Footer.js` — `Contact` → `t('footer.contactLabel')`,
`Let’s build something together` → `t('footer.contactTitle')`, `Direct` →
`t('footer.direct')`, `Pretoria, South Africa` → `t('footer.location')`, and the
three `aria-label`s to `a11y.linkedin` / `a11y.github` / `a11y.email`.

`src/components/CopyEmail.js` lines 39-42:

```jsx
      aria-label={copied ? t('a11y.emailCopied') : t('a11y.copyEmail')}
      …
      <span>{copied ? t('copyEmail.copied') : t('copyEmail.copy')}</span>
```

- [ ] **Step 5: Run the suite**

Run: `CI=true npm test`
Expected: PASS. If `src/App.test.js` asserts on a literal that moved, update the
assertion — it should still be asserting the same visible English text.

- [ ] **Step 6: Verify the English page is unchanged**

Run: `npm start`, open `http://localhost:3000`, and check the header, hero and
footer read exactly as before. Then open `http://localhost:3000/?lang=fr` and
confirm `Work` in the nav becomes `Travaux` — the only string in the stub
overlay — and that everything else stays English rather than blanking.

- [ ] **Step 7: Commit**

```bash
git add src/App.js src/components/Hero.js src/components/Footer.js src/components/CopyEmail.js src/App.test.js
git commit -m "feat: translate the header, hero and footer"
```

---

### Task 11: Wire Projects, Skills, Workflows, Architecture

**Files:**
- Modify: `src/components/Projects.js`, `src/components/Skills.js`, `src/components/Workflows.js`, `src/components/Architecture.js`
- Modify: `src/data/projects.js` — `categories` labels become keys
- Modify: `src/SiteContext.js:26-30` — `SORTS` labels become keys
- Modify: `src/components/Projects.test.js`, `src/components/Architecture.test.js` if they assert changed strings

**Interfaces:**
- Consumes: `useT`, `useContent`, `useI18n`, `formatPeriod`
- Produces: nothing new

- [ ] **Step 1: Turn the category and sort labels into keys**

In `src/data/projects.js`:

```js
export const categories = [
    { key: "all", labelKey: "category.all" },
    { key: "mobile", labelKey: "category.mobile" },
    { key: "web", labelKey: "category.web" },
    { key: "wordpress", labelKey: "category.wordpress" },
    { key: "strapi", labelKey: "category.strapi" }
];
```

In `src/SiteContext.js`:

```js
export const SORTS = [
  { key: 'recent', labelKey: 'sort.recent' },
  { key: 'oldest', labelKey: 'sort.oldest' },
  { key: 'az', labelKey: 'sort.az' },
];
```

The `key` values are unchanged, so `?category=mobile` and `?sort=az` keep
resolving. Every render site changes from `{label}` to `{t(labelKey)}`.

- [ ] **Step 2: Wire Projects**

In `src/components/Projects.js`, add inside the component:

```js
  const { lang } = useI18n();
  const { projects, architectures } = useContent();
  const t = useT();
```

and pass the translated list and locale through to filtering:

```js
  const visible = useMemo(
    () => selectProjects({ query, category: categoryFilter, techs: techFilters, sort }, projects, lang),
    [query, categoryFilter, techFilters, sort, projects, lang]
  );
```

Match the existing call's option names exactly — read the current
`selectProjects` call in the file and keep its arguments, adding only the second
and third parameters.

String replacements:

| Was | Becomes |
|---|---|
| `Selected work` | `{t('projects.label')}` |
| `Things I have shipped` | `{t('projects.title')}` |
| `Featured` | `{t('projects.featured')}` |
| `Architecture` (both `.card-arch-flag` sites) | `{t('projects.architecture')}` |
| `placeholder="Search projects, clients, stack…"` | `placeholder={t('projects.searchPlaceholder')}` |
| `Sort` | `{t('projects.sort')}` |
| `Type` | `{t('projects.type')}` |
| `Stack` | `{t('projects.stack')}` |
| `Nothing matches all of that.` | `{t('projects.empty')}` |
| `Highlights` | `{t('projects.highlights')}` |
| `Built with` | `{t('projects.builtWith')}` |
| the seven `aria-label`s at lines 349, 361, 372, 452, 459, 672, 680, 718, 725 | the matching `a11y.*` keys from `en.json` |

Wherever the file renders `project.period`, render
`formatPeriod(project, lang, t)` instead.

- [ ] **Step 3: Wire Skills and Workflows**

`src/components/Skills.js` — `const t = useT();` and
`const { skillCategories } = useContent();`, replacing the direct import.
`Skills` → `t('skills.label')`, `What I work with` → `t('skills.title')`,
`Certified` → `t('skills.certified')`. Skill `name` values are proper nouns and
stay as they are.

`src/components/Workflows.js` — `const t = useT();` and
`const { workflows } = useContent();`. `Automation` → `t('workflows.label')`,
`Work that runs without me` → `t('workflows.title')`, `Pipeline` →
`t('workflows.pipeline')`, `Notes` → `t('workflows.notes')`, `At a glance` →
`t('workflows.atAGlance')`, `Built with` → `t('workflows.builtWith')`.

- [ ] **Step 4: Wire Architecture**

`src/components/Architecture.js` reads from `architectures` directly. Change it
to take the merged map from `useContent()`, so diagram labels follow the
language. Node `id` values are unchanged, so the edge lookups still resolve.

- [ ] **Step 5: Run the suite**

Run: `CI=true npm test`
Expected: PASS. Update any assertion in `Projects.test.js` or
`Architecture.test.js` that referenced `project.period` or a moved literal.

- [ ] **Step 6: Verify in the browser**

Run `npm start` and confirm the projects grid, filters, modal, skills,
workflows and a project's architecture diagram all read exactly as before in
English, and that periods still show as e.g. `August 2025 – September 2025`.

- [ ] **Step 7: Commit**

```bash
git add src/components/Projects.js src/components/Skills.js src/components/Workflows.js src/components/Architecture.js src/data/projects.js src/SiteContext.js src/components/Projects.test.js src/components/Architecture.test.js
git commit -m "feat: translate the projects, skills, workflows and diagram sections"
```

---

### Task 12: `LanguageSwitcher` in the header

`src/components/ThemeSwitcher.js` already implements this interaction —
trigger, popover, arrow-key traversal, Escape, click-outside, focus return.
Read it first and follow it.

**Files:**
- Create: `src/components/LanguageSwitcher.js`
- Create: `src/components/LanguageSwitcher.css`
- Create: `src/components/LanguageSwitcher.test.js`
- Modify: `src/App.js` (render it beside `ThemeSwitcher`)

**Interfaces:**
- Consumes: `useI18n`, `useT`
- Produces: `<LanguageSwitcher />`

- [ ] **Step 1: Write the failing test**

```jsx
// src/components/LanguageSwitcher.test.js
import { render, screen, act, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider, STORAGE_KEY } from '../i18n';
import LanguageSwitcher from './LanguageSwitcher';

const setup = () => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  return render(<I18nProvider><LanguageSwitcher /></I18nProvider>);
};

describe('LanguageSwitcher', () => {
  test('shows the current language code and opens on click', async () => {
    const user = userEvent.setup();
    setup();

    const trigger = screen.getByRole('button', { name: /language/i });
    expect(trigger).toHaveTextContent('EN');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  test('lists every language by its native name', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: /language/i }));

    expect(screen.getByRole('menuitem', { name: /Français/ })).toBeInTheDocument();
    expect(screen.getByRole('menuitem', { name: /日本語/ })).toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(13);
  });

  test('marks the current language', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: /language/i }));
    expect(screen.getByRole('menuitem', { name: /English/ })).toHaveAttribute('aria-current', 'true');
  });

  test('choosing a language switches and closes the menu', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: /language/i }));
    await user.click(screen.getByRole('menuitem', { name: /Français/ }));

    await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).toBe('fr'));
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /language/i })).toHaveTextContent('FR');
  });

  test('Escape closes the menu and returns focus to the trigger', async () => {
    const user = userEvent.setup();
    setup();
    const trigger = screen.getByRole('button', { name: /language/i });
    await user.click(trigger);
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  test('arrow keys move between languages', async () => {
    const user = userEvent.setup();
    setup();
    await user.click(screen.getByRole('button', { name: /language/i }));
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: /Français/ })).toHaveFocus();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `CI=true npm test -- src/components/LanguageSwitcher.test.js`
Expected: FAIL — `Cannot find module './LanguageSwitcher'`

- [ ] **Step 3: Write the component**

Read `src/components/ThemeSwitcher.js` in full and mirror its structure — the
`wrapperRef` / `triggerRef` / `itemRefs` trio, the focus-on-open effect, the
`mousedown` outside handler, and `onMenuKeyDown`. The differences are: one flat
list rather than two groups, native names as the labels, and the two-letter code
on the trigger.

```jsx
// src/components/LanguageSwitcher.js
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaCheck, FaGlobe } from 'react-icons/fa';
import { useI18n, useT } from '../i18n';
import './LanguageSwitcher.css';

/**
 * The header control for choosing a language.
 *
 * Languages are listed in their own language: someone looking for Japanese
 * scans for 日本語, not for "Japanese". A menu rather than a dialog, for the
 * same reason as ThemeSwitcher — small and transient, so it deliberately does
 * not take a body scroll lock.
 */
function LanguageSwitcher() {
  const { lang, setLanguage, languages } = useI18n();
  const t = useT();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  const active = languages.find((l) => l.code === lang) || languages[0];
  const activeIndex = languages.findIndex((l) => l.code === lang);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus && triggerRef.current) triggerRef.current.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const target = itemRefs.current[activeIndex >= 0 ? activeIndex : 0];
    if (target) target.focus();
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return undefined;
    const onPointerDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) close(false);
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
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const from = itemRefs.current.indexOf(document.activeElement);
    const next = (from + step + languages.length) % languages.length;
    itemRefs.current[next]?.focus();
  };

  const choose = (code) => {
    setLanguage(code);
    close();
  };

  return (
    <div className="language-switcher" ref={wrapperRef}>
      <button
        type="button"
        ref={triggerRef}
        className="language-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={t('a11y.language', { label: active.nativeName })}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <FaGlobe aria-hidden="true" />
        <span className="language-code">{active.code.slice(0, 2).toUpperCase()}</span>
      </button>

      {open && (
        <div className="language-menu" role="menu" aria-label={t('language.label')} onKeyDown={onMenuKeyDown}>
          <p className="language-menu-title">{t('language.label')}</p>
          {languages.map((language, index) => (
            <button
              key={language.code}
              type="button"
              role="menuitem"
              aria-current={language.code === lang ? 'true' : undefined}
              ref={(node) => { itemRefs.current[index] = node; }}
              className={`language-item ${language.code === lang ? 'is-active' : ''}`}
              lang={language.code}
              onClick={() => choose(language.code)}
            >
              <span className="language-native">{language.nativeName}</span>
              <span className="language-english">{language.englishName}</span>
              {language.code === lang && <FaCheck className="language-check" aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default LanguageSwitcher;
```

- [ ] **Step 4: Write the stylesheet**

Create `src/components/LanguageSwitcher.css` by following
`src/components/ThemeSwitcher.css` — reuse its custom properties, spacing scale
and menu treatment so the two controls sit together as a pair rather than
looking like two different designers' work. Per the design system, `.language-code`
takes `var(--font-mono)` (it is data) and `.language-native` takes
`var(--font-body)`.

The menu is thirteen rows, so give it `max-height: min(60vh, 30rem)` and
`overflow-y: auto`.

Below the narrow breakpoint used elsewhere in `App.css`, hide `.language-code`
so the trigger is the globe alone.

- [ ] **Step 5: Run test to verify it passes**

Run: `CI=true npm test -- src/components/LanguageSwitcher.test.js`
Expected: PASS

- [ ] **Step 6: Render it in the header**

In `src/App.js`, import it and place it immediately before `ThemeSwitcher` in
the `.contact-info` block.

- [ ] **Step 7: Verify in the browser**

Run `npm start`. Open the menu, choose Français, confirm the nav item becomes
`Travaux`, the URL becomes `?lang=fr`, and a reload keeps it. Narrow the window
and confirm the trigger collapses to the globe.

- [ ] **Step 8: Commit**

```bash
git add src/components/LanguageSwitcher.js src/components/LanguageSwitcher.css src/components/LanguageSwitcher.test.js src/App.js
git commit -m "feat: add the header language switcher"
```

---

### Task 13: Palette commands, footer list, hreflang and font fallbacks

**Files:**
- Modify: `src/components/CommandPalette.js`
- Modify: `src/components/Footer.js`, `src/components/Footer.css`
- Modify: `public/index.html` (hreflang tags)
- Modify: `src/index.css:3` and the `--font-body` / `--font-display` definitions in `src/theme.css`

**Interfaces:**
- Consumes: `useI18n`, `useT`, `useContent`
- Produces: nothing new

- [ ] **Step 1: Write the failing test for the palette**

Add to the existing palette test file if there is one, or create
`src/components/CommandPalette.test.js`:

```jsx
test('a language can be found by code, English name or native name', async () => {
  const user = userEvent.setup();
  renderPalette();   // follow the existing helper in this file

  for (const term of ['fr', 'French', 'Français']) {
    await user.clear(screen.getByRole('textbox'));
    await user.type(screen.getByRole('textbox'), term);
    expect(screen.getByText('Français')).toBeInTheDocument();
  }
});
```

- [ ] **Step 2: Add the Language group to the palette**

In `src/components/CommandPalette.js`, read how the existing command groups are
built and add one more in the same shape. Each entry's searchable text is
`` `${nativeName} ${englishName} ${code}` ``, and selecting it calls
`setLanguage(code)` then closes the palette.

Also switch the palette's project and workflow sources from the direct data
imports to `useContent()`, and replace its literals: the `aria-label`s with
`a11y.palette` / `a11y.paletteInput`, the placeholder with
`palette.placeholder`, and `Email copied` with `palette.copied`.

- [ ] **Step 3: Add the footer language row**

In `src/components/Footer.js`, render a row of native-name buttons:

```jsx
<nav className="footer-languages" aria-label={t('language.label')}>
  {languages.map((language) => (
    <button
      key={language.code}
      type="button"
      lang={language.code}
      className={`footer-language ${language.code === lang ? 'is-active' : ''}`}
      aria-current={language.code === lang ? 'true' : undefined}
      onClick={() => setLanguage(language.code)}
    >
      {language.nativeName}
    </button>
  ))}
</nav>
```

Style `.footer-languages` in `src/components/Footer.css` as a wrapping flex row
at the footer's quietest text treatment, matching the existing muted link style.

- [ ] **Step 4: Add hreflang tags**

In `public/index.html`, in `<head>`, add one tag per language plus a default.
The site is served from the root, so the alternates are query-parameter URLs:

```html
    <link rel="alternate" hreflang="x-default" href="https://my-portofolio-5u1j.onrender.com/">
    <link rel="alternate" hreflang="en" href="https://my-portofolio-5u1j.onrender.com/">
    <link rel="alternate" hreflang="fr" href="https://my-portofolio-5u1j.onrender.com/?lang=fr">
    <link rel="alternate" hreflang="es" href="https://my-portofolio-5u1j.onrender.com/?lang=es">
    <link rel="alternate" hreflang="pt" href="https://my-portofolio-5u1j.onrender.com/?lang=pt">
    <link rel="alternate" hreflang="de" href="https://my-portofolio-5u1j.onrender.com/?lang=de">
    <link rel="alternate" hreflang="nl" href="https://my-portofolio-5u1j.onrender.com/?lang=nl">
    <link rel="alternate" hreflang="it" href="https://my-portofolio-5u1j.onrender.com/?lang=it">
    <link rel="alternate" hreflang="zh-Hans" href="https://my-portofolio-5u1j.onrender.com/?lang=zh-Hans">
    <link rel="alternate" hreflang="ja" href="https://my-portofolio-5u1j.onrender.com/?lang=ja">
    <link rel="alternate" hreflang="hi" href="https://my-portofolio-5u1j.onrender.com/?lang=hi">
    <link rel="alternate" hreflang="ar" href="https://my-portofolio-5u1j.onrender.com/?lang=ar">
    <link rel="alternate" hreflang="af" href="https://my-portofolio-5u1j.onrender.com/?lang=af">
    <link rel="alternate" hreflang="zu" href="https://my-portofolio-5u1j.onrender.com/?lang=zu">
```

This origin is taken from the `<link rel="canonical">` and `og:url` tags
already in `public/index.html`. If those are stale, fix all of them together —
a wrong `href` here is worse than no tag.

- [ ] **Step 5: Extend the font stacks**

Geist covers Latin only. Add system fallbacks so CJK, Devanagari and Arabic
render in a real face rather than tofu, at no network cost. Find where
`--font-body` and `--font-display` are defined (`src/theme.css`) and append:

```css
  'PingFang SC', 'Hiragino Sans', 'Noto Sans CJK SC', 'Noto Sans JP',
  'Noto Sans Devanagari', 'Geeza Pro', 'Noto Sans Arabic',
```

before the final `sans-serif`. Apply the same to the fallback stack in
`src/index.css:3`.

- [ ] **Step 6: Run the suite**

Run: `CI=true npm test`
Expected: PASS

- [ ] **Step 7: Verify in the browser**

Run `npm start`. Press `⌘K`, type `fr`, and confirm Français appears and
selecting it switches the language. Check the footer row switches too, and that
`?lang=ja` renders Japanese glyphs rather than boxes.

- [ ] **Step 8: Commit**

```bash
git add src/components/CommandPalette.js src/components/CommandPalette.test.js src/components/Footer.js src/components/Footer.css public/index.html src/theme.css src/index.css
git commit -m "feat: language entries in the palette and footer, hreflang, script fallbacks"
```

---

### Task 14: The locale validation harness and the French translation

The harness must exist before the first real locale file, so that file is
checked the moment it lands.

**Files:**
- Create: `src/i18n/locales.test.js`
- Modify: `src/i18n/locales/fr.json` (replace the stub with the full translation)

**Interfaces:**
- Consumes: everything above
- Produces: a validated `fr.json`

- [ ] **Step 1: Write the validation harness**

```js
// src/i18n/locales.test.js
import fs from 'fs';
import path from 'path';
import en from './locales/en.json';
import { LANGUAGES, DEFAULT_LANGUAGE } from './languages';
import { projects } from '../data/projects';
import { workflows } from '../data/workflows';
import { skillCategories } from '../data/skills';
import { THEMES } from '../data/themes';
import { architectures, GEOMETRY } from '../data/architectures';

const dir = path.resolve(__dirname, 'locales');

// Only locales that have actually been written are checked. Languages are
// translated in batches, and a file that does not exist yet is not a failure.
const written = LANGUAGES
  .map((language) => language.code)
  .filter((code) => code !== DEFAULT_LANGUAGE)
  .filter((code) => fs.existsSync(path.join(dir, `${code}.json`)))
  .map((code) => [code, JSON.parse(fs.readFileSync(path.join(dir, `${code}.json`), 'utf8'))]);

const ids = {
  projects: new Set(projects.map((p) => p.id)),
  workflows: new Set(workflows.map((w) => w.id)),
  skills: new Set(skillCategories.map((s) => s.id)),
  themes: new Set(THEMES.map((t) => t.id)),
  architectures: new Set(Object.keys(architectures)),
};

test('at least one locale has been written', () => {
  expect(written.length).toBeGreaterThan(0);
});

describe.each(written)('%s.json', (code, locale) => {
  test('translates every UI key, and invents none', () => {
    const expected = Object.keys(en.ui).sort();
    expect(Object.keys(locale.ui || {}).sort()).toEqual(expected);
  });

  test('has no empty strings anywhere', () => {
    const walk = (value, trail) => {
      if (typeof value === 'string') {
        expect(`${trail}: ${value.trim().length > 0}`).toBe(`${trail}: true`);
      } else if (value && typeof value === 'object') {
        Object.entries(value).forEach(([key, child]) => walk(child, `${trail}.${key}`));
      }
    };
    walk(locale, code);
  });

  test('every content key names a real record', () => {
    Object.entries(ids).forEach(([section, known]) => {
      const unknown = Object.keys(locale[section] || {}).filter((id) => !known.has(id));
      expect(`${section}: ${unknown.join(', ')}`).toBe(`${section}: `);
    });
  });

  test('translated benefit lists match English in length', () => {
    projects.forEach((project) => {
      const benefits = locale.projects?.[project.id]?.benefits;
      if (!benefits) return;
      expect(`${project.id}: ${benefits.length}`).toBe(`${project.id}: ${project.benefits.length}`);
    });
  });

  test('translated stages and facts match English in length', () => {
    workflows.forEach((workflow) => {
      const entry = locale.workflows?.[workflow.id];
      if (!entry) return;
      if (entry.stages) {
        expect(`${workflow.id} stages: ${entry.stages.length}`)
          .toBe(`${workflow.id} stages: ${workflow.stages.length}`);
      }
      if (entry.facts) {
        expect(`${workflow.id} facts: ${entry.facts.length}`)
          .toBe(`${workflow.id} facts: ${workflow.facts.length}`);
      }
    });
  });

  test('diagram node labels stay inside the geometry budget', () => {
    Object.entries(locale.architectures || {}).forEach(([id, entry]) => {
      Object.entries(entry.nodes || {}).forEach(([nodeId, label]) => {
        expect(`${id}/${nodeId}: ${label.length <= GEOMETRY.MAX_LABEL}`)
          .toBe(`${id}/${nodeId}: true`);
      });
      (entry.layers || []).forEach((label, i) => {
        expect(`${id}/layer${i}: ${label.length <= GEOMETRY.MAX_LABEL}`)
          .toBe(`${id}/layer${i}: true`);
      });
    });
  });

  test('keeps product and technology names spelled exactly as in English', () => {
    // Every one of these appears in the English content, so each assertion
    // below is live — none can pass vacuously.
    const forbidden = ['MedusaJS', 'Next.js', 'Strapi', 'WordPress', 'n8n'];
    const english = JSON.stringify({ projects, workflows });
    const blob = JSON.stringify(locale);

    forbidden.forEach((name) => {
      // Guard the fixture itself: if a name stops appearing in the English
      // content, this test has quietly stopped testing anything.
      expect(`${name} in English: ${english.includes(name)}`).toBe(`${name} in English: true`);

      // A locale may legitimately not mention a name — but if it mentions it
      // case-insensitively, the exact spelling must have survived.
      const mentioned = blob.toLowerCase().includes(name.toLowerCase());
      expect(`${name}: ${!mentioned || blob.includes(name)}`).toBe(`${name}: true`);
    });
  });
});
```

If `GEOMETRY` is not exported from `src/data/architectures.js`, export it —
`src/data/architectures.test.js` already uses it, so check how that file obtains
it and follow the same route.

- [ ] **Step 2: Run it against the stub to verify it fails**

Run: `CI=true npm test -- src/i18n/locales.test.js`
Expected: FAIL — the stub `fr.json` has one UI key where the catalog has many

- [ ] **Step 3: Write the full French locale**

Replace `src/i18n/locales/fr.json` with a complete translation containing all
five sections: `ui` (every key in `en.json`), `projects` (all 17), `workflows`
(both), `skills` (all groups), `themes` (all 10), `architectures` (every entry).

Sources for the English to translate from:
- UI — `src/i18n/locales/en.json`
- Projects — `title`, `type`, `description`, `benefits` in `src/data/projects.js`
- Workflows — `name`, `type`, `cadence`, `problem`, `stages[].label`,
  `stages[].detail`, `facts[].key`, `facts[].value` in `src/data/workflows.js`
- Skills — group `name` in `src/data/skills.js`
- Themes — `label` and `hint` in `src/data/themes.js`
- Architectures — layer labels, node labels and the third element of any
  labelled edge in `src/data/architectures.js`

Apply the Global Constraints. In particular: keep brands in project titles
(`"Secret Sale — Plateforme e-commerce"`), keep every technology name exactly as
spelled in English, and keep diagram labels inside 22 characters — prefer
`"Stockage de données"` over a literal rendering that overflows.

- [ ] **Step 4: Run the harness**

Run: `CI=true npm test -- src/i18n/locales.test.js`
Expected: PASS. Fix the French rather than loosening the test — every assertion
here is protecting something real.

- [ ] **Step 5: Run the whole suite**

Run: `CI=true npm test`
Expected: PASS

- [ ] **Step 6: Verify the French site in the browser**

Run `npm start` and open `http://localhost:3000/?lang=fr`. Walk the whole page:
header, hero, projects grid, a project modal with its benefits and architecture
diagram, workflows, skills, footer. Check specifically that no diagram label
overflows its box, that periods read as French months, and that nothing shows a
raw key like `projects.title`.

- [ ] **Step 7: Confirm the chunk actually splits**

Run: `npm run build`

Expected: a `locale-fr` chunk in the build output, separate from the main
bundle. If French is inside the main bundle, the dynamic import in
`src/i18n/index.js` has been defeated — most likely by a static import of the
JSON somewhere.

- [ ] **Step 8: Commit**

```bash
git add src/i18n/locales.test.js src/i18n/locales/fr.json src/data/architectures.js
git commit -m "feat: add French, with a validation harness for every locale"
```

---

## Self-Review

**Spec coverage.** Walked each spec section against the task list:

| Spec section | Task |
|---|---|
| Language set | 2 |
| Module layout | 2, 4, 5 |
| Locale file shape | 4, 9, 14 |
| Stable IDs | already done in the codebase; enforced by 14 |
| I18nProvider, prepaint, shared storage | 1, 3, 5, 6 |
| Translation lookup | 4 |
| `useContent()` | 9 |
| Architecture diagrams and the label cap | 9 (merge), 11 (render), 14 (enforce) |
| Theme names | 9, 14 |
| Structured dates | 7 |
| Search, sort and filtering | 8, 11 |
| Switcher — header, palette, footer | 12, 13 |
| Fonts and numerals | 13 (fonts); Arabic numerals belong to the Arabic plan |
| `hreflang` | 13 |
| Testing | every task; 14 for the cross-locale harness |
| Translation rules | Global Constraints; enforced in 14 |
| Right-to-left | deferred to the Arabic plan, as stated up front |

**Placeholder scan.** No TBD or "handle errors appropriately". Two steps
deliberately say "read the neighbouring file and follow it" rather than
reproducing code — Task 12 Step 4 (the stylesheet) and Task 13 Step 2 (the
palette group). Both are cases where copying the existing pattern is the actual
requirement and inventing one would be wrong.

**Type consistency.** Checked across tasks:
- `periodEnd` takes a project everywhere after Task 7 (defined in 7, called in 8).
- `endYear(project)` — defined in Task 7, used in Task 10.
- `formatPeriod(project, locale, t)` — defined in 7, used in 11.
- `selectProjects(options, list, locale)` — defined in 8, called in 11.
- `translate(dict, key, vars)` where `dict` is the `ui` object — defined in 4,
  wrapped as `t` in 5 which passes `dict?.ui`.
- `STORAGE_KEY` is `'ht-lang'` in Task 5 and `'ht-lang'` in the Task 6 script.
- `mergeContent(dict)` takes the whole dictionary, not `dict.ui` — Task 9.
- `labelKey` replaces `label` on both `categories` and `SORTS` — Task 11.
