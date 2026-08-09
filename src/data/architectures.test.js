import { projects } from './projects';
import { architectures, architectureFor } from './architectures';
import { GEOMETRY } from '../architectureLayout';

const entries = Object.entries(architectures);
const projectsById = new Map(projects.map((p) => [p.id, p]));

describe('architecture records', () => {
  test('there is at least one', () => {
    expect(entries.length).toBeGreaterThan(0);
  });

  test('every key names a real project', () => {
    entries.forEach(([id]) => {
      expect(projectsById.has(id)).toBe(true);
    });
  });

  test('node ids are unique within a record', () => {
    entries.forEach(([id, record]) => {
      const ids = record.layers.flatMap((layer) => layer.nodes.map((node) => node.id));
      expect(`${id}: ${new Set(ids).size}`).toBe(`${id}: ${ids.length}`);
    });
  });

  test('every edge endpoint resolves to a node', () => {
    entries.forEach(([id, record]) => {
      const known = new Set(record.layers.flatMap((l) => l.nodes.map((node) => node.id)));
      record.edges.forEach(([from, to]) => {
        expect(`${id}: ${from}`).toBe(`${id}: ${known.has(from) ? from : 'MISSING'}`);
        expect(`${id}: ${to}`).toBe(`${id}: ${known.has(to) ? to : 'MISSING'}`);
      });
    });
  });

  // The geometric rule that makes crossings impossible: an edge skipping a
  // layer would run its horizontal segment through the row in between.
  test('edges only join adjacent layers', () => {
    entries.forEach(([id, record]) => {
      const layerOf = new Map();
      record.layers.forEach((layer, index) => {
        layer.nodes.forEach((node) => layerOf.set(node.id, index));
      });
      record.edges.forEach(([from, to]) => {
        expect(`${id} ${from}->${to}: ${layerOf.get(to) - layerOf.get(from)}`)
          .toBe(`${id} ${from}->${to}: 1`);
      });
    });
  });

  test('no node is left unconnected', () => {
    entries.forEach(([id, record]) => {
      const touched = new Set(record.edges.flatMap(([from, to]) => [from, to]));
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          expect(`${id}: ${node.id} ${touched.has(node.id) ? 'connected' : 'orphaned'}`)
            .toBe(`${id}: ${node.id} connected`);
        });
      });
    });
  });

  test('no layer exceeds the width the modal can show', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        expect(`${id}/${layer.label}: ${layer.nodes.length}`)
          .toBe(`${id}/${layer.label}: ${Math.min(layer.nodes.length, GEOMETRY.MAX_PER_LAYER)}`);
      });
    });
  });

  test('labels stay short enough to fit a node box', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          expect(`${id}/${node.id}: ${node.label.length <= GEOMETRY.MAX_LABEL}`)
            .toBe(`${id}/${node.id}: true`);
        });
      });
    });
  });

  // The assertion that stops hand-authored records rotting as stacks are edited.
  test('every node tech appears verbatim in that project stack', () => {
    entries.forEach(([id, record]) => {
      const stack = projectsById.get(id).technologies;
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          if (!node.tech) return;
          expect(`${id}/${node.id}: ${node.tech}`)
            .toBe(`${id}/${node.id}: ${stack.includes(node.tech) ? node.tech : `NOT IN STACK (${stack.join(', ')})`}`);
        });
      });
    });
  });

  test('external is the only non-default node kind', () => {
    entries.forEach(([, record]) => {
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          if (node.kind) expect(node.kind).toBe('external');
        });
      });
    });
  });
});

describe('architectureFor', () => {
  test('returns the record for a project that has one', () => {
    expect(architectureFor('secret-sale')).toBe(architectures['secret-sale']);
  });

  test('returns undefined for a project that does not', () => {
    expect(architectureFor('esorpa')).toBeUndefined();
    expect(architectureFor('nothing-at-all')).toBeUndefined();
  });
});
