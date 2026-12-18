const { readCss, parseBlocks } = require('./testUtils/css');

const LAYOUT_TOKENS = [
  '--container-w',
  '--grid-min',
  '--grid-gap',
  '--hero-cols',
  '--card-media',
  '--rail-w',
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

  test('--rail-w is consumed by both elements it needs to push past a rail', () => {
    // A layout that adds a side rail only has to set --rail-w; both of these
    // consumers then push the page past it.
    expect(readCss('App.css')).toContain('padding-left: var(--rail-w)');
    expect(readCss('components/Footer.css')).toContain('padding-left: var(--rail-w)');
  });
});

const { colourLiterals } = require('./testUtils/css');
const { LAYOUT_IDS, DEFAULT_LAYOUT } = require('./data/themes');

// Every rule in layouts.css, with any @media wrapper stripped: the innermost
// `selector { declarations }` pairs are what can actually restyle the page.
const layoutsCss = readCss('layouts.css');
const layoutRules = [];
{
  const clean = layoutsCss.replace(/\/\*[\s\S]*?\*\//g, '');
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = re.exec(clean)) !== null) {
    layoutRules.push({ selector: match[1].trim().replace(/\s+/g, ' '), body: match[2] });
  }
}

const splitSelectorParts = (selector) => {
  const parts = [];
  let depth = 0;
  let current = '';
  for (const char of selector) {
    if (char === '(') depth += 1;
    if (char === ')') depth -= 1;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  parts.push(current.trim());
  return parts;
};

const parts = layoutRules.flatMap((rule) =>
  splitSelectorParts(rule.selector).map((part) => ({ rule: rule.selector, part }))
);

describe('layouts.css', () => {
  test('is loaded by the app, after the component sheets', () => {
    const app = require('fs').readFileSync(require('path').resolve(__dirname, 'App.js'), 'utf8');
    const at = app.indexOf("import './layouts.css'");
    expect(at).toBeGreaterThan(-1);
    expect(at).toBeGreaterThan(app.lastIndexOf("from './components/"));
  });

  test('has rules', () => {
    expect(layoutRules.length).toBeGreaterThan(40);
  });

  test('every selector is scoped to exactly one layout', () => {
    const unscoped = parts
      .filter(({ part }) => !/^:root\[data-layout="[a-z]+"\]/.test(part))
      .map(({ part }) => part);
    expect(unscoped).toEqual([]);
  });

  // Classic is the base stylesheet, so it never needs rules here; every other
  // layout, including the default Split screen, must have some.
  test('every scope names a real layout, and never Classic', () => {
    const named = new Set(parts.map(({ part }) => /data-layout="([a-z]+)"/.exec(part)[1]));
    named.forEach((id) => expect(LAYOUT_IDS).toContain(id));
    expect(named.has('classic')).toBe(false);
    expect(DEFAULT_LAYOUT).toBe('split');
    LAYOUT_IDS.filter((id) => id !== 'classic').forEach((id) => expect(named.has(id)).toBe(true));
  });

  test('paints only with theme tokens, so every layout works in every colour', () => {
    expect(colourLiterals(layoutsCss)).toEqual([]);
  });

  test('never touches the colour attribute', () => {
    expect(layoutsCss).not.toMatch(/data-theme=/);
  });
});
