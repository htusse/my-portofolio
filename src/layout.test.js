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
