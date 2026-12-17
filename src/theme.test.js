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
  'components/Cover.css',
  'components/PatternBand.css',
  'components/Designs.css',
  'components/Lab.css',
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
  test('declares a block for each of the ten themes', () => {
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

  // The layouts are arrangements, not palettes: in the design they all wear
  // Ember's colours. Only the six colour themes must be tellable apart.
  test('no two colour themes share a page ground', () => {
    const colourIds = THEMES.filter((theme) => theme.group !== 'layout').map((theme) => theme.id);
    const grounds = colourIds.map((id) => tokensFor(id)['--paper']);
    expect(new Set(grounds).size).toBe(colourIds.length);
  });

  test('every layout wears the Ember palette', () => {
    const ember = tokensFor('ember');
    THEMES.filter((theme) => theme.group === 'layout').forEach((theme) => {
      const t = tokensFor(theme.id);
      ['--paper', '--card', '--ink', '--accent', '--brand', '--inv-ground'].forEach((token) => {
        expect(`${theme.id} ${token} ${t[token]}`).toBe(`${theme.id} ${token} ${ember[token]}`);
      });
    });
  });
});

// The screenshots are themselves on white. A tinted or dark bed frames them
// instead of letting them sit in the card, so the bed is white in every theme —
// it is the one surface that deliberately does not follow the palette.
const MEDIA_BEDS = [
  ['components/Projects.css', '.card-media'],
  ['components/Projects.css', '.featured-media'],
  ['components/Projects.css', '.image-item'],
  ['components/Projects.css', '.modal-image-section'],
  ['components/Projects.css', '.modal-thumbnail'],
  ['components/Hero.css', '.index-preview-frame'],
];

describe('image beds', () => {
  test(':root defines the bed as opaque white', () => {
    const root = parseBlocks(readCss('App.css'))[':root'];
    expect(root['--media-bed']).toBe('#ffffff');
  });

  test.each(MEDIA_BEDS)('%s %s sits on --media-bed', (file, selector) => {
    const css = readCss(file).replace(/\/\*[\s\S]*?\*\//g, '');
    // Anchored to line start: unanchored, `.image-item` also matches the tail of
    // `.images-grid.grid-single .image-item {`, a different rule with no background.
    const rule = new RegExp(`^\\${selector}\\s*\\{([^}]*)\\}`, 'm').exec(css);
    expect(rule).not.toBeNull();
    const background = /(?:^|[\s;])background\s*:\s*([^;]+);/.exec(rule[1]);
    expect(background).not.toBeNull();
    expect(background[1].trim()).toBe('var(--media-bed)');
  });

  test('no theme overrides it — a dark bed under a white screenshot is the bug', () => {
    const offenders = THEME_IDS.filter((id) => {
      const tokens = themeBlocks[`:root[data-theme="${id}"]`] || {};
      return '--media-bed' in tokens;
    });
    expect(offenders).toEqual([]);
  });
});
