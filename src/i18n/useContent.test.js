import { mergeContent } from './useContent';
import { projects as englishProjects } from '../data/projects';

const dict = {
  projects: {
    'vaya-x': {
      title: 'Vaya X — Covoiturage',
      description: 'Une application de covoiturage.',
      benefits: ['Un', 'Deux'],
    },
  },
  skills: { frontend: 'Interface' },
  themes: { paper: { label: 'Papier', hint: 'Encre sur papier chaud' } },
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
    const paper = mergeContent(dict).themes.find((t) => t.id === 'paper');
    expect(paper.label).toBe('Papier');
    expect(paper.hint).toBe('Encre sur papier chaud');
    expect(paper.id).toBe('paper');
    expect(paper.swatch).toEqual(['#fbfaf7', '#0e6e4e', '#12140f']);
  });

  test('ignores a key that matches no record', () => {
    expect(() => mergeContent({ projects: { 'no-such-project': { title: 'x' } } })).not.toThrow();
    expect(mergeContent({ projects: { 'no-such-project': { title: 'x' } } }).projects)
      .toHaveLength(englishProjects.length);
  });
});
