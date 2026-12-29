import { render, screen, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Architecture, {
  describeArchitecture,
  clampScale,
  fitScale,
  architectureStats,
  connectionsOf,
} from './Architecture';
import { architectureLayout } from '../architectureLayout';
import { translate } from '../i18n/translate';
import { I18nProvider } from '../i18n';

// describeArchitecture takes `t` as a parameter (it's a module-level pure
// function with no hook access). Binding straight to `translate` against the
// real English catalog — not a stub that echoes keys — is what makes the
// assertion below a check against the real sentence a reader sees.
const t = (key, vars) => translate(null, key, vars, 'en');

// The component itself now calls useT() (for the node title, the legend and
// the accessible caption), which throws outside an I18nProvider. None of
// these tests care about language switching, so a single English provider
// around each render is enough.
const renderArch = (children) => render(<I18nProvider>{children}</I18nProvider>);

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
  renderArch(<Architecture architecture={RECORD} />);
  expect(screen.getByText('Client')).toBeInTheDocument();
  expect(screen.getByText('Data')).toBeInTheDocument();
  expect(screen.getByText('checkout')).toBeInTheDocument();
});

test('the wires are hidden from assistive technology', () => {
  const { container } = renderArch(<Architecture architecture={RECORD} />);
  const svg = container.querySelector('svg');
  expect(svg).toHaveAttribute('aria-hidden', 'true');
  // one path per edge, plus the arrowhead marker's own path
  expect(container.querySelectorAll('path.arch-wire')).toHaveLength(2);
});

