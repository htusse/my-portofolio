import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ThemeProvider } from '../ThemeContext';
import { I18nProvider } from '../i18n';
import { readCss } from '../testUtils/css';
import ThemeSwitcher from './ThemeSwitcher';

// user-event is v13 here: calls are synchronous and there is no .setup().
// Key events go through fireEvent so the assertions do not depend on which
// brace syntax a given user-event version uses.

const setup = () => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  // ThemeSwitcher now reads labels through useContent(), which needs
  // I18nProvider even though every assertion here stays on English.
  return render(<I18nProvider><ThemeProvider><ThemeSwitcher /></ThemeProvider></I18nProvider>);
};

const trigger = () => screen.getByRole('button', { name: /theme/i });
const menu = () => screen.queryByRole('menu');
const options = () => screen.getAllByRole('menuitemradio');
const option = (name) => screen.getByRole('menuitemradio', { name });

describe('ThemeSwitcher', () => {
  test('starts closed', () => {
    setup();
    expect(trigger()).toHaveAttribute('aria-expanded', 'false');
    expect(menu()).not.toBeInTheDocument();
  });

  test('opens to all ten themes, with the active one checked', () => {
    setup();
    userEvent.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toHaveLength(10);
    expect(option(/blueprint/i)).toHaveAttribute('aria-checked', 'true');
    expect(option(/terminal/i)).toHaveAttribute('aria-checked', 'false');
  });

  test('splits the list into Colour and Layout', () => {
    setup();
    userEvent.click(trigger());
    expect(screen.getByText('Colour')).toBeInTheDocument();
    expect(screen.getByText('Layout')).toBeInTheDocument();
  });

  test('the headings are decoration, not menu items', () => {
    setup();
    userEvent.click(trigger());
    // Ten radios and nothing else: a heading must not be focusable or
    // announced as a choice.
    expect(options()).toHaveLength(10);
    expect(screen.getByText('Colour')).toHaveAttribute('aria-hidden', 'true');
  });

  test('arrow keys cross the group boundary', () => {
    setup();
    // Force Paper (0) active so the walk below is independent of whichever
    // theme is the current default.
    userEvent.click(trigger());
    userEvent.click(option(/paper/i));
    userEvent.click(trigger());
    const items = options();

    // Paper (0) is active; five ArrowDowns lands on Solar (5), the last of the
    // colour group. One more must reach Index (6), the first layout mode.
    for (let i = 0; i < 6; i += 1) fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(items[6]).toHaveFocus();
  });

  test('renders the class name and grouping the scroll-cap CSS depends on', () => {
    setup();
    userEvent.click(trigger());
    expect(menu()).toHaveClass('theme-menu');
    // The cap itself is CSS; this proves the DOM hook it targets exists.
    expect(menu().querySelectorAll('.theme-group')).toHaveLength(2);
  });

  test('the CSS actually caps .theme-menu and lets it scroll', () => {
    // jsdom does not apply stylesheets, so the assertion above cannot see
    // whether the cap survives — it would still pass with max-height and
    // overflow-y deleted from the CSS entirely. Read the stylesheet the way
    // src/layout.test.js does and check the declarations directly.
    const css = readCss('components/ThemeSwitcher.css');
    const block = /\.theme-menu\s*\{([^}]*)\}/.exec(css);
    expect(block).not.toBeNull();
    expect(block[1]).toMatch(/max-height\s*:/);
    expect(block[1]).toMatch(/overflow-y\s*:\s*auto/);
  });

  test('every row shows its name and its hint', () => {
    setup();
    userEvent.click(trigger());
    expect(option(/paper/i)).toHaveTextContent('Ink on warm paper');
    expect(option(/terminal/i)).toHaveTextContent('Phosphor on black');
  });

  test('choosing a theme applies it and closes the popover', () => {
    setup();
    userEvent.click(trigger());
    userEvent.click(option(/blueprint/i));

    expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint');
    expect(menu()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  test('Escape closes it and returns focus', () => {
    setup();
    userEvent.click(trigger());
    fireEvent.keyDown(menu(), { key: 'Escape' });

    expect(menu()).not.toBeInTheDocument();
    expect(trigger()).toHaveFocus();
  });

  test('clicking outside closes it', () => {
    setup();
    userEvent.click(trigger());
    fireEvent.mouseDown(document.body);
    expect(menu()).not.toBeInTheDocument();
  });

  test('arrow keys move through the list and wrap', () => {
    setup();
    // Force Paper (0) active so the wrap below is independent of whichever
    // theme is the current default.
    userEvent.click(trigger());
    userEvent.click(option(/paper/i));
    userEvent.click(trigger());
    const items = options();

    fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();

    fireEvent.keyDown(menu(), { key: 'ArrowUp' });
    fireEvent.keyDown(menu(), { key: 'ArrowUp' });
    expect(items[9]).toHaveFocus();
  });

  test('opens with focus on the active row, not always the first', () => {
    setup();
    // Prove focus follows the active theme, not row 0, by picking a theme
    // that is neither the default nor the first row.
    userEvent.click(trigger());
    userEvent.click(option(/terminal/i));
    userEvent.click(trigger());

    expect(options()[4]).toHaveFocus();
  });

  test('names the current theme for screen readers', () => {
    setup();
    expect(trigger()).toHaveAccessibleName(/blueprint/i);

    userEvent.click(trigger());
    userEvent.click(option(/solar/i));
    expect(trigger()).toHaveAccessibleName(/solar/i);
  });
});
