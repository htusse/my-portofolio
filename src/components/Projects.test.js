import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { projects, selectProjects } from '../data/projects';
import { architectureFor } from '../data/architectures';

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

// The landing grid shows six cards; the rest sit behind "See all".
const showAll = async () => {
  const more = screen.queryByRole('button', { name: /see all \d+ projects/i });
  if (more) await userEvent.click(more);
};

const openModalFor = async (name) => {
  await showAll();
  await userEvent.click(screen.getAllByRole('button', { name: new RegExp(`view details for ${name}`, 'i') })[0]);
  return screen.getByRole('dialog');
};

test('a project with an architecture offers the toggle, opening on screenshots', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');

  // Plain buttons, not tabs: the strip never implemented the roving-tabindex
  // and tabpanel pairing the tablist/tab roles promise, so it doesn't claim
  // them (see A2).
  const shots = within(modal).getByRole('button', { name: /screenshots/i });
  const arch = within(modal).getByRole('button', { name: /architecture/i });

  expect(shots).toHaveAttribute('aria-pressed', 'true');
  expect(arch).toHaveAttribute('aria-pressed', 'false');
});

test('the toggle swaps the stage for the diagram', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');

  await userEvent.click(within(modal).getByRole('button', { name: /architecture/i }));

  // Exact match: "Commerce API" also appears inside the figure's longer
  // accessible-description sentence, which a substring/regex match would
  // ambiguously match too.
  expect(within(modal).getByText('Commerce API')).toBeInTheDocument();
  expect(within(modal).queryByRole('button', { name: /next image/i })).not.toBeInTheDocument();
});

test('a project without an architecture shows no toggle at all', async () => {
  render(<App />);
  const modal = await openModalFor('Esorpa Inc — Corporate website');
  expect(modal.querySelector('.media-tabs')).not.toBeInTheDocument();
});

test('arrow keys do not change the image while the diagram is showing', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('button', { name: /architecture/i }));

  await userEvent.keyboard('{ArrowRight}');

  // still on the diagram, and nothing threw trying to advance a hidden carousel
  // Exact match: "Commerce API" also appears inside the figure's longer
  // accessible-description sentence, which a substring/regex match would
  // ambiguously match too.
  expect(within(modal).getByText('Commerce API')).toBeInTheDocument();
});

test('arrow keys still advance images on the Screenshots tab', async () => {
  // Regression guard for A6: Task 5 added `if (activeTab !== "shots") return;`
  // to the modal's keydown handler, but nothing asserted the positive case —
  // inverting that condition still passed the whole suite. Comic Con Africa
  // carries eleven images, so a single ArrowRight has somewhere real to go.
  render(<App />);
  // The search field belongs to the full catalogue, behind "See all".
  await showAll();
  await userEvent.type(screen.getByLabelText('Search projects'), 'Comic Con Africa');
  const modal = await openModalFor('Comic Con Africa');

  // The drawn cover leads; the first arrow press moves onto screenshot 1.
  await userEvent.keyboard('{ArrowRight}');
  expect(
    within(modal).getByRole('img', { name: /comic con africa — 1 of 11/i })
  ).toBeInTheDocument();

  await userEvent.keyboard('{ArrowRight}');

  expect(
    within(modal).getByRole('img', { name: /comic con africa — 2 of 11/i })
  ).toBeInTheDocument();
});

