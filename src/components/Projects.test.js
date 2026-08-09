import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';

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

  expect(within(modal).getByRole('button', { name: /medusajs v2 api/i })).toBeInTheDocument();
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
  expect(within(modal).getByRole('button', { name: /medusajs v2 api/i })).toBeInTheDocument();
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

test('clicking a diagram node filters the grid by that technology', async () => {
  render(<App />);
  const modal = await openModalFor('Secret Sale');
  await userEvent.click(within(modal).getByRole('tab', { name: /architecture/i }));

  // "Meilisearch" is also the name of a "Built with" chip elsewhere in the
  // modal, so the click has to be scoped to the diagram itself.
  const diagram = within(modal).getByRole('figure');
  await userEvent.click(within(diagram).getByRole('button', { name: /meilisearch/i }));

  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  // The active-filter pill's clear button is the one unambiguous, purpose-built
  // affordance for "this is now filtering" — its name comes from aria-label,
  // not shared content, so unlike the diagram node or the "Built with" chip it
  // cannot be confused with anything else on the page.
  expect(screen.getByRole('button', { name: /stop filtering by meilisearch/i })).toBeInTheDocument();
});
