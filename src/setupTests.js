// jest-dom adds custom jest matchers for asserting on DOM nodes.
// allows you to do things like:
// expect(element).toHaveTextContent(/react/i)
// learn more: https://github.com/testing-library/jest-dom
import '@testing-library/jest-dom';

// jsdom does not implement IntersectionObserver, which Skills uses to trigger
// its progress-bar animation.
class MockIntersectionObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.IntersectionObserver = MockIntersectionObserver;

// jsdom does not implement scrollTo either
global.scrollTo = jest.fn();

// ...nor scrollIntoView, which the command palette calls to keep the highlighted
// result in view. It runs in a passive effect, so without this stub the throw
// tears down the whole React tree and the palette silently disappears.
Element.prototype.scrollIntoView = jest.fn();