test('reopening a project starts on screenshots again', async () => {
  render(<App />);
  let modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('button', { name: /architecture/i }));
  await userEvent.click(within(modal).getByRole('button', { name: /^close$/i }));

  modal = await openModalFor('Secret Sale');
  expect(within(modal).getByRole('button', { name: /screenshots/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

test('every card whose project has a diagram carries the marker', async () => {
  render(<App />);
  await showAll();

  // The unfiltered grid leaves out the one project in the featured spread, so
  // the grid's share of the count excludes it — but the spread carries its own
  // marker (A4).
  const gridCount = selectProjects().filter((p) => architectureFor(p.id)).length;
  const shownFeatured = projects.filter((p) => p.featured)[0];
  const expected = gridCount + (architectureFor(shownFeatured.id) ? 1 : 0);

  expect(expected).toBeGreaterThan(gridCount);
  expect(screen.getAllByText(/^architecture$/i)).toHaveLength(expected);
});

test('the featured spread marks a featured project that has a diagram', () => {
  // Dedicated regression test for A4: the grid's card-type marker was mirrored
  // onto the featured spread's exact analogue, featured-type, which had been
  // left without it — so the three most prominent projects with diagrams
  // (secret-sale, rectron-summit, comic-con-africa) showed no marker on the
  // landing view, where the unfiltered grid hides featured work entirely.
  render(<App />);

  const shownFeatured = projects.filter((p) => p.featured)[0];
  expect(architectureFor(shownFeatured.id)).toBeDefined();

  const featuredCard = screen
    .getByRole('button', { name: new RegExp(`view details for ${shownFeatured.title}`, 'i') })
    .closest('.featured-spread');
  expect(within(featuredCard).getByText(/^architecture$/i)).toBeInTheDocument();
});

test('a card whose project has no diagram carries no marker', async () => {
  render(<App />);
  await showAll();

  const esorpa = projects.find((p) => p.id === 'esorpa');
  expect(architectureFor(esorpa.id)).toBeUndefined();

  const card = screen
    .getByRole('button', { name: `View details for ${esorpa.title}` })
    .closest('.project-card');
  expect(within(card).queryByText(/^architecture$/i)).not.toBeInTheDocument();
});

test('Escape releases a pinned diagram node before it closes the modal', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('button', { name: /architecture/i }));

  // Pin a node — Architecture's own Escape handler only exists while
  // something is pinned, and that handler is the thing under test here: the
  // modal has its own document-level Escape listener that closes it, and
  // without Architecture stopping propagation in the capture phase, this
  // first Escape would close the modal instead of just releasing the pin.
  await userEvent.click(within(modal).getByRole('button', { name: 'Commerce API' }));
  expect(within(modal).getByRole('button', { name: 'Commerce API' })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  await userEvent.keyboard('{Escape}');

  // The pin released...
  expect(within(modal).getByRole('button', { name: 'Commerce API' })).toHaveAttribute(
    'aria-pressed',
    'false'
  );
  // ...and the modal is still open — the modal's own handler never saw this
  // keypress.
  expect(screen.getByRole('dialog')).toBeInTheDocument();

  // Nothing is pinned now, so Architecture has no listener at all: this
  // second Escape reaches the modal's own handler unopposed, same as always.
  await userEvent.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});

test('the palette can open a project straight onto its diagram', async () => {
  render(<App />);

  await userEvent.keyboard('{Meta>}k{/Meta}');
  // The palette input is labelled, not a combobox.
  await userEvent.type(
    screen.getByLabelText(/search projects, workflows, technologies/i),
    'Architecture'
  );
  await userEvent.keyboard('{Enter}');

  // Addressed by name: the palette is also a dialog.
  const modal = await screen.findByRole('dialog', {
    name: 'Secret Sale — E-commerce platform',
  });
  expect(within(modal).getByRole('button', { name: /architecture/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

test('reselecting the palette Architecture entry for an already-open project still lands on the diagram', async () => {
  // Regression guard for A3. The tab used to live in two places — SiteContext's
  // projectTab and a local mediaTab mirrored from it by an effect. The in-modal
  // toggle only ever wrote the local copy, so switching tabs by hand (rather
  // than through openProject) could leave context's projectTab already at
  // "arch" while the modal displayed Screenshots. A second palette selection
  // of the same project's Architecture entry then called setSelectedProject
  // with the same reference and setProjectTab with a value already "arch" —
  // both bailed as no-ops, the sync effect never ran, and the modal stayed on
  // Screenshots. Driving the tab from context alone (this fix) removes the
  // second source of truth entirely.
  render(<App />);
  let modal = await openModalFor('Secret Sale');

  await userEvent.keyboard('{Meta>}k{/Meta}');
  await userEvent.type(
    screen.getByLabelText(/search projects, workflows, technologies/i),
    'Architecture'
  );
  await userEvent.keyboard('{Enter}');
  modal = await screen.findByRole('dialog', { name: 'Secret Sale — E-commerce platform' });
  expect(within(modal).getByRole('button', { name: /architecture/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  // Switch back to Screenshots using the in-modal toggle rather than the palette.
  await userEvent.click(within(modal).getByRole('button', { name: /screenshots/i }));
  expect(within(modal).getByRole('button', { name: /screenshots/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );

  // Re-invoke the same palette entry for the same, still-open project.
  await userEvent.keyboard('{Meta>}k{/Meta}');
  await userEvent.type(
    screen.getByLabelText(/search projects, workflows, technologies/i),
    'Architecture'
  );
  await userEvent.keyboard('{Enter}');
  modal = await screen.findByRole('dialog', { name: 'Secret Sale — E-commerce platform' });
  expect(within(modal).getByRole('button', { name: /architecture/i })).toHaveAttribute(
    'aria-pressed',
    'true'
  );
});

describe('the project view on a phone', () => {
  const realMatchMedia = window.matchMedia;
  beforeEach(() => {
    window.matchMedia = (query) => ({
      matches: query.includes('max-width: 780px'),
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
    });
  });
  afterEach(() => {
    window.matchMedia = realMatchMedia;
  });

  test('drops the tabs and shows the architecture as lanes under the cover', async () => {
    render(<App />);
    const record = projects.find((project) => architectureFor(project.id));
    const modal = await openModalFor(record.title);
    expect(within(modal).queryByRole('button', { name: /^architecture$/i })).toBeNull();
    const section = within(modal).getByRole('region', { name: /architecture/i });
    expect(section.querySelectorAll('.arch-lane').length).toBeGreaterThan(1);
    expect(section).not.toHaveAttribute('aria-hidden');
  });
});
