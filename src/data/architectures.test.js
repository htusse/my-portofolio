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

  // The disclosure decision: diagrams describe roles, never products. `tech`
  // also surfaced the product name in a tooltip and in the accessibility tree,
  // so it goes entirely rather than being hidden.
  test('no node declares a tech', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        layer.nodes.forEach((node) => {
          expect(`${id}/${node.id}: ${'tech' in node ? 'HAS TECH' : 'clean'}`)
            .toBe(`${id}/${node.id}: clean`);
        });
      });
    });
  });

  // Curated rather than derived from `technologies`: that array holds generic
  // entries too ("Booking System", "Payment Integration"), and matching against
  // it would reject legitimate role labels.
  const PRODUCT_NAMES = [
    'Next.js', 'MedusaJS', 'Medusa', 'PostgreSQL', 'Postgres', 'Redis',
    'Meilisearch', 'Stripe', 'PayFast', 'SendGrid', 'Firebase', 'Firestore',
    'Strapi', 'Cognito', 'AWS', 'Howler', 'Expo', 'React', 'Angular',
    'Spring', 'MongoDB', 'MySQL', 'WordPress', 'PHP', 'Node.js', 'Express',
    'ngrok', 'Meta', 'WhatsApp', 'OpenAI', 'Google', 'Fabric', 'Material-UI',
    'jQuery', 'Docker', 'TypeScript', 'Tailwind', 'Shadcn', 'Sentry',
    'Payload', 'Cricut', 'Zoom',
  ];

  test('no label or layer caption names a product', () => {
    entries.forEach(([id, record]) => {
      record.layers.forEach((layer) => {
        const texts = [layer.label, ...layer.nodes.map((n) => n.label)];
        texts.forEach((text) => {
          const hit = PRODUCT_NAMES.find((name) =>
            text.toLowerCase().includes(name.toLowerCase())
          );
          expect(`${id}: "${text}" ${hit ? `NAMES ${hit}` : 'is generic'}`)
            .toBe(`${id}: "${text}" is generic`);
        });
      });
    });
  });

  // Edge labels are the one remaining place a product name could enter a
  // rendered diagram — they render on the wire just like node labels do.
  test('no edge label names a product', () => {
    entries.forEach(([id, record]) => {
      const edgeLabels = record.edges.map(([, , label]) => label).filter(Boolean);
      edgeLabels.forEach((text) => {
        const hit = PRODUCT_NAMES.find((name) =>
          text.toLowerCase().includes(name.toLowerCase())
        );
        expect(`${id}: "${text}" ${hit ? `NAMES ${hit}` : 'is generic'}`)
          .toBe(`${id}: "${text}" is generic`);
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
