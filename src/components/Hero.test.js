import { render } from '@testing-library/react';
import App from '../App';

// Pinned so the assertion is not time-of-day dependent, and picked in the
// afternoon so a stray AM/PM regression would be obvious rather than
// coincidentally passing at a boundary hour.
const FIXED_INSTANT = new Date('2024-06-15T15:30:00Z'); // 17:30 in Africa/Johannesburg (UTC+2, no DST)

beforeEach(() => {
  window.history.replaceState(null, '', '/');
  localStorage.clear();
  document.documentElement.removeAttribute('data-theme');
  // Legacy fake timers (this project's default) fake setInterval/setTimeout
  // but leave Date alone, so the clock read the real wall clock even with
  // timers faked. 'modern' plus setSystemTime pins Date too.
  jest.useFakeTimers('modern');
  jest.setSystemTime(FIXED_INSTANT);
});

afterEach(() => {
  jest.useRealTimers();
});

// The clock is a readout of the time where I am, not of the reader's locale —
// it must stay 24-hour everywhere, including English, where
// Intl.DateTimeFormat('en', ...) would otherwise default to 12-hour AM/PM.
describe('Hero clock', () => {
  test('renders 24-hour for the default language', () => {
    const { container } = render(<App />);
    const clock = container.querySelector('.hero-clock');
    expect(clock.textContent).toMatch(/^\d{2}:\d{2}$/);
    expect(clock.textContent).toBe('17:30');
  });

  test('stays 24-hour for a locale that defaults to 12-hour', () => {
    // 'ja' resolves to h23 natively even without the pin below, so it can't
    // tell a regression apart from a pass. 'hi' (Hindi) defaults to 12-hour,
    // so this case only passes if the explicit hourCycle pin is doing work.
    window.history.replaceState(null, '', '/?lang=hi');
    const { container } = render(<App />);
    const clock = container.querySelector('.hero-clock');
    expect(clock.textContent).toMatch(/^\d{2}:\d{2}$/);
    expect(clock.textContent).toBe('17:30');
  });
});
