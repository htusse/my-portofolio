import fs from 'fs';
import path from 'path';
import en from './locales/en.json';
import { LANGUAGES, SHIPPED_LANGUAGES, DEFAULT_LANGUAGE } from './languages';
import { projects } from '../data/projects';
import { workflows } from '../data/workflows';
import { designs } from '../data/designs';
import { labApps } from '../data/lab';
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

// Work added from Xcellence PM (src/data/from-pm.json) comes in English and can
// come and go with any update. Its French is optional, so an update never
// breaks these tests. The hand-written records have no such excuse.
const fromPm = (id) => id.startsWith('pm-');

const ids = {
  projects: new Set(projects.map((p) => p.id)),
  workflows: new Set(workflows.map((w) => w.id)),
  designs: new Set(designs.map((d) => d.id)),
  lab: new Set(labApps.map((a) => a.id)),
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

// The two-way guard: `shipped: true` in languages.js is what makes a language
// selectable (LanguageSwitcher, CommandPalette, Footer, hreflang all read
// from SHIPPED_LANGUAGES), but none of that is worth anything if the file
// behind it doesn't exist — and a file sitting on disk for a language that
// was never flipped shipped is a locale nobody can reach. Either drift is a
// deploy-time trap this test exists to catch before it ships.
test('every shipped language has a locale file, and every locale file is shipped', () => {
  const shippedCodes = SHIPPED_LANGUAGES.map((language) => language.code);
  const fileCodes = fs.readdirSync(dir)
    .filter((name) => name.endsWith('.json'))
    .map((name) => name.replace(/\.json$/, ''));

  expect([...fileCodes].sort()).toEqual([...shippedCodes].sort());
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

  // `translate()` does a plain split/join on `{name}` placeholders — it never
  // validates that the locale's string kept them. A translator who drops
  // `{display}` from a sentence ships a page that silently renders a counter
  // with no number, and every other test above still passes (the string is
  // non-empty, the key exists, the key set matches English). This is the only
  // check that actually opens each value and looks at what is inside it.
  test('keeps the same {placeholders} as English', () => {
    const placeholdersOf = (value) =>
      new Set([...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]));

    const checkPair = (label, enValue, localeValue) => {
      const expected = [...placeholdersOf(enValue)].sort();
      const actual = [...placeholdersOf(localeValue)].sort();
      expect(`${label}: {${actual.join(', ')}}`).toBe(`${label}: {${expected.join(', ')}}`);
    };

    const localeGroups = groupUiKeys(Object.keys(locale.ui || {}));

    // Plain keys: compared 1:1 against English, skipping anything the
    // translator hasn't reached yet (which falls back to English at runtime,
    // so there is nothing of the locale's own to check).
    english.plain.forEach((key) => {
      const localeValue = locale.ui?.[key];
      if (localeValue === undefined) return;
      checkPair(`${code}: ${key}`, en.ui[key], localeValue);
    });

    // Plural families: grouped the same way the key-coverage test above
    // groups them, since a locale only supplies the categories its own
    // language distinguishes. Each supplied category is checked against its
    // own English variant when one exists, falling back to the family's
    // `_other` — the same candidate `translate()` itself falls back to when a
    // locale distinguishes a category (e.g. Arabic's `_few`) that English's
    // one/other split never needed a dedicated string for.
    english.plurals.forEach((_categories, base) => {
      const supplied = localeGroups.plurals.get(base) || new Set();
      supplied.forEach((category) => {
        const key = `${base}_${category}`;
        const enKey = en.ui[key] !== undefined ? key : `${base}_other`;
        checkPair(`${code}: ${key}`, en.ui[enKey], locale.ui[key]);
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
      const unknown = Object.keys(locale[section] || {}).filter((id) => !known.has(id) && !fromPm(id));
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
      if (entry.notes) {
        expect(`${workflow.id} notes: ${entry.notes.length}`)
          .toBe(`${workflow.id} notes: ${workflow.notes.length}`);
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

  // Coverage, not just correctness. Every test above only ever inspects a
  // field the locale actually supplied — a field the translator never
  // touched falls back to English (by design; see useContent.js's
  // `overlayFields`/`present()`) and sails through every assertion above
  // without ever being looked at. That is exactly how fr.json shipped
  // missing `rectron-summit`'s `api` node label with a fully green suite.
  //
  // The fix needs a notion of "not translated yet" that is still allowed,
  // because locales land incrementally and a partial locale must stay
  // shippable. The unit that increment happens in is the *file*, landing one
  // whole locale at a time — never a lone field inside an otherwise-started
  // section. So "not started, and that's fine" is scoped to the top-level
  // section key (`projects`, `workflows`, `skills`, `themes`,
  // `architectures`): if a locale never touched a section it simply omits
  // that key, and this test skips the section entirely. But the moment the
  // key is present, every record English has in that section — and every
  // field and array element inside every record — is required. A section
  // that is *mostly* done is precisely the bug this test exists to catch:
  // it renders correctly via English fallback and looks finished, right up
  // until someone reads the untranslated string next to its neighbours.
  test('every started section is fully translated', () => {
    const missing = (label, value) => {
      const ok = typeof value === 'string' && value.trim().length > 0;
      expect(`${label}: ${ok ? 'present' : 'MISSING'}`).toBe(`${label}: present`);
    };

    if (locale.projects !== undefined) {
      projects.forEach((project) => {
        const entry = locale.projects[project.id] || {};
        missing(`${code}: project ${project.id}.title`, entry.title);
        missing(`${code}: project ${project.id}.type`, entry.type);
        missing(`${code}: project ${project.id}.description`, entry.description);
        project.benefits.forEach((_benefit, i) => {
          missing(`${code}: project ${project.id}.benefits[${i}]`, entry.benefits?.[i]);
        });
      });
    }

    if (locale.designs !== undefined) {
      designs.filter((design) => !fromPm(design.id)).forEach((design) => {
        const entry = locale.designs[design.id] || {};
        missing(`${code}: design ${design.id}.title`, entry.title);
        missing(`${code}: design ${design.id}.kind`, entry.kind);
        missing(`${code}: design ${design.id}.summary`, entry.summary);
        design.scope.forEach((_item, i) => {
          missing(`${code}: design ${design.id}.scope[${i}]`, entry.scope?.[i]);
        });
      });
    }

    if (locale.lab !== undefined) {
      labApps.filter((app) => !fromPm(app.id)).forEach((app) => {
        const entry = locale.lab[app.id] || {};
        missing(`${code}: lab ${app.id}.name`, entry.name);
        missing(`${code}: lab ${app.id}.summary`, entry.summary);
      });
    }

    if (locale.workflows !== undefined) {
      workflows.filter((workflow) => !fromPm(workflow.id)).forEach((workflow) => {
        const entry = locale.workflows[workflow.id] || {};
        missing(`${code}: workflow ${workflow.id}.name`, entry.name);
        missing(`${code}: workflow ${workflow.id}.type`, entry.type);
        missing(`${code}: workflow ${workflow.id}.cadence`, entry.cadence);
        missing(`${code}: workflow ${workflow.id}.problem`, entry.problem);
        workflow.stages.forEach((_stage, i) => {
          const stage = entry.stages?.[i] || {};
          missing(`${code}: workflow ${workflow.id}.stages[${i}].label`, stage.label);
          missing(`${code}: workflow ${workflow.id}.stages[${i}].detail`, stage.detail);
        });
        workflow.facts.forEach((_fact, i) => {
          const fact = entry.facts?.[i] || {};
          missing(`${code}: workflow ${workflow.id}.facts[${i}].key`, fact.key);
          missing(`${code}: workflow ${workflow.id}.facts[${i}].value`, fact.value);
        });
        workflow.notes.forEach((_note, i) => {
          missing(`${code}: workflow ${workflow.id}.notes[${i}]`, entry.notes?.[i]);
        });
      });
    }

    if (locale.skills !== undefined) {
      skillCategories.forEach((group) => {
        missing(`${code}: skill ${group.id}.name`, locale.skills[group.id]);
      });
    }

    if (locale.themes !== undefined) {
      THEMES.forEach((theme) => {
        const entry = locale.themes[theme.id] || {};
        missing(`${code}: theme ${theme.id}.label`, entry.label);
        missing(`${code}: theme ${theme.id}.hint`, entry.hint);
      });
    }

    if (locale.architectures !== undefined) {
      Object.entries(architectures).forEach(([id, architecture]) => {
        const entry = locale.architectures[id] || {};
        architecture.layers.forEach((layer, i) => {
          missing(`${code}: architecture ${id}.layers[${i}]`, entry.layers?.[i]);
          layer.nodes.forEach((node) => {
            missing(`${code}: architecture ${id}.nodes.${node.id}`, entry.nodes?.[node.id]);
          });
        });
        architecture.edges.forEach(([from, to, label]) => {
          // A bare [from, to] tuple carries no label to translate — nothing
          // falls back because there is nothing there, so it must never be
          // demanded. Only 3-element [from, to, label] edges are checked.
          if (label === undefined) return;
          const key = `${from}>${to}`;
          missing(`${code}: architecture ${id}.edges.${key}`, entry.edges?.[key]);
        });
      });
    }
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
