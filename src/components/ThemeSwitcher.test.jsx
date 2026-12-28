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
  document.documentElement.removeAttribute('data-layout');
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

  test('opens to four colours and five layouts, the active one of each checked', () => {
    setup();
    userEvent.click(trigger());

    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toHaveLength(9);
    expect(option(/ember/i)).toHaveAttribute('aria-checked', 'true');
    expect(option(/indigo/i)).toHaveAttribute('aria-checked', 'false');
    expect(option(/split screen/i)).toHaveAttribute('aria-checked', 'true');
    expect(option(/classic/i)).toHaveAttribute('aria-checked', 'false');
  });

  test('a colour and a layout can be chosen together', () => {
    setup();
    userEvent.click(trigger());
    userEvent.click(option(/indigo/i));
    userEvent.click(trigger());
    userEvent.click(option(/split screen/i));

    expect(document.documentElement).toHaveAttribute('data-theme', 'indigo');
    expect(document.documentElement).toHaveAttribute('data-layout', 'split');
    userEvent.click(trigger());
    expect(option(/indigo/i)).toHaveAttribute('aria-checked', 'true');
    expect(option(/split screen/i)).toHaveAttribute('aria-checked', 'true');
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
    // Nine radios and nothing else: a heading must not be focusable or
    // announced as a choice.
    expect(options()).toHaveLength(9);
    expect(screen.getByText('Colour')).toHaveAttribute('aria-hidden', 'true');
  });

  test('arrow keys cross the group boundary', () => {
    setup();
    // Force Paper (0) active so the walk below is independent of whichever
    // theme is the current default.
    userEvent.click(trigger());
    userEvent.click(option(/savanna/i));
    userEvent.click(trigger());
    const items = options();

    // Savanna (0) is active; three ArrowDowns lands on Ember (3), the last
    // colour. One more must reach Classic (4), the first layout.
    for (let i = 0; i < 4; i += 1) fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(items[4]).toHaveFocus();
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
    expect(option(/savanna/i)).toHaveTextContent('Ink on warm sand');
    expect(option(/bento/i)).toHaveTextContent('Everything on one grid of tiles');
  });

  test('choosing a theme applies it and closes the popover', () => {
    setup();
    userEvent.click(trigger());
    userEvent.click(option(/ember/i));

    expect(document.documentElement).toHaveAttribute('data-theme', 'ember');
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
    userEvent.click(option(/savanna/i));
    userEvent.click(trigger());
    const items = options();

    fireEvent.keyDown(menu(), { key: 'ArrowDown' });
    expect(items[1]).toHaveFocus();

    fireEvent.keyDown(menu(), { key: 'ArrowUp' });
    fireEvent.keyDown(menu(), { key: 'ArrowUp' });
    expect(items[8]).toHaveFocus();
  });

  test('opens with focus on the active row, not always the first', () => {
    setup();
    // Prove focus follows the active theme, not row 0, by picking a theme
    // that is neither the default nor the first row.
    userEvent.click(trigger());
    userEvent.click(option(/indigo/i));
    userEvent.click(trigger());

    expect(options()[2]).toHaveFocus();
  });

  test('names the current theme for screen readers', () => {
    setup();
    expect(trigger()).toHaveAccessibleName(/ember/i);

    userEvent.click(trigger());
    userEvent.click(option(/baobab/i));
    expect(trigger()).toHaveAccessibleName(/baobab/i);

    userEvent.click(trigger());
    userEvent.click(option(/editorial/i));
    expect(trigger()).toHaveAccessibleName(/baobab.*editorial/i);
  });
});
