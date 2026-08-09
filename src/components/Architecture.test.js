import { render, screen } from '@testing-library/react';
import Architecture, { describeArchitecture } from './Architecture';

const RECORD = {
  layers: [
    { label: 'Client', nodes: [{ id: 'app', label: 'Web App' }] },
    {
      label: 'Data',
      nodes: [
        { id: 'db', label: 'PostgreSQL' },
        { id: 'pay', label: 'Stripe', kind: 'external' },
      ],
    },
  ],
  edges: [['app', 'db'], ['app', 'pay', 'checkout']],
};

test('no node is interactive now that tech is gone', () => {
  render(<Architecture architecture={RECORD} />);
  expect(screen.queryAllByRole('button')).toHaveLength(0);
});

test('layer captions and edge labels render', () => {
  render(<Architecture architecture={RECORD} />);
  expect(screen.getByText('Client')).toBeInTheDocument();
  expect(screen.getByText('Data')).toBeInTheDocument();
  expect(screen.getByText('checkout')).toBeInTheDocument();
});

test('the wires are hidden from assistive technology', () => {
  const { container } = render(<Architecture architecture={RECORD} />);
  const svg = container.querySelector('svg');
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  // one path per edge, plus the arrowhead marker's own path
  expect(container.querySelectorAll('path.arch-wire')).toHaveLength(2);
});

test('two edges between the same pair render as two distinct wires', () => {
  // The length assertion alone can't catch a key collision: React still mounts
  // both siblings on initial render even when their keys collide, it just
  // logs a diagnostic. The console.error spy is the actual guard here.
  const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const record = {
      layers: [
        { label: 'Client', nodes: [{ id: 'app', label: 'App' }] },
        { label: 'Data', nodes: [{ id: 'db', label: 'DB' }] },
      ],
      edges: [['app', 'db'], ['app', 'db', 'async']],
    };
    const { container } = render(<Architecture architecture={record} />);

    expect(container.querySelectorAll('path.arch-wire')).toHaveLength(2);
    expect(consoleError).not.toHaveBeenCalledWith(
      expect.stringContaining('Encountered two children with the same key'),
      expect.anything()
    );
  } finally {
    consoleError.mockRestore();
  }
});

test('the marker id is unique per instance so two diagrams cannot collide', () => {
  const { container } = render(
    <>
      <Architecture architecture={RECORD} />
      <Architecture architecture={RECORD} />
    </>
  );
  const ids = [...container.querySelectorAll('marker')].map((m) => m.id);
  expect(new Set(ids).size).toBe(2);
  ids.forEach((id) => expect(id).not.toContain(':'));
});

describe('describeArchitecture', () => {
  test('spells out the layers and the connections', () => {
    expect(describeArchitecture(RECORD)).toBe(
      'Architecture diagram. Client: Web App. Data: PostgreSQL, Stripe. ' +
        'Connections: Web App to PostgreSQL; Web App to Stripe over checkout.'
    );
  });
});
