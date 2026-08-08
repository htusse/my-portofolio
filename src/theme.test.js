const { readCss, colourLiterals } = require('./testUtils/css');

// Files whose colour must come entirely from tokens. App.css is exempt only
// because :root is where the tokens are defined.
const TOKEN_ONLY = [
  'components/Projects.css',
  'components/CommandPalette.css',
  'components/Hero.css',
  'components/Skills.css',
  'components/Workflows.css',
  'components/Footer.css',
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
