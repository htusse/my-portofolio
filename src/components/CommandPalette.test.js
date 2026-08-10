import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { I18nProvider } from '../i18n';
import { ThemeProvider } from '../ThemeContext';
import { SiteProvider } from '../SiteContext';
import CommandPalette from './CommandPalette';

// user-event is v13 here, same as LanguageSwitcher.test.js and
// ThemeSwitcher.test.js: calls are synchronous, there is no .setup().

const renderPalette = () => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  return render(
    <I18nProvider>
      <ThemeProvider>
        <SiteProvider>
          <CommandPalette open onClose={() => {}} />
        </SiteProvider>
      </ThemeProvider>
    </I18nProvider>
  );
};

describe('CommandPalette', () => {
  test('a language can be found by code, English name or native name', async () => {
    renderPalette();

    for (const term of ['fr', 'French', 'Français']) {
      userEvent.clear(screen.getByRole('textbox'));
      await userEvent.type(screen.getByRole('textbox'), term);
      expect(screen.getByText('Français')).toBeInTheDocument();
    }
  });

  // Regression guard for the identity/heading split: command.group must stay
  // a stable id ("goto"/"actions") for this filter to keep matching once the
  // heading text is translated. If a future edit swaps the id back for a
  // translated literal, this resting-state list silently empties out in
  // every non-English language while looking fine here in English.
  test('resting state still shows Go to and Actions, with translated headings', () => {
    renderPalette();

    expect(screen.getByText('Go to')).toBeInTheDocument();
    expect(screen.getByText('Actions')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^Home$/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Download CV/ })).toBeInTheDocument();
    // Projects/Filter-by-tech/Appearance/Language only surface on a query.
    expect(screen.queryByText('Projects')).not.toBeInTheDocument();
  });

  test('the empty state carries the query inside curly quotes', async () => {
    renderPalette();
    await userEvent.type(screen.getByRole('textbox'), 'zzzznomatch');

    expect(
      screen.getByText('Nothing matches “zzzznomatch”. Try a technology, a client name, or “automation”.')
    ).toBeInTheDocument();
  });

  test('the keyboard legend keeps its exact spacing around the translated words', () => {
    renderPalette();
    // The palette portals to document.body, not the RTL container.
    const legends = document.querySelectorAll('.palette-legend');

    expect(legends[0]).toHaveTextContent('↑↓ navigate');
    expect(legends[1]).toHaveTextContent('↵ select');
    expect(legends[2].textContent).toMatch(/^(⌘|Ctrl)K toggle$/);
  });
});
