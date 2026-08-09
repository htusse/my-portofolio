import {
  projects,
  selectProjects,
  periodEnd,
  techIndex,
  canonicalTech,
} from './projects';

describe('periodEnd', () => {
  test('orders by the end of the period, not the start', () => {
    expect(periodEnd({ start: '2021-01', end: '2022-01' })).toBeGreaterThan(
      periodEnd({ start: '2020-08', end: '2020-09' })
    );
  });

  test('treats a bare year as late in that year', () => {
    expect(periodEnd({ start: '2024', end: '2024' })).toBeGreaterThan(
      periodEnd({ start: '2024-01', end: '2024-03' })
    );
    expect(periodEnd({ start: '2024', end: '2024' })).toBeLessThan(
      periodEnd({ start: '2025', end: '2025' })
    );
  });

  test('sorts ongoing work above everything finished', () => {
    expect(periodEnd({ start: '2025-01', end: 'present' })).toBeGreaterThan(
      periodEnd({ start: '2025-12', end: '2025-12' })
    );
  });

  test('does not throw on a record with no dates', () => {
    expect(periodEnd({})).toBe(0);
    expect(periodEnd()).toBe(0);
    expect(periodEnd({ end: 'sometime' })).toBe(0);
  });

  test('every project carries dates it can be sorted by', () => {
    projects.forEach((project) => {
      expect(`${project.id}: ${periodEnd(project) > 0}`).toBe(`${project.id}: true`);
    });
  });
});

describe('selectProjects', () => {
  test('hides featured work only while no filter is applied', () => {
    const unfiltered = selectProjects();
    expect(unfiltered.every((p) => !p.featured)).toBe(true);

    // Once the reader asks for something specific, featured work is fair game —
    // omitting the flagship project because it sits in the carousel above would
    // read as a bug.
    const searched = selectProjects({ query: 'secret sale' });
    expect(searched.some((p) => p.featured)).toBe(true);
  });

  test('combines category and stack as AND', () => {
    const web = selectProjects({ category: 'web' });
    expect(web.length).toBeGreaterThan(0);
    expect(web.every((p) => p.category === 'web')).toBe(true);

    const wordpress = selectProjects({ category: 'wordpress' });
    const both = selectProjects({ category: 'wordpress', techs: ['PHP'] });
    expect(both.length).toBeLessThanOrEqual(wordpress.length);
    expect(both.every((p) => p.category === 'wordpress')).toBe(true);
  });

  test('requires every selected technology, not any of them', () => {
    const react = selectProjects({ techs: ['React Native'] });
    const reactAndFirebase = selectProjects({ techs: ['React Native', 'Firebase'] });

    expect(react.length).toBeGreaterThan(0);
    expect(reactAndFirebase.length).toBeLessThanOrEqual(react.length);
    reactAndFirebase.forEach((project) => {
      const stack = project.technologies.join(' ').toLowerCase();
      expect(stack).toContain('react native');
      expect(stack).toContain('firebase');
    });
  });

  test('searches titles, types, descriptions and stack', () => {
    expect(selectProjects({ query: 'medusa' }).length).toBeGreaterThan(0);
    expect(selectProjects({ query: 'zzzznotathing' })).toHaveLength(0);
  });

  test('search is case-insensitive and ignores surrounding space', () => {
    const a = selectProjects({ query: '  MEDUSA ' });
    const b = selectProjects({ query: 'medusa' });
    expect(a.map((p) => p.title)).toEqual(b.map((p) => p.title));
  });

  test('sorts newest first by default, oldest first on request', () => {
    // Ordering is asserted as monotonic rather than as an exact mirror: several
    // projects share an end period, and a stable sort keeps tied items in the
    // same relative order in both directions.
    const newest = selectProjects({ category: 'all', query: 'a' }).map((p) => periodEnd(p));
    const oldest = selectProjects({ category: 'all', query: 'a', sort: 'oldest' }).map((p) =>
      periodEnd(p)
    );

    expect(newest.length).toBeGreaterThan(1);
    newest.forEach((value, i) => {
      if (i > 0) expect(value).toBeLessThanOrEqual(newest[i - 1]);
    });
    oldest.forEach((value, i) => {
      if (i > 0) expect(value).toBeGreaterThanOrEqual(oldest[i - 1]);
    });
  });

  test('sorts alphabetically on request', () => {
    const az = selectProjects({ sort: 'az' }).map((p) => p.title);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b)));
  });

  test('never mutates the source list', () => {
    const before = projects.map((p) => p.title);
    selectProjects({ sort: 'az' });
    selectProjects({ sort: 'oldest' });
    expect(projects.map((p) => p.title)).toEqual(before);
  });

  test('searches the list it is given, not the English one', () => {
    const translated = projects.map((p) =>
      p.id === 'vaya-x' ? { ...p, description: 'Application de covoiturage' } : p
    );
    const hits = selectProjects({ query: 'covoiturage' }, translated);
    expect(hits.map((p) => p.id)).toEqual(['vaya-x']);
  });

  test('still finds a project by its English text when reading translated', () => {
    const translated = projects.map((p) =>
      p.id === 'secret-sale' ? { ...p, description: 'Plateforme e-commerce' } : p
    );
    // Someone searching "medusa" is searching for the technology, which is
    // never translated, so it has to keep working in every language.
    expect(selectProjects({ query: 'medusa' }, translated).length).toBeGreaterThan(0);
  });

  test('sorts alphabetically using the given locale', () => {
    const az = selectProjects({ sort: 'az' }, projects, 'fr').map((p) => p.title);
    expect(az).toEqual([...az].sort((a, b) => a.localeCompare(b, 'fr')));
  });

  test('defaults to the English list when none is given', () => {
    expect(selectProjects({ query: 'medusa' }).length).toBeGreaterThan(0);
  });
});

describe('techIndex', () => {
  test('counts each technology once per project, most used first', () => {
    const index = techIndex();
    expect(index.length).toBeGreaterThan(0);

    const counts = index.map((entry) => entry.count);
    expect(counts).toEqual([...counts].sort((a, b) => b - a));

    index.forEach(({ name, count }) => {
      const actual = projects.filter((p) => p.technologies.includes(name)).length;
      expect(count).toBe(actual);
    });
  });

  test('every indexed technology selects at least one project', () => {
    techIndex().forEach(({ name }) => {
      expect(selectProjects({ techs: [name] }).length).toBeGreaterThan(0);
    });
  });
});

describe('canonicalTech', () => {
  test('maps alternative spellings onto the project stack name', () => {
    // Skills say "React.js"; projects say "React". A filter set from either
    // place has to be the same filter, or the stack picker will not show it as
    // selected.
    expect(canonicalTech('React.js')).toBe('React');
    expect(canonicalTech('Node.js')).toBe('Node.js');
  });

  test('does not collapse React Native into React', () => {
    expect(canonicalTech('React Native')).toBe('React Native');
    expect(selectProjects({ techs: ['React'] }).every((p) =>
      p.technologies.includes('React')
    )).toBe(true);
  });

  test('leaves unknown technologies untouched', () => {
    expect(canonicalTech('Nothing At All')).toBe('Nothing At All');
  });
});

describe('project ids', () => {
  test('every project has a kebab-case id', () => {
    projects.forEach((project) => {
      expect(typeof project.id).toBe('string');
      expect(project.id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    });
  });

  test('ids are unique', () => {
    const ids = projects.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
