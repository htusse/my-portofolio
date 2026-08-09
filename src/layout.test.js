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
