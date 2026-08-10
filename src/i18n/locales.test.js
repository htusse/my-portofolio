import fs from 'fs';
import path from 'path';
import en from './locales/en.json';
import { LANGUAGES, DEFAULT_LANGUAGE } from './languages';
import { projects } from '../data/projects';
import { workflows } from '../data/workflows';
import { skillCategories } from '../data/skills';
import { THEMES } from '../data/themes';
import { architectures } from '../data/architectures';
import { GEOMETRY } from '../architectureLayout';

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

// `translate()` supports Intl.PluralRules-driven keys: a base name may exist
// only as `base_one` / `base_other` (and, in other languages, any of the
// other four CLDR categories) with no bare `base` entry at all. A naive
// `Object.keys(en.ui)` diff would demand every suffix in every locale and
// would report the ones a locale legitimately omits as "invented" keys — so
// plural families are grouped out of both sides before the plain-key sets are
// compared, and checked separately against what the locale's own language
// actually distinguishes.
const PLURAL_CATEGORIES = ['zero', 'one', 'two', 'few', 'many', 'other'];
const PLURAL_KEY_RE = new RegExp(`^(.*)_(${PLURAL_CATEGORIES.join('|')})$`);

function groupUiKeys(keys) {
  const plain = new Set();
  const plurals = new Map(); // base -> Set(categories present)
  keys.forEach((key) => {
    const match = key.match(PLURAL_KEY_RE);
    if (match) {
      const [, base, category] = match;
      if (!plurals.has(base)) plurals.set(base, new Set());
      plurals.get(base).add(category);
    } else {
      plain.add(key);
    }
  });
  return { plain, plurals };
}

function pluralCategoriesFor(code) {
  return new Set(new Intl.PluralRules(code).resolvedOptions().pluralCategories);
}

const english = groupUiKeys(Object.keys(en.ui));

test('at least one locale has been written', () => {
  expect(written.length).toBeGreaterThan(0);
});

describe.each(written)('%s.json', (code, locale) => {
  test('translates every UI key, and invents none', () => {
    const localeGroups = groupUiKeys(Object.keys(locale.ui || {}));

    // Plain (non-plural) keys must match English exactly — nothing missing,
    // nothing invented.
    expect([...localeGroups.plain].sort()).toEqual([...english.plain].sort());

    // The locale must not invent a plural family English does not have —
    // including supplying the base key bare, which is never a catalog entry.
    const unknownFamilies = [...localeGroups.plurals.keys()]
      .filter((base) => !english.plurals.has(base));
    expect(`unknown plural families: ${unknownFamilies.join(', ') || 'none'}`)
      .toBe('unknown plural families: none');

    // Every English plural family must be covered: at minimum `_other`, and
    // only categories this locale's own language actually distinguishes.
    const validCategories = pluralCategoriesFor(code);
    english.plurals.forEach((_categories, base) => {
      const supplied = localeGroups.plurals.get(base) || new Set();
      expect(`${base}: ${supplied.has('other') ? 'has' : 'MISSING'} _other`).toBe(`${base}: has _other`);

      supplied.forEach((category) => {
        expect(`${base}_${category} for ${code}: ${validCategories.has(category) ? 'valid' : 'INVALID'}`)
          .toBe(`${base}_${category} for ${code}: valid`);
      });
    });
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
