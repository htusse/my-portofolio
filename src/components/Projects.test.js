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

const openModalFor = async (name) => {
  await userEvent.click(screen.getAllByRole('button', { name: new RegExp(`view details for ${name}`, 'i') })[0]);
  return screen.getByRole('dialog');
};

test('a project with an architecture offers the toggle, opening on screenshots', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');

  const shots = within(modal).getByRole('tab', { name: /screenshots/i });
  const arch = within(modal).getByRole('tab', { name: /architecture/i });

  expect(shots).toHaveAttribute('aria-selected', 'true');
  expect(arch).toHaveAttribute('aria-selected', 'false');
});

test('the toggle swaps the stage for the diagram', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');

  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

  // Exact match: "Commerce API" also appears inside the figure's longer
  // accessible-description sentence, which a substring/regex match would
  // ambiguously match too.
  expect(within(modal).getByText('Commerce API')).toBeInTheDocument();
  expect(within(modal).queryByRole('button', { name: /next image/i })).not.toBeInTheDocument();
});

test('a project without an architecture shows no toggle at all', async () => {
  render(<App />);
  const modal = await openModalFor('Esorpa Inc Corporate Website');
  expect(within(modal).queryByRole('tab')).not.toBeInTheDocument();
});

test('arrow keys do not change the image while the diagram is showing', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

  await userEvent.keyboard('{ArrowRight}');

  // still on the diagram, and nothing threw trying to advance a hidden carousel
  // Exact match: "Commerce API" also appears inside the figure's longer
  // accessible-description sentence, which a substring/regex match would
  // ambiguously match too.
  expect(within(modal).getByText('Commerce API')).toBeInTheDocument();
});

test('reopening a project starts on screenshots again', async () => {
  render(<App />);
  let modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));
  await userEvent.click(within(modal).getByRole('button', { name: /^close$/i }));

  modal = await openModalFor('Secret Sale');
  expect(within(modal).getByRole('tab', { name: /screenshots/i })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});

test('every card whose project has a diagram carries the marker', () => {
  render(<App />);

  // The unfiltered grid hides featured work, so the expected count is the
  // projects in the grid that have a record — not all twelve.
  const expected = selectProjects().filter((p) => architectureFor(p.id)).length;

  expect(expected).toBeGreaterThan(0);
  expect(screen.getAllByText(/^architecture$/i)).toHaveLength(expected);
});

test('a card whose project has no diagram carries no marker', () => {
  render(<App />);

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
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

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
    name: 'Secret Sale - E-commerce Platform',
  });
  expect(within(modal).getByRole('tab', { name: /architecture/i })).toHaveAttribute(
    'aria-selected',
    'true'
  );
});
