const {
  readCss,
  colourLiterals,
  parseBlocks,
  contrastRatio,
  hueSeparation,
} = require('./testUtils/css');
const { THEMES, THEME_IDS } = require('./data/themes');

// Files whose colour must come entirely from tokens. App.css is exempt only
// because :root is where the tokens are defined.
const TOKEN_ONLY = [
  'components/Projects.css',
  'components/CommandPalette.css',
  'components/Hero.css',
  'components/Skills.css',
  'components/Workflows.css',
  'components/Footer.css',
  'components/Architecture.css',
  'components/ThemeSwitcher.css',
];

describe('colour literals', () => {
  test.each(TOKEN_ONLY)('%s contains no colour literals', (file) => {
    expect(colourLiterals(readCss(file))).toEqual([]);
  });

  test('App.css declares literals only inside :root', () => {
    const css = readCss('App.css');
    const afterRoot = css.slice(css.indexOf('Reset & base'));
    expect(colourLiterals(afterRoot)).toEqual([]);
  });
});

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

// Tokens the contrast maths reads, so they may not be rgba().
const MUST_BE_OPAQUE = [
  '--ink', '--ink-2', '--ink-3', '--ink-4', '--paper', '--paper-2', '--card',
  '--inv-ground', '--inv-ink', '--inv-ink-2', '--inv-ink-3', '--inv-ink-4',
  ...CATEGORIES.map((c) => `--c-${c}`),
  ...CATEGORIES.map((c) => `--inv-c-${c}`),
];

const themeBlocks = parseBlocks(readCss('theme.css'));
const tokensFor = (id) => themeBlocks[`:root[data-theme="${id}"]`];

describe('theme.css', () => {
  test('declares a block for each of the six themes', () => {
    const missing = THEME_IDS.filter((id) => !tokensFor(id));
    expect(missing).toEqual([]);
  });

  test('declares no unscoped selector', () => {
    // Layout rules are allowed, but only scoped to one theme — src/layout.test.js
    // governs which properties they may set.
    const allowed = new Set(THEME_IDS.map((id) => `:root[data-theme="${id}"]`));
    const stray = Object.keys(themeBlocks).filter(
      (s) => !allowed.has(s) && !/^:root\[data-theme="[a-z]+"\]\s+\S/.test(s)
    );
    expect(stray).toEqual([]);
  });

  describe.each(THEME_IDS)('%s', (id) => {
    const tokens = () => tokensFor(id) || {};

    test('declares every required token', () => {
      const t = tokens();
      expect(REQUIRED.filter((token) => !(token in t))).toEqual([]);
    });

    test('declares opaque hex wherever contrast is measured', () => {
      const t = tokens();
      const wrong = MUST_BE_OPAQUE
        .filter((k) => !/^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(t[k] || ''))
        .map((k) => `${k}: ${t[k]}`);
      expect(wrong).toEqual([]);
    });

    // Collected rather than asserted one at a time: a failure then names every
    // offending token and its actual ratio, instead of stopping at the first.
    const failures = (t, pairs) =>
      pairs
        .filter(([fg, bg, min]) => contrastRatio(t[fg], t[bg]) < min)
        .map(([fg, bg, min]) =>
          `${fg} on ${bg} = ${contrastRatio(t[fg], t[bg]).toFixed(2)} (need ${min})`);

    test('ink and category colours clear 4.5:1 on every surface', () => {
      const t = tokens();
      const pairs = [];
      ['--paper', '--paper-2', '--card'].forEach((surface) => {
        ['--ink', '--ink-2', '--ink-3', ...CATEGORIES.map((c) => `--c-${c}`)]
          .forEach((fg) => pairs.push([fg, surface, 4.5]));
        // --ink-4 is faint by design: placeholders and disabled text. The floor
        // is "still visible", not a WCAG conformance claim. Paper ships at 2.48.
        pairs.push(['--ink-4', surface, 2.4]);
      });
      expect(failures(t, pairs)).toEqual([]);
    });

    test('the inverted surface clears the same thresholds', () => {
      const t = tokens();
      const pairs = ['--inv-ink', '--inv-ink-2', '--inv-ink-3',
        ...CATEGORIES.map((c) => `--inv-c-${c}`)]
        .map((fg) => [fg, '--inv-ground', 4.5]);
      pairs.push(['--inv-ink-4', '--inv-ground', 2.4]);
      expect(failures(t, pairs)).toEqual([]);
    });

    test('the six category hues stay tellable apart', () => {
      const t = tokens();
      const tooClose = [];
      for (let i = 0; i < CATEGORIES.length; i += 1) {
        for (let j = i + 1; j < CATEGORIES.length; j += 1) {
          const [a, b] = [CATEGORIES[i], CATEGORIES[j]];
          ['--c-', '--inv-c-'].forEach((prefix) => {
            const sep = hueSeparation(t[`${prefix}${a}`], t[`${prefix}${b}`]);
            if (sep < 18) tooClose.push(`${prefix}${a}/${b} = ${sep.toFixed(0)}deg`);
          });
        }
      }
      expect(tooClose).toEqual([]);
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
