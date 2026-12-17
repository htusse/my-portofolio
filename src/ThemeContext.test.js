import { render, screen, act } from '@testing-library/react';
import { ThemeProvider, useTheme, resolveTheme, STORAGE_KEY } from './ThemeContext';
import { THEME_IDS, DEFAULT_THEME } from './data/themes';

function Probe() {
  const { theme, setTheme, cycleTheme } = useTheme();
  return (
    <div>
      <span data-testid="theme">{theme}</span>
      <button onClick={() => setTheme('kente')}>kente</button>
      <button onClick={cycleTheme}>cycle</button>
    </div>
  );
}

const renderWith = ({ search = '', stored = null } = {}) => {
  window.history.replaceState(null, '', `/${search}`);
  localStorage.clear();
  if (stored) localStorage.setItem(STORAGE_KEY, stored);
  document.documentElement.removeAttribute('data-theme');
  return render(<ThemeProvider><Probe /></ThemeProvider>);
};

describe('resolveTheme', () => {
  test('prefers the URL param', () => {
    expect(resolveTheme({ search: '?theme=clay', stored: 'kente' })).toBe('clay');
  });

  test('falls back to storage', () => {
    expect(resolveTheme({ search: '', stored: 'kente' })).toBe('kente');
  });

  test('falls back to ember — the OS preference is never consulted', () => {
    expect(resolveTheme({ search: '', stored: null })).toBe('ember');
  });

  test('ignores an unknown value rather than throwing', () => {
    expect(resolveTheme({ search: '?theme=dracula', stored: null })).toBe('ember');
    expect(resolveTheme({ search: '?theme=dracula', stored: 'baobab' })).toBe('baobab');
    expect(resolveTheme({ search: '', stored: 'nonsense' })).toBe('ember');
  });
});

describe('ThemeProvider', () => {
  test('starts on the resolved theme', () => {
    renderWith({ stored: 'ember' });
    expect(screen.getByTestId('theme')).toHaveTextContent('ember');
  });

  test('stamps data-theme and color-scheme on <html>', () => {
    renderWith({ stored: 'clay' });
    expect(document.documentElement).toHaveAttribute('data-theme', 'clay');
    expect(document.documentElement.style.colorScheme).toBe('dark');
  });

  test('a light theme declares a light color-scheme', () => {
    renderWith({ stored: 'kente' });
    expect(document.documentElement.style.colorScheme).toBe('light');
  });

  test('setTheme persists and updates the URL without a history entry', () => {
    renderWith();
    const before = window.history.length;

    act(() => { screen.getByText('kente').click(); });

    expect(screen.getByTestId('theme')).toHaveTextContent('kente');
    expect(localStorage.getItem(STORAGE_KEY)).toBe('kente');
    expect(window.location.search).toBe('?theme=kente');
    expect(window.history.length).toBe(before);
  });

  test('the default theme is not written to the URL', () => {
    renderWith({ stored: 'baobab' });
    // Cycle from ink around to the default, wherever it sits in THEME_IDS —
    // the point under test is the URL param, not which theme is which.
    const steps = (THEME_IDS.indexOf(DEFAULT_THEME) - THEME_IDS.indexOf('baobab') + THEME_IDS.length)
      % THEME_IDS.length;
    for (let i = 0; i < steps; i += 1) {
      act(() => { screen.getByText('cycle').click(); });
    }
    expect(screen.getByTestId('theme')).toHaveTextContent(DEFAULT_THEME);
    expect(window.location.search).toBe('');
  });

  test('preserves other query params', () => {
    renderWith({ search: '?category=mobile' });
    act(() => { screen.getByText('kente').click(); });
    expect(window.location.search).toContain('category=mobile');
    expect(window.location.search).toContain('theme=kente');
  });

  test('updates the meta theme-color so mobile chrome matches', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    meta.setAttribute('content', '#12140f');
    document.head.appendChild(meta);

    renderWith({ stored: 'ember' });
    expect(meta.getAttribute('content')).toBe('#17110d');

    document.head.removeChild(meta);
  });

  test('survives localStorage being unavailable', () => {
    const getItem = jest.spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => { throw new Error('denied'); });
    const setItem = jest.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => { throw new Error('denied'); });

    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute('data-theme');
    expect(() => render(<ThemeProvider><Probe /></ThemeProvider>)).not.toThrow();
    expect(screen.getByTestId('theme')).toHaveTextContent('ember');
    act(() => { screen.getByText('kente').click(); });
    expect(screen.getByTestId('theme')).toHaveTextContent('kente');

    getItem.mockRestore();
    setItem.mockRestore();
  });

  test('useTheme outside the provider is a clear error', () => {
    const quiet = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    quiet.mockRestore();
  });
});
