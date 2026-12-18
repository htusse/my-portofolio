import { render, screen, act, waitFor } from '@testing-library/react';
import { I18nProvider, useI18n, STORAGE_KEY } from './index';

function Probe() {
  const { lang, setLanguage, t, dir } = useI18n();
  return (
    <div>
      <span data-testid="lang">{lang}</span>
      <span data-testid="dir">{dir}</span>
      <span data-testid="work">{t('nav.work')}</span>
      <button onClick={() => setLanguage('fr')}>fr</button>
      <button onClick={() => setLanguage('en')}>en</button>
    </div>
  );
}

const renderWith = ({ search = '', stored = null, languages = [] } = {}) => {
  window.history.replaceState(null, '', `/${search}`);
  localStorage.clear();
  if (stored) localStorage.setItem(STORAGE_KEY, stored);
  document.documentElement.removeAttribute('lang');
  document.documentElement.removeAttribute('dir');
  jest.spyOn(window.navigator, 'languages', 'get').mockReturnValue(languages);
  return render(<I18nProvider><Probe /></I18nProvider>);
};

afterEach(() => jest.restoreAllMocks());

describe('I18nProvider', () => {
  test('opens in English even when the browser prefers French', () => {
    renderWith({ languages: ['fr-FR', 'fr'] });
    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  test('a choice saved under the old automatic key is ignored', () => {
    window.history.replaceState(null, '', '/');
    localStorage.clear();
    localStorage.setItem('ht-lang', 'fr');
    render(<I18nProvider><Probe /></I18nProvider>);
    expect(document.documentElement).toHaveAttribute('lang', 'en');
  });

  test('starts on the resolved language', () => {
    renderWith({ stored: 'fr' });
    expect(screen.getByTestId('lang')).toHaveTextContent('fr');
  });

  test('English needs no overlay and renders the catalog immediately', () => {
    renderWith();
    expect(screen.getByTestId('work')).toHaveTextContent('Work');
  });

  test('stamps lang and dir on <html>', async () => {
    renderWith({ stored: 'fr' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('lang', 'fr'));
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
  });

  // Arabic is reserved in the registry (dirFor('ar') === 'rtl') but has no
  // locale file yet, so it is not shipped: resolveLanguage() must refuse a
  // stored 'ar' rather than stamping dir="rtl" on the document over English
  // content. The rtl-stamping mechanism itself (`dirFor(lang)`) is unit
  // tested directly in languages.test.js; this checks the refusal.
  test('an unshipped stored language (e.g. Arabic) falls back to English, ltr', async () => {
    const { unmount } = renderWith({ stored: 'ar' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('lang', 'en'));
    expect(document.documentElement).toHaveAttribute('dir', 'ltr');
    unmount();

    renderWith({ stored: 'fr' });
    await waitFor(() => expect(document.documentElement).toHaveAttribute('dir', 'ltr'));
  });

  test('loads the overlay and swaps the strings', async () => {
    renderWith();
    act(() => { screen.getByText('fr').click(); });
    await waitFor(() => expect(screen.getByTestId('work')).toHaveTextContent('Travaux'));
  });

  test('setLanguage persists and updates the URL without a history entry', async () => {
    renderWith();
    const before = window.history.length;

    act(() => { screen.getByText('fr').click(); });

    await waitFor(() => expect(window.location.search).toBe('?lang=fr'));
    expect(localStorage.getItem(STORAGE_KEY)).toBe('fr');
    expect(window.history.length).toBe(before);
  });

  test('English is not written to the URL', async () => {
    renderWith({ stored: 'fr' });
    act(() => { screen.getByText('en').click(); });
    await waitFor(() => expect(screen.getByTestId('lang')).toHaveTextContent('en'));
    expect(window.location.search).toBe('');
  });

  test('preserves other query params', async () => {
    renderWith({ search: '?theme=clay&category=mobile' });
    act(() => { screen.getByText('fr').click(); });
    await waitFor(() => expect(window.location.search).toContain('lang=fr'));
    expect(window.location.search).toContain('theme=clay');
    expect(window.location.search).toContain('category=mobile');
  });

  test('ignores an unknown code rather than switching to it', () => {
    // The Probe only offers fr and en, so reach setLanguage through a second
    // probe that tries something the registry has never heard of.
    function Rogue() {
      const { lang, setLanguage } = useI18n();
      return (
        <div>
          <span data-testid="rogue-lang">{lang}</span>
          <button onClick={() => setLanguage('klingon')}>rogue</button>
        </div>
      );
    }

    window.history.replaceState(null, '', '/');
    localStorage.clear();
    render(<I18nProvider><Rogue /></I18nProvider>);

    act(() => { screen.getByText('rogue').click(); });
    expect(screen.getByTestId('rogue-lang')).toHaveTextContent('en');
  });

  test('survives localStorage being unavailable', () => {
    jest.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('denied'); });
    jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('denied'); });
    window.history.replaceState(null, '', '/');
    expect(() => render(<I18nProvider><Probe /></I18nProvider>)).not.toThrow();
  });

  test('useI18n outside the provider is a clear error', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/I18nProvider/);
    quiet.mockRestore();
  });
});
