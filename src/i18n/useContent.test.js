import { mergeContent } from './useContent';
import { projects as englishProjects } from '../data/projects';
import { workflows as englishWorkflows } from '../data/workflows';
import { architectures as englishArchitectures } from '../data/architectures';

const dict = {
  projects: {
    'vaya-x': {
      title: 'Vaya X — Covoiturage',
      description: 'Une application de covoiturage.',
      benefits: ['Un', 'Deux'],
    },
  },
  skills: { frontend: 'Interface' },
  themes: { savanna: { label: 'Savane', hint: 'Encre sur sable chaud' } },
};

describe('mergeContent', () => {
  test('returns the English content untouched when there is no overlay', () => {
    const merged = mergeContent(null);
    expect(merged.projects).toEqual(englishProjects);
    // `selectProjects` distinguishes translated from untranslated projects by
    // reference identity against the English array, so this must be the exact
    // same array, not merely an equal one.
    expect(merged.projects).toBe(englishProjects);
  });

  test('replaces a translated field', () => {
    const vaya = mergeContent(dict).projects.find((p) => p.id === 'vaya-x');
    expect(vaya.description).toBe('Une application de covoiturage.');
    expect(vaya.title).toBe('Vaya X — Covoiturage');
  });

  test('falls through to English field by field', () => {
    const vaya = mergeContent(dict).projects.find((p) => p.id === 'vaya-x');
    const english = englishProjects.find((p) => p.id === 'vaya-x');
    // `type` was not translated, so the English survives rather than blanking.
    expect(vaya.type).toBe(english.type);
  });

  test('leaves untranslated projects entirely alone', () => {
    const merged = mergeContent(dict).projects.find((p) => p.id === 'secret-sale');
    const english = englishProjects.find((p) => p.id === 'secret-sale');
    expect(merged).toEqual(english);
    // The critical invariant: `selectProjects` tells "translated" from
    // "untranslated" apart via `english !== project` reference identity. A
    // fresh copy here — even a value-equal one — would silently defeat that
    // check and duplicate English text into the search corpus.
    expect(merged).toBe(english);
  });

  test('never touches structural fields', () => {
    const vaya = mergeContent(dict).projects.find((p) => p.id === 'vaya-x');
    const english = englishProjects.find((p) => p.id === 'vaya-x');
    expect(vaya.technologies).toEqual(english.technologies);
    expect(vaya.images).toEqual(english.images);
    expect(vaya.links).toEqual(english.links);
    expect(vaya.category).toBe(english.category);
    expect(vaya.end).toBe(english.end);
  });

  test('an empty translated string falls back rather than blanking', () => {
    const merged = mergeContent({ projects: { 'vaya-x': { description: '  ' } } });
    const vaya = merged.projects.find((p) => p.id === 'vaya-x');
    const english = englishProjects.find((p) => p.id === 'vaya-x');
    expect(vaya.description).toBe(english.description);
  });

  test('translates skill group names but not the skills themselves', () => {
    const merged = mergeContent(dict);
    const frontend = merged.skillCategories.find((c) => c.id === 'frontend');
    expect(frontend.name).toBe('Interface');
    expect(frontend.skills[0].name).toBe('React.js');
  });

  test('translates theme labels and hints, never ids or swatches', () => {
    const savanna = mergeContent(dict).themes.find((t) => t.id === 'savanna');
    expect(savanna.label).toBe('Savane');
    expect(savanna.hint).toBe('Encre sur sable chaud');
    expect(savanna.id).toBe('savanna');
    expect(savanna.swatch).toEqual(['#f4e9d8', '#a8431f', '#2a1d14']);
  });

  test('ignores a key that matches no record', () => {
    expect(() => mergeContent({ projects: { 'no-such-project': { title: 'x' } } })).not.toThrow();
    expect(mergeContent({ projects: { 'no-such-project': { title: 'x' } } }).projects)
      .toHaveLength(englishProjects.length);
  });

  // --- mergeWorkflow, exercised against the real job-board-aggregator record ---

  test('mergeWorkflow: translates name/type/cadence/problem field by field', () => {
    const overlay = {
      workflows: {
        'job-board-aggregator': {
          name: 'Agrégateur d’offres → Digest email',
          cadence: 'Quotidien · 08:00',
          // type and problem deliberately left untranslated.
        },
      },
    };
    const merged = mergeContent(overlay).workflows.find((w) => w.id === 'job-board-aggregator');
    const english = englishWorkflows.find((w) => w.id === 'job-board-aggregator');

    expect(merged.name).toBe('Agrégateur d’offres → Digest email');
    expect(merged.cadence).toBe('Quotidien · 08:00');
    expect(merged.type).toBe(english.type);
    expect(merged.problem).toBe(english.problem);
  });

  test('mergeWorkflow: a stage’s label and detail fall back independently', () => {
    const overlay = {
      workflows: {
        'job-board-aggregator': {
          stages: [
            undefined, // stage 0: no overlay at all
            { detail: 'Collecte en parallèle depuis huit sources.' }, // stage 1: only detail translated
          ],
        },
      },
    };
    const merged = mergeContent(overlay).workflows.find((w) => w.id === 'job-board-aggregator');
    const english = englishWorkflows.find((w) => w.id === 'job-board-aggregator');

    expect(merged.stages[0]).toEqual(english.stages[0]);
    expect(merged.stages[1].detail).toBe('Collecte en parallèle depuis huit sources.');
    // The label was not supplied for stage 1, so it must still be the English one.
    expect(merged.stages[1].label).toBe(english.stages[1].label);
  });

  test('mergeWorkflow: a fact’s key and value fall back independently', () => {
    const overlay = {
      workflows: {
        'job-board-aggregator': {
          facts: [
            { value: 'Cron — quotidien 08:00' }, // fact 0: only value translated
          ],
        },
      },
    };
    const merged = mergeContent(overlay).workflows.find((w) => w.id === 'job-board-aggregator');
    const english = englishWorkflows.find((w) => w.id === 'job-board-aggregator');

    expect(merged.facts[0].value).toBe('Cron — quotidien 08:00');
    // The key was not supplied for fact 0, so it must still be the English one.
    expect(merged.facts[0].key).toBe(english.facts[0].key);
    // Fact 1 has no overlay entry at all — untouched.
    expect(merged.facts[1]).toEqual(english.facts[1]);
  });

  test('mergeWorkflow: an overlay shorter than the base stages array does not crash', () => {
    const overlay = {
      workflows: {
        'job-board-aggregator': {
          stages: [{ label: 'Déclenchement' }], // only stage 0 supplied; English has 6
        },
      },
    };
    const english = englishWorkflows.find((w) => w.id === 'job-board-aggregator');

    let merged;
    expect(() => {
      merged = mergeContent(overlay).workflows.find((w) => w.id === 'job-board-aggregator');
    }).not.toThrow();

    expect(merged.stages).toHaveLength(english.stages.length);
    expect(merged.stages[0].label).toBe('Déclenchement');
    expect(merged.stages[0].detail).toBe(english.stages[0].detail);
    // Stages the shorter overlay never reached stay exactly the English originals.
    for (let i = 1; i < english.stages.length; i += 1) {
      expect(merged.stages[i]).toEqual(english.stages[i]);
    }
  });

  test('mergeWorkflow: an overlay with no stages or facts leaves both as the English arrays', () => {
    const overlay = { workflows: { 'job-board-aggregator': { name: 'Agrégateur' } } };
    const merged = mergeContent(overlay).workflows.find((w) => w.id === 'job-board-aggregator');
    const english = englishWorkflows.find((w) => w.id === 'job-board-aggregator');

    expect(merged.stages).toEqual(english.stages);
    expect(merged.facts).toEqual(english.facts);
  });

  // --- mergeArchitecture, exercised against the real secret-sale record ---

  test('mergeArchitecture: translates a layer label, leaves other layers English', () => {
    const overlay = {
      architectures: {
        'secret-sale': {
          layers: ['Client (fr)'], // only layer 0
        },
      },
    };
    const merged = mergeContent(overlay).architectures['secret-sale'];
    const english = englishArchitectures['secret-sale'];

    expect(merged.layers[0].label).toBe('Client (fr)');
    expect(merged.layers[1].label).toBe(english.layers[1].label);
    expect(merged.layers[2].label).toBe(english.layers[2].label);
  });

  test('mergeArchitecture: translates a node label by id, leaves other nodes English', () => {
    const overlay = {
      architectures: {
        'secret-sale': {
          nodes: { store: 'Vitrine' }, // only the "store" node, matched by id
        },
      },
    };
    const merged = mergeContent(overlay).architectures['secret-sale'];
    const english = englishArchitectures['secret-sale'];
    const nodeById = (arch, id) => arch.layers.flatMap((l) => l.nodes).find((n) => n.id === id);

    expect(nodeById(merged, 'store').label).toBe('Vitrine');
    expect(nodeById(merged, 'pos').label).toBe(nodeById(english, 'pos').label);
    expect(nodeById(merged, 'camp').label).toBe(nodeById(english, 'camp').label);
  });

  test('mergeArchitecture: an edge with no label is left exactly as-is', () => {
    const overlay = {
      architectures: {
        'secret-sale': {
          // "store>api" carries no label in English — a translation offered for
          // it must be ignored, not turned into a three-element edge.
          edges: { 'store>api': 'anything' },
        },
      },
    };
    const merged = mergeContent(overlay).architectures['secret-sale'];
    const english = englishArchitectures['secret-sale'];
    const edgeIn = (arch) => arch.edges.find(([from, to]) => from === 'store' && to === 'api');

    expect(edgeIn(merged)).toEqual(['store', 'api']);
    expect(edgeIn(merged)).toHaveLength(2);
    // Untouched entirely — the same array instance as the English original.
    expect(edgeIn(merged)).toBe(edgeIn(english));
  });

  test('mergeArchitecture: a labelled edge translates via the "from>to" key; edges the overlay does not name keep the English label', () => {
    const overlay = {
      architectures: {
        'secret-sale': {
          // Confirms the exact key format mergeArchitecture reads: `${from}>${to}`.
          edges: { 'api>meili': 'index de recherche' },
        },
      },
    };
    const merged = mergeContent(overlay).architectures['secret-sale'];
    const english = englishArchitectures['secret-sale'];
    const edgeIn = (arch, from, to) => arch.edges.find(([f, t]) => f === from && t === to);

    expect(edgeIn(merged, 'api', 'meili')).toEqual(['api', 'meili', 'index de recherche']);
    // "api>pay" was not named in the overlay, so its English label survives.
    expect(edgeIn(merged, 'api', 'pay')).toEqual(edgeIn(english, 'api', 'pay'));
  });
});
