import { render, screen } from '@testing-library/react';
import App from './App';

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

test('does not label any project with a status badge', () => {
  render(<App />);
  expect(screen.queryByText(/^completed$/i)).not.toBeInTheDocument();
  expect(screen.queryByText(/^in progress$/i)).not.toBeInTheDocument();
});
