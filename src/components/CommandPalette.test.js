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
});
