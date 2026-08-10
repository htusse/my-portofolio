import { render, screen, fireEvent } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';

// The theme provider persists to localStorage and rewrites the query string,
// so each test starts from a clean slate rather than inheriting the last one.
beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
});

test('renders the hero name', () => {
  render(<App />);
  expect(
    screen.getByRole('heading', { name: /herve tusse/i, level: 1 })
  ).toBeInTheDocument();
});

test('renders the main navigation', () => {
  render(<App />);
  expect(screen.getByRole('button', { name: /^work$/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /^skills$/i })).toBeInTheDocument();
});

test('offers the resume for download', () => {
  render(<App />);
  const cvLinks = screen.getAllByRole('link', { name: /cv/i });
  expect(cvLinks.length).toBeGreaterThan(0);
  cvLinks.forEach((link) => {
    expect(link).toHaveAttribute('href', '/Herve_Tusse_Resume.pdf');
  });
});

// The href test above only proves the link points somewhere. This proves the
// somewhere exists — a renamed or missing CV would otherwise ship a dead
// download with a green suite.
test('the CV the links point at actually exists and is a PDF', () => {
  const fs = require('fs');
  const path = require('path');
  const cv = path.resolve(__dirname, '../public/Herve_Tusse_Resume.pdf');

  expect(fs.existsSync(cv)).toBe(true);
  const head = fs.readFileSync(cv).subarray(0, 5).toString('latin1');
  expect(head).toBe('%PDF-');
});

test('does not label any project with a status badge', () => {
  render(<App />);
  expect(screen.queryByText(/^completed$/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/^in progress$/i)).not.toBeInTheDocument();
});

describe('theme switching', () => {
  const openPalette = () => {
    userEvent.click(
      screen.getByRole('button', { name: /search projects and commands/i })
    );
    return screen.getByRole('textbox', { name: /search projects, workflows/i });
  };

  test('starts on Blueprint', () => {
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint');
  });

  test('offers the switcher in the header', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /^theme:/i })).toBeInTheDocument();
  });

  test('honours ?theme= on load', () => {
    window.history.replaceState(null, '', '/?theme=solar');
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'solar');
  });

  test('Shift+T cycles to the next theme', () => {
    render(<App />);

    fireEvent.keyDown(window, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'terminal');

    fireEvent.keyDown(window, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'solar');
  });

  test('Shift+T does not fire while typing', () => {
    render(<App />);
    const input = openPalette();

    fireEvent.keyDown(input, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint');
  });

  test('Shift+T does not fire while the palette is open', () => {
    render(<App />);
    openPalette();

    // Not the input this time — the palette still owns the keyboard.
    fireEvent.keyDown(document.body, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint');
  });

  test('a modified Shift+T is left to the browser', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'T', shiftKey: true, metaKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'blueprint');
  });
});

describe('theme commands in the palette', () => {
  const openPaletteAndType = (text) => {
    userEvent.click(
      screen.getByRole('button', { name: /search projects and commands/i })
    );
    const input = screen.getByRole('textbox', { name: /search projects, workflows/i });
    userEvent.type(input, text);
    return input;
  };

  test('offers every theme', () => {
    render(<App />);
    openPaletteAndType('theme');

    ['Paper', 'Ink', 'Midnight', 'Blueprint', 'Terminal', 'Solar'].forEach((label) => {
      expect(screen.getByText(`Theme: ${label}`)).toBeInTheDocument();
    });
  });

  test('does not crowd the resting list', () => {
    render(<App />);
    userEvent.click(
      screen.getByRole('button', { name: /search projects and commands/i })
    );
    // Empty query shows only Go to / Actions.
    expect(screen.queryByText(/^Theme: /)).not.toBeInTheDocument();
  });

  test('running a theme command applies it', () => {
    render(<App />);
    openPaletteAndType('terminal');
    userEvent.click(screen.getByText('Theme: Terminal'));

    expect(document.documentElement).toHaveAttribute('data-theme', 'terminal');
  });
});
