// Test-only helpers for asserting on CSS files as text.
//
// jsdom does not resolve CSS custom properties, so getComputedStyle cannot tell
// us what --ink is under [data-theme="terminal"]. Reading the stylesheet as text
// and parsing it ourselves is the only way to test the token layer.
const fs = require('fs');
const path = require('path');

const SRC = path.resolve(__dirname, '..');

function readCss(relPath) {
  return fs.readFileSync(path.join(SRC, relPath), 'utf8');
}

// Strips comments and @import statements, then pulls every
// `selector { --token: value; }` block. Keyed by the selector text with
// whitespace collapsed.
//
// @import has no braces of its own, so without stripping it the naive
// brace-matching below would swallow a leading `@import '...';` into the
// selector text of the very first block (e.g. "@import './x.css'; :root"
// instead of ":root"), and callers keying off the bare selector would miss it.
function parseBlocks(css) {
  const clean = css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/@import[^;]*;/g, '');
  const blocks = {};
  const blockRe = /([^{}]+)\{([^{}]*)\}/g;
  let match;
  while ((match = blockRe.exec(clean)) !== null) {
    const selector = match[1].trim().replace(/\s+/g, ' ');
    const tokens = {};
    const tokenRe = /(--[\w-]+)\s*:\s*([^;]+);/g;
    let decl;
    while ((decl = tokenRe.exec(match[2])) !== null) {
      tokens[decl[1]] = decl[2].trim();
    }
    if (Object.keys(tokens).length) {
      blocks[selector] = { ...(blocks[selector] || {}), ...tokens };
    }
  }
  return blocks;
}

function toRgb(colour) {
  const value = String(colour).trim();
  const hexMatch = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(value);
  if (!hexMatch) throw new Error(`Not an opaque hex colour: "${colour}"`);
  let hex = hexMatch[1];
  if (hex.length === 3) hex = hex.split('').map((c) => c + c).join('');
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
}

function relativeLuminance(colour) {
  const [r, g, b] = toRgb(colour).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrastRatio(a, b) {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

function hueAngle(colour) {
  const [r, g, b] = toRgb(colour).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  if (delta === 0) return 0;
  let sector;
  if (max === r) sector = ((g - b) / delta) % 6;
  else if (max === g) sector = (b - r) / delta + 2;
  else sector = (r - g) / delta + 4;
  return (sector * 60 + 360) % 360;
}

function hueSeparation(a, b) {
  const d = Math.abs(hueAngle(a) - hueAngle(b)) % 360;
  return d > 180 ? 360 - d : d;
}

// The CSS Level 4 named-colour keywords, minus `transparent` and
// `currentcolor`. Those two are deliberately excluded: they carry no hue or
// chroma of their own (transparent) or defer entirely to another property
// (currentcolor), so they are not a competing colour choice the way `crimson`
// or `#ff0000` would be — and this codebase legitimately uses `transparent`
// (e.g. `border: var(--rule-w) solid transparent`, to reserve the border's
// layout space without a colour) in files this guard runs against.
const NAMED_COLOURS = [
  'aliceblue', 'antiquewhite', 'aqua', 'aquamarine', 'azure', 'beige',
  'bisque', 'black', 'blanchedalmond', 'blue', 'blueviolet', 'brown',
  'burlywood', 'cadetblue', 'chartreuse', 'chocolate', 'coral',
  'cornflowerblue', 'cornsilk', 'crimson', 'cyan', 'darkblue', 'darkcyan',
  'darkgoldenrod', 'darkgray', 'darkgreen', 'darkgrey', 'darkkhaki',
  'darkmagenta', 'darkolivegreen', 'darkorange', 'darkorchid', 'darkred',
  'darksalmon', 'darkseagreen', 'darkslateblue', 'darkslategray',
  'darkslategrey', 'darkturquoise', 'darkviolet', 'deeppink', 'deepskyblue',
  'dimgray', 'dimgrey', 'dodgerblue', 'firebrick', 'floralwhite',
  'forestgreen', 'fuchsia', 'gainsboro', 'ghostwhite', 'gold', 'goldenrod',
  'gray', 'green', 'greenyellow', 'grey', 'honeydew', 'hotpink', 'indianred',
  'indigo', 'ivory', 'khaki', 'lavender', 'lavenderblush', 'lawngreen',
  'lemonchiffon', 'lightblue', 'lightcoral', 'lightcyan',
  'lightgoldenrodyellow', 'lightgray', 'lightgreen', 'lightgrey',
  'lightpink', 'lightsalmon', 'lightseagreen', 'lightskyblue',
  'lightslategray', 'lightslategrey', 'lightsteelblue', 'lightyellow',
  'lime', 'limegreen', 'linen', 'magenta', 'maroon', 'mediumaquamarine',
  'mediumblue', 'mediumorchid', 'mediumpurple', 'mediumseagreen',
  'mediumslateblue', 'mediumspringgreen', 'mediumturquoise',
  'mediumvioletred', 'midnightblue', 'mintcream', 'mistyrose', 'moccasin',
  'navajowhite', 'navy', 'oldlace', 'olive', 'olivedrab', 'orange',
  'orangered', 'orchid', 'palegoldenrod', 'palegreen', 'paleturquoise',
  'palevioletred', 'papayawhip', 'peachpuff', 'peru', 'pink', 'plum',
  'powderblue', 'purple', 'rebeccapurple', 'red', 'rosybrown', 'royalblue',
  'saddlebrown', 'salmon', 'sandybrown', 'seagreen', 'seashell', 'sienna',
  'silver', 'skyblue', 'slateblue', 'slategray', 'slategrey', 'snow',
  'springgreen', 'steelblue', 'tan', 'teal', 'thistle', 'tomato',
  'turquoise', 'violet', 'wheat', 'white', 'whitesmoke', 'yellow',
  'yellowgreen',
];

// Matched only as a whole word in a value position, not as a substring of a
// hyphenated identifier — the `(?<!-)`/`(?!-)` guards are what keep this from
// firing on `--c-green`, `--c-plum-tint`, `.card-media` and the like, which
// are custom-property and class names built from real colour words but are
// not themselves colour literals.
const namedColourPattern = new RegExp(
  `(?<!-)\\b(?:${NAMED_COLOURS.join('|')})\\b(?!-)`,
  'gi'
);

// Functional colour syntaxes. `color-mix()` is deliberately not among them —
// it mixes existing tokens (e.g. `color-mix(in srgb, var(--accent) 5%,
// transparent)`) rather than introducing a new literal, and the `\(`
// immediately after each name keeps this from matching inside it anyway
// (`color-mix(` never has `color` directly followed by `(`).
const colourFunctionPattern = /\b(?:hsla?|oklch|lch|lab|color)\(/gi;

// Every hex, rgb()/rgba(), named-colour, or hsl()/hsla()/oklch()/lch()/lab()/
// color() literal in the file, ignoring comments.
function colourLiterals(css) {
  const clean = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return [
    ...(clean.match(/#[0-9a-fA-F]{3,8}\b|rgba?\([^)]*\)/g) || []),
    ...(clean.match(namedColourPattern) || []),
    ...(clean.match(colourFunctionPattern) || []),
  ];
}

module.exports = {
  readCss,
  parseBlocks,
  contrastRatio,
  hueAngle,
  hueSeparation,
  colourLiterals,
};
