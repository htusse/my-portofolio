import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider, STORAGE_KEY } from '../i18n';
import LanguageSwitcher from './LanguageSwitcher';

// user-event is v13 here, same as ThemeSwitcher.test.js: calls are
// synchronous, there is no .setup(), and key events go through fireEvent so
// the assertions do not depend on which brace syntax a given user-event
// version uses.

const setup = () => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  return render(<I18nProvider><LanguageSwitcher /></I18nProvider>);
};

const trigger = () => screen.getByRole('button', { name: /language/i });
const menu = () => screen.queryByRole('menu');

describe('LanguageSwitcher', () => {
  test('shows the current language code and opens on click', async () => {
    setup();

    expect(trigger()).toHaveTextContent('EN');
    expect(menu()).not.toBeInTheDocument();

    userEvent.click(trigger());
    await waitFor(() => expect(menu()).toBeInTheDocument());
  });

  test('lists every shipped language by its native name, and nothing else', async () => {
    setup();
    userEvent.click(trigger());
    await waitFor(() => expect(menu()).toBeInTheDocument());

    expect(screen.getByRole('menuitem', { name: /Français/ })).toBeInTheDocument();
    // Japanese is reserved in the registry but has no locale file yet, so it
    // must not be offered — see src/i18n/languages.js's `shipped` flag.
    expect(screen.queryByRole('menuitem', { name: /日本語/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole('menuitem')).toHaveLength(2);
  });

  test('marks the current language', async () => {
    setup();
    userEvent.click(trigger());
    await waitFor(() => expect(menu()).toBeInTheDocument());
    expect(screen.getByRole('menuitem', { name: /English/ })).toHaveAttribute('aria-current', 'true');
  });

  test('choosing a language switches and closes the menu', async () => {
    setup();
    userEvent.click(trigger());
    await waitFor(() => expect(menu()).toBeInTheDocument());
    userEvent.click(screen.getByRole('menuitem', { name: /Français/ }));

    await waitFor(() => expect(localStorage.getItem(STORAGE_KEY)).toBe('fr'));
    expect(menu()).not.toBeInTheDocument();
    expect(trigger()).toHaveTextContent('FR');
  });

  test('Escape closes the menu and returns focus to the trigger', async () => {
    setup();
    const trig = trigger();
    userEvent.click(trig);
    await waitFor(() => expect(menu()).toBeInTheDocument());
    fireEvent.keyDown(menu(), { key: 'Escape' });

    expect(menu()).not.toBeInTheDocument();
    expect(trig).toHaveFocus();
  });

  test('arrow keys move between languages', async () => {
    setup();
    userEvent.click(trigger());
    await waitFor(() => expect(menu()).toBeInTheDocument());
    fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(screen.getByRole('menuitem', { name: /Français/ })).toHaveFocus();
  });
});
