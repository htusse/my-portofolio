import fs from 'fs';
import path from 'path';
import { render, screen, fireEvent, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import { labApps } from './data/lab';

// The theme provider persists to localStorage and rewrites the query string,
// so each test starts from a clean slate rather than inheriting the last one.
beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.removeAttribute('data-layout');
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
  const cv = path.resolve(__dirname, '../public/Herve_Tusse_Resume.pdf');

  expect(fs.existsSync(cv)).toBe(true);
  const head = fs.readFileSync(cv).subarray(0, 5).toString('latin1');
  expect(head).toBe('%PDF-');
});

// Scoped to the projects section on purpose: shipped work carries no status,
// but the Lab below it exists to show status, so "In progress" is expected there.
test('does not label any project with a status badge', () => {
  render(<App />);
  const projects = within(document.getElementById('projects'));
  expect(projects.queryByText(/^completed$/i)).not.toBeInTheDocument();
  expect(projects.queryByText(/^in progress$/i)).not.toBeInTheDocument();
});

test('the lab shows each app with its status', () => {
  render(<App />);
  const lab = within(document.getElementById('lab'));
  expect(lab.getByRole('heading', { name: 'EventApp' })).toBeInTheDocument();
  // Xcellence PM adds apps too, so any number of them can have the same status.
  const count = (status) => labApps.filter((app) => app.status === status).length;
  expect(count('live') + count('inProgress')).toBe(labApps.length);
  expect(lab.getAllByText(/^in progress$/i)).toHaveLength(count('inProgress'));
  expect(lab.getAllByText(/^live demo$/i)).toHaveLength(count('live'));
});

test('the designs section lists each design', () => {
  render(<App />);
  const designs = within(document.getElementById('designs'));
  expect(designs.getByRole('heading', { name: /african redesign/i })).toBeInTheDocument();
  expect(designs.getByRole('heading', { name: /eventapp/i })).toBeInTheDocument();
});

test('a design opens to its details with an Open in Figma link', () => {
  render(<App />);
  const designs = within(document.getElementById('designs'));
  userEvent.click(designs.getAllByRole('button', { name: /^view design$/i })[1]);
  const dialog = screen.getByRole('dialog');
  const figma = within(dialog).getByRole('link', { name: /open in figma/i });
  expect(figma).toHaveAttribute('href', expect.stringMatching(/^https:\/\/www\.figma\.com\/design\//));
  expect(figma).toHaveAttribute('target', '_blank');
  expect(figma).toHaveAttribute('rel', expect.stringContaining('noopener'));
});

describe('theme switching', () => {
  const openPalette = () => {
    userEvent.click(
      screen.getByRole('button', { name: /search projects and commands/i })
    );
    return screen.getByRole('textbox', { name: /search projects, workflows/i });
  };

  test('starts on Ember', () => {
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'ember');
  });

  test('offers the switcher in the header', () => {
    render(<App />);
    expect(screen.getByRole('button', { name: /^theme:/i })).toBeInTheDocument();
  });

  test('honours ?theme= on load', () => {
    window.history.replaceState(null, '', '/?theme=indigo');
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'indigo');
  });

  test('honours ?layout= on load, alongside a colour', () => {
    window.history.replaceState(null, '', '/?theme=savanna&layout=editorial');
    render(<App />);
    expect(document.documentElement).toHaveAttribute('data-theme', 'savanna');
    expect(document.documentElement).toHaveAttribute('data-layout', 'editorial');
  });

  test('Shift+T cycles to the next theme', () => {
    render(<App />);

    fireEvent.keyDown(window, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'savanna');

    fireEvent.keyDown(window, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'baobab');
  });

  test('Shift+T does not fire while typing', () => {
    render(<App />);
    const input = openPalette();

    fireEvent.keyDown(input, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'ember');
  });

  test('Shift+T does not fire while the palette is open', () => {
    render(<App />);
    openPalette();

    // Not the input this time — the palette still owns the keyboard.
    fireEvent.keyDown(document.body, { key: 'T', shiftKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'ember');
  });

  test('a modified Shift+T is left to the browser', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'T', shiftKey: true, metaKey: true });
    expect(document.documentElement).toHaveAttribute('data-theme', 'ember');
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

    ['Savanna', 'Baobab', 'Indigo', 'Ember'].forEach((label) => {
      expect(screen.getByText(`Theme: ${label}`)).toBeInTheDocument();
    });
    expect(screen.queryByText('Theme: Clay')).not.toBeInTheDocument();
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
    openPaletteAndType('indigo');
    userEvent.click(screen.getByText('Theme: Indigo'));

    expect(document.documentElement).toHaveAttribute('data-theme', 'indigo');
  });

  test('layouts are commands too', () => {
    render(<App />);
    openPaletteAndType('layout');
    ['Classic', 'Bento', 'Split screen', 'Cinematic', 'Editorial'].forEach((label) => {
      expect(screen.getByText(`Layout: ${label}`)).toBeInTheDocument();
    });
    userEvent.click(screen.getByText('Layout: Bento'));
    expect(document.documentElement).toHaveAttribute('data-layout', 'bento');
    expect(document.documentElement).toHaveAttribute('data-theme', 'ember');
  });
});
