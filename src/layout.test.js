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
    // Console's rail (theme.css) shifts the page right purely by setting
    // --rail-w: 216px — nothing re-states the padding there. If either
    // consumer below were ever deleted, Console's page would silently slide
    // under its own rail with an otherwise-green suite.
    expect(readCss('App.css')).toContain('padding-left: var(--rail-w)');
    expect(readCss('components/Footer.css')).toContain('padding-left: var(--rail-w)');
  });
});

const { colourLiterals } = require('./testUtils/css');
const { THEME_IDS } = require('./data/themes');

// Properties a layout rule may set. Deliberately narrow: theme.css must not
// become a second component stylesheet. Adding one is a real decision, made in
// the same commit as the rule that needs it.
const ALLOWED_PROPERTIES = new Set([
  'display', 'flex-direction', 'flex-wrap', 'align-items', 'justify-content',
  'order', 'grid-template-columns', 'grid-column', 'gap',
  'margin', 'margin-inline', 'margin-top', 'margin-bottom', 'margin-left',
  'padding', 'padding-block', 'padding-inline', 'padding-left',
  'max-width', 'width', 'min-width', 'aspect-ratio', 'overflow',
  'text-align', 'font-family', 'font-size', 'font-weight',
  'letter-spacing', 'line-height', 'text-transform',
  'border', 'border-top', 'border-bottom', 'border-radius',
  'background-image', 'background-size',
  'align-self', 'justify-self', 'row-gap',
  'position', 'inset', 'top', 'right', 'bottom', 'left', 'height', 'min-height',
  'border-right', 'border-left', 'flex', 'writing-mode',
  // Deliberate: a typographic layout property, not a colour or font choice —
  // needed to stop a name wrapping inside a mode's narrowed header.
  'white-space',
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

// A rule's selector can be a comma-separated list, and every comma group
// gets the same declarations — so each one has to clear the scoping checks
// on its own; checking only the first would let `:root[data-theme="x"] .a,
// .bogus` or `:root[data-theme="x"] .a, :root[data-theme="fake"] .b` slip
// through untouched. Split on top-level commas only (depth-tracked), so a
// comma inside a functional pseudo-class like :is(a, b) or :not(.x, .y)
// stays part of one selector instead of being cut in half. Nothing in
// theme.css uses those today, but a naive `split(',')` would silently
// mis-parse the day something does.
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

// Every comma-separated selector part in every layout rule, paired with the
// full rule it came from so a failure can report both.
const layoutRuleParts = layoutRules.flatMap((r) =>
  splitSelectorParts(r.selector).map((part) => ({ rule: r.selector, part }))
);

describe('layout rules in theme.css', () => {
  test('every one is scoped to a single theme', () => {
    const unscoped = layoutRuleParts
      .filter(({ part }) => !/^:root\[data-theme="[a-z]+"\]\s+\S/.test(part))
      .map(({ rule, part }) => `${part}  (in "${rule}")`);
    expect(unscoped).toEqual([]);
  });

  test('every one names a real theme', () => {
    const unknown = layoutRuleParts
      .map(({ rule, part }) => ({
        rule,
        part,
        id: /^:root\[data-theme="([a-z]+)"\]/.exec(part)?.[1],
      }))
      .filter(({ id }) => id && !THEME_IDS.includes(id))
      .map(({ rule, part }) => `${part}  (in "${rule}")`);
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
});
