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
    const afterRoot = css.slice(css.indexOf('Reset & base'));
    // .copy-email.on-ink is the inversion holdout; Task 3 removes this allowance.
    const withoutOnInk = afterRoot.replace(/\.copy-email\.on-ink[\s\S]*?\n}\n/g, '');
    expect(colourLiterals(withoutOnInk)).toEqual([]);
  });
});
