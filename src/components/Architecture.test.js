import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Architecture, { describeArchitecture } from './Architecture';

const RECORD = {
  layers: [
    { label: 'Client', nodes: [{ id: 'app', label: 'Web App', tech: 'React' }] },
    {
      label: 'Data',
      nodes: [
        { id: 'db', label: 'PostgreSQL', tech: 'PostgreSQL' },
        { id: 'pay', label: 'Stripe', kind: 'external' },
      ],
    },
  ],
  edges: [['app', 'db'], ['app', 'pay', 'checkout']],
};

test('a node carrying a tech is a button that reports the tech', async () => {
  const onSelectTech = jest.fn();
  render(<Architecture architecture={RECORD} onSelectTech={onSelectTech} />);

  await userEvent.click(screen.getByRole('button', { name: /web app/i }));
  expect(onSelectTech).toHaveBeenCalledWith('React');
});

test('a node with no tech is not interactive', () => {
  render(<Architecture architecture={RECORD} onSelectTech={jest.fn()} />);
  expect(screen.queryByRole('button', { name: /stripe/i })).not.toBeInTheDocument();
  expect(screen.getByText('Stripe')).toBeInTheDocument();
});

test('a node whose tech is filtered reads as pressed', () => {
  render(
    <Architecture architecture={RECORD} activeTechs={['React']} onSelectTech={jest.fn()} />
  );
  expect(screen.getByRole('button', { name: /web app/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
  expect(screen.getByRole('button', { name: /postgresql/i })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
});

test('layer captions and edge labels render', () => {
  render(<Architecture architecture={RECORD} onSelectTech={jest.fn()} />);
  expect(screen.getByText('Client')).toBeInTheDocument();
  expect(screen.getByText('Data')).toBeInTheDocument();
  expect(screen.getByText('checkout')).toBeInTheDocument();
});

test('the wires are hidden from assistive technology', () => {
  const { container } = render(
    <Architecture architecture={RECORD} onSelectTech={jest.fn()} />
  );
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
    const { container } = render(
      <Architecture architecture={record} onSelectTech={jest.fn()} />
    );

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
      <Architecture architecture={RECORD} onSelectTech={jest.fn()} />
      <Architecture architecture={RECORD} onSelectTech={jest.fn()} />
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
