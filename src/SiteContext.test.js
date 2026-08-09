import { scrollToSection } from './SiteContext';

// scrollToSection reads --header-h off :root to know how much to subtract so
// the target lands below the header rather than under it. Console legitimately
// sets --header-h: 0px (it has no top bar — the header is a left rail), and
// `parseInt(...) || 68` treats that 0 as falsy and silently substitutes 68,
// landing every scroll-to-section 68px too low with no header to justify it.
describe('scrollToSection', () => {
  const setup = (headerHeight, top = 500) => {
    document.documentElement.style.setProperty('--header-h', headerHeight);
    document.body.innerHTML = '<div id="target"></div>';
    const target = document.getElementById('target');
    target.getBoundingClientRect = () => ({ top });
    window.scrollTo = jest.fn();
    return target;
  };

  afterEach(() => {
    document.documentElement.style.removeProperty('--header-h');
  });

  test('a --header-h of 0px is honoured, not replaced by the 68px default', () => {
    setup('0px');
    scrollToSection('target');

    // top(500) + scrollY(0) - headerHeight(0) - 8 = 492. If the falsy `||`
    // fallback were still in place this would instead be 500 - 68 - 8 = 424.
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 492, behavior: 'smooth' });
  });

  test('a genuine header height is still subtracted', () => {
    setup('132px');
    scrollToSection('target');

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 500 - 132 - 8, behavior: 'smooth' });
  });

  test('a missing --header-h falls back to 68', () => {
    setup('');
    scrollToSection('target');

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 500 - 68 - 8, behavior: 'smooth' });
  });

  test('does nothing when the target does not exist', () => {
    window.scrollTo = jest.fn();
    scrollToSection('does-not-exist');
    expect(window.scrollTo).not.toHaveBeenCalled();
  });
});
