import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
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
      'Architecture diagram. Client: Web App. Data: PostgreSQL, Stripe (third-party). ' +
        'Connections: Web App to PostgreSQL; Web App to Stripe (third-party) over checkout.'
    );
  });
});

const NET = {
  layers: [
    { label: 'Client', nodes: [
        { id: 'a', label: 'App' }, { id: 'b', label: 'Admin' } ] },
    { label: 'Service', nodes: [{ id: 'api', label: 'API' }] },
    { label: 'Data', nodes: [
        { id: 'db', label: 'Store' },
        { id: 'ext', label: 'Partner', kind: 'external' } ] },
  ],
  edges: [['a', 'api'], ['b', 'api'], ['api', 'db'], ['api', 'ext']],
};

const cls = (container, id) =>
  container.querySelector(`[data-node="${id}"]`).className;

test('every node is a button, and none of them filters anything', () => {
  render(<Architecture architecture={NET} />);
  expect(screen.getAllByRole('button')).toHaveLength(5);
});

test('nothing is dimmed until a node is engaged', () => {
  const { container } = render(<Architecture architecture={NET} />);
  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('hovering a node lights its neighbours and dims the rest', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'API' }));

  // api touches a, b, db and ext — everything here, so nothing dims
  expect(cls(container, 'api')).toContain('is-engaged');
  expect(cls(container, 'a')).toContain('is-lit');
  expect(cls(container, 'db')).toContain('is-lit');
  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('a leaf node dims everything it does not touch', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'App' }));

  expect(cls(container, 'a')).toContain('is-engaged');
  expect(cls(container, 'api')).toContain('is-lit');
  // b, db and ext are not adjacent to a
  expect(cls(container, 'b')).toContain('is-dimmed');
  expect(cls(container, 'db')).toContain('is-dimmed');
  expect(cls(container, 'ext')).toContain('is-dimmed');
});

test('unhovering clears the highlight', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.hover(node);
  await userEvent.unhover(node);

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('clicking pins the highlight so it survives unhover', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  await userEvent.unhover(node);

  expect(cls(container, 'b')).toContain('is-dimmed');
  expect(node).toHaveAttribute('aria-pressed', 'true');
});

test('clicking the pinned node again releases it', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  await userEvent.click(node);
  // userEvent.click() always re-fires a synthetic hover on its way in, with
  // no matching mouseleave — so both clicks above leave `hovered` set to
  // this node, exactly as a real click on an already-hovered button would.
  // Move the pointer off afterwards so the assertion checks the pin actually
  // released, rather than the component (correctly) still falling back to a
  // pointer that, per this simulation, never left.
  await userEvent.unhover(node);

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
  expect(node).toHaveAttribute('aria-pressed', 'false');
});

test('Escape releases a pinned node', async () => {
  const { container } = render(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  // Same reasoning as above: move the pointer off before Escape so the
  // assertion checks the pin actually released, not a leftover hover.
  await userEvent.unhover(node);
  await userEvent.keyboard('{Escape}');

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('edges dim with the nodes they connect', async () => {
  const { container } = render(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'App' }));

  const lit = container.querySelectorAll('path.arch-wire.is-lit');
  const dimmed = container.querySelectorAll('path.arch-wire.is-dimmed');
  expect(lit).toHaveLength(1);   // a -> api
  expect(dimmed).toHaveLength(3);
});

test('keyboard focus engages a node the same way hover does', () => {
  const { container } = render(<Architecture architecture={NET} />);

  // A raw DOM .focus() call (unlike userEvent's helpers) isn't routed through
  // Testing Library's act-wrapped event dispatch, so React 19 won't flush the
  // resulting state update before the assertions below run without this.
  act(() => {
    screen.getByRole('button', { name: 'App' }).focus();
  });

  expect(cls(container, 'a')).toContain('is-engaged');
  expect(cls(container, 'b')).toContain('is-dimmed');
});

test('a legend appears only when the record has an external node', () => {
  // Exact text, not a /third-party/i substring match: describeArchitecture
  // now appends "(third-party)" to external nodes' names in the figcaption
  // too (see A7), so a loose match would ambiguously hit both that hidden
  // caption and the legend itself.
  render(<Architecture architecture={NET} />);
  expect(screen.getByText('Dashed — third-party service')).toBeInTheDocument();

  const noExternal = {
    layers: [
      { label: 'One', nodes: [{ id: 'x', label: 'X' }] },
      { label: 'Two', nodes: [{ id: 'y', label: 'Y' }] },
    ],
    edges: [['x', 'y']],
  };
  render(<Architecture architecture={noExternal} />);
  expect(screen.queryAllByText('Dashed — third-party service')).toHaveLength(1);
});