test('two edges between the same pair render as two distinct wires', () => {
  // The length assertion alone can't catch a key collision: React still mounts
  // both siblings on initial render even when their keys collide, it just
  // logs a diagnostic. The console.error spy is the actual guard here.
  const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const record = {
      layers: [
        { label: 'Client', nodes: [{ id: 'app', label: 'App' }] },
        { label: 'Data', nodes: [{ id: 'db', label: 'DB' }] },
      ],
      edges: [['app', 'db'], ['app', 'db', 'async']],
    };
    const { container } = renderArch(<Architecture architecture={record} />);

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
  const { container } = renderArch(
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
    expect(describeArchitecture(RECORD, t)).toBe(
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
  renderArch(<Architecture architecture={NET} />);
  expect(screen.getAllByRole('button')).toHaveLength(5);
});

test('nothing is dimmed until a node is engaged', () => {
  const { container } = renderArch(<Architecture architecture={NET} />);
  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('hovering a node lights its neighbours and dims the rest', async () => {
  const { container } = renderArch(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'API' }));

  // api touches a, b, db and ext — everything here, so nothing dims
  expect(cls(container, 'api')).toContain('is-engaged');
  expect(cls(container, 'a')).toContain('is-lit');
  expect(cls(container, 'db')).toContain('is-lit');
  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('a leaf node dims everything it does not touch', async () => {
  const { container } = renderArch(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'App' }));

  expect(cls(container, 'a')).toContain('is-engaged');
  expect(cls(container, 'api')).toContain('is-lit');
  // b, db and ext are not adjacent to a
  expect(cls(container, 'b')).toContain('is-dimmed');
  expect(cls(container, 'db')).toContain('is-dimmed');
  expect(cls(container, 'ext')).toContain('is-dimmed');
});

test('unhovering clears the highlight', async () => {
  const { container } = renderArch(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.hover(node);
  await userEvent.unhover(node);

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('clicking pins the highlight so it survives unhover', async () => {
  const { container } = renderArch(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  await userEvent.unhover(node);

  expect(cls(container, 'b')).toContain('is-dimmed');
  expect(node).toHaveAttribute('aria-pressed', 'true');
});

test('clicking the pinned node again releases it', async () => {
  const { container } = renderArch(<Architecture architecture={NET} />);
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
  const { container } = renderArch(<Architecture architecture={NET} />);
  const node = screen.getByRole('button', { name: 'App' });

  await userEvent.click(node);
  // Same reasoning as above: move the pointer off before Escape so the
  // assertion checks the pin actually released, not a leftover hover.
  await userEvent.unhover(node);
  await userEvent.keyboard('{Escape}');

  expect(container.querySelectorAll('.is-dimmed')).toHaveLength(0);
});

test('edges dim with the nodes they connect', async () => {
  const { container } = renderArch(<Architecture architecture={NET} />);

  await userEvent.hover(screen.getByRole('button', { name: 'App' }));

  const lit = container.querySelectorAll('path.arch-wire.is-lit');
  const dimmed = container.querySelectorAll('path.arch-wire.is-dimmed');
  expect(lit).toHaveLength(1);   // a -> api
  expect(dimmed).toHaveLength(3);
});

test('keyboard focus engages a node the same way hover does', () => {
  const { container } = renderArch(<Architecture architecture={NET} />);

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
  renderArch(<Architecture architecture={NET} />);
  expect(screen.getByText('Dashed line: third-party service')).toBeInTheDocument();

  const noExternal = {
    layers: [
      { label: 'One', nodes: [{ id: 'x', label: 'X' }] },
      { label: 'Two', nodes: [{ id: 'y', label: 'Y' }] },
    ],
    edges: [['x', 'y']],
  };
  renderArch(<Architecture architecture={noExternal} />);
  expect(screen.queryAllByText('Dashed line: third-party service')).toHaveLength(1);
});

describe('clampScale', () => {
  test('floors below the legibility limit', () => {
    expect(clampScale(0.3)).toBe(0.6);
  });

  test('ceils above the cartoonish limit', () => {
    expect(clampScale(5)).toBe(1.4);
  });

  test('passes a value already inside the range straight through', () => {
    expect(clampScale(1.1)).toBe(1.1);
  });

  test('the boundaries themselves are untouched', () => {
    expect(clampScale(0.6)).toBe(0.6);
    expect(clampScale(1.4)).toBe(1.4);
  });
});

describe('fitScale', () => {
  test('picks the smaller of the two axis ratios', () => {
    // width ratio 2, height ratio 1.1 -> the height axis is the constraint
    expect(fitScale(1000, 220, 500, 200)).toBeCloseTo(1.1);
  });

  test('clamps a huge frame relative to a tiny diagram to the ceiling', () => {
    expect(fitScale(2000, 2000, 100, 100)).toBe(1.4);
  });

  test('clamps a tiny frame relative to a huge diagram to the floor', () => {
    expect(fitScale(100, 100, 2000, 2000)).toBe(0.6);
  });

  test('falls back to 1 when any dimension is unmeasured (jsdom before layout, or no frame at all)', () => {
    expect(fitScale(0, 0, 500, 500)).toBe(1);
    expect(fitScale(500, 500, 0, 0)).toBe(1);
  });
});

describe('scale-to-fit rendering', () => {
  afterEach(() => {
    delete global.ResizeObserver;
    vi.restoreAllMocks();
  });

  test('renders at scale 1 when no ResizeObserver exists (jsdom, no polyfill)', () => {
    const { container } = renderArch(<Architecture architecture={RECORD} />);
    const stage = container.querySelector('.arch-stage');
    expect(stage.style.transform).toContain('scale(1)');
  });

  test('renders at scale 1 when rendered with no .arch-frame ancestor to measure', () => {
    global.ResizeObserver = class {
      observe() {}
      disconnect() {}
    };
    const { container } = renderArch(<Architecture architecture={RECORD} />);
    expect(container.querySelector('.arch-stage').style.transform).toContain('scale(1)');
  });

  test('scales the wrapper box to the clamped fit factor once a frame is measured', () => {
    const { width, height } = architectureLayout(RECORD);

    class FakeResizeObserver {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        this.callback();
      }
      disconnect() {}
    }
    global.ResizeObserver = FakeResizeObserver;

    // A frame reported as far larger than the diagram forces the 1.4 ceiling
    // — the diagram fills it rather than floating in dead space.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 4000,
      height: 4000,
    });

    const { container } = renderArch(
      <div className="arch-frame">
        <Architecture architecture={RECORD} />
      </div>
    );

    const box = container.querySelector('.arch-scale-box');
    expect(parseFloat(box.style.width)).toBeCloseTo(width * 1.4);
    expect(parseFloat(box.style.height)).toBeCloseTo(height * 1.4);
    expect(container.querySelector('.arch-stage').style.transform).toContain('scale(1.4)');
  });

  test('the scaled wrapper is still sized to overflow at the 0.6 floor, so the frame can scroll to it', () => {
    const { width, height } = architectureLayout(RECORD);

    class FakeResizeObserver {
      constructor(callback) {
        this.callback = callback;
      }
      observe() {
        this.callback();
      }
      disconnect() {}
    }
    global.ResizeObserver = FakeResizeObserver;

    // A frame reported as far smaller than the diagram forces the 0.6
    // floor — the diagram still overflows the frame at that floor, and the
    // wrapper must be sized to the (still oversized) scaled dimensions for
    // the frame's overflow:auto to have something correctly-sized to scroll.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 10,
      height: 10,
    });

    const { container } = renderArch(
      <div className="arch-frame">
        <Architecture architecture={RECORD} />
      </div>
    );

    const box = container.querySelector('.arch-scale-box');
    expect(parseFloat(box.style.width)).toBeCloseTo(width * 0.6);
    expect(parseFloat(box.style.height)).toBeCloseTo(height * 0.6);
    // Still bigger than the 10x10 frame that was measured, i.e. genuinely
    // overflowing and in need of the scrolling the wrapper's real size buys.
    expect(width * 0.6).toBeGreaterThan(10);
    expect(height * 0.6).toBeGreaterThan(10);
  });
});

describe('project view additions', () => {
  test('architectureStats counts layers, parts, links and third parties', () => {
    expect(architectureStats(RECORD)).toEqual({ layers: 2, parts: 3, links: 2, external: 1 });
  });

  test('connectionsOf splits a part\'s edges by direction', () => {
    const { edges } = architectureLayout(RECORD);
    const app = connectionsOf('app', edges);
    expect(app.incoming).toHaveLength(0);
    expect(app.outgoing.map((edge) => edge.to)).toEqual(['db', 'pay']);
    expect(connectionsOf('pay', edges).incoming.map((edge) => edge.from)).toEqual(['app']);
  });

  test('the figures strip shows the counts', () => {
    const { container } = renderArch(<Architecture architecture={RECORD} />);
    const values = [...container.querySelectorAll('.arch-stat-value')].map((el) => el.textContent);
    expect(values).toEqual(['2', '3', '2', '1']);
  });

  test('the inspector starts with a hint and fills in for a pinned part', async () => {
    const { container } = renderArch(<Architecture architecture={RECORD} />);
    const inspector = container.querySelector('.arch-inspector');
    expect(inspector).toHaveTextContent(/hover or click a part/i);

    await userEvent.click(container.querySelector('[data-node="app"]'));
    expect(inspector).toHaveTextContent('Web App');
    expect(inspector).toHaveTextContent(/sends to/i);
    expect(inspector).toHaveTextContent('Stripe (checkout)');
    expect(inspector).not.toHaveTextContent(/receives from/i);
  });

  test('compact mode draws lanes instead of the scaled drawing', async () => {
    const { container } = renderArch(<Architecture architecture={RECORD} compact />);
    expect(container.querySelector('.arch-scale-box')).toBeNull();
    expect(container.querySelectorAll('.arch-lane')).toHaveLength(2);
    expect(container.querySelector('.arch-lane-via')).toHaveTextContent('checkout');

    const chip = container.querySelector('.arch-chip[data-node="db"]');
    await userEvent.click(chip);
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('.arch-chip[data-node="pay"]')).toHaveClass('is-dimmed');
    expect(container.querySelector('.arch-inspector')).toHaveTextContent(/receives from/i);
  });
});
