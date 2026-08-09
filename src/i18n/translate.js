import en from './locales/en.json';

/**
 * One UI string, in the active language.
 *
 * Resolution is dictionary → English → the key itself. Returning the key is
 * deliberate: a missing string shows up as `projects.title` on the page, which
 * is obvious in review, rather than as a blank space that looks like a design
 * choice.
 *
 * An empty translation counts as missing. Locale files are written by hand and
 * an empty string is always an oversight, never an intention.
 */

const warned = new Set();

function warnOnce(key) {
  if (process.env.NODE_ENV === 'production' || warned.has(key)) return;
  warned.add(key);
  // eslint-disable-next-line no-console
  console.warn(`[i18n] no string for "${key}"`);
}

const present = (value) => typeof value === 'string' && value.trim() !== '';

export function translate(dict, key, vars) {
  let value = dict && present(dict[key]) ? dict[key] : null;

  if (value === null) {
    const fallback = en.ui[key];
    if (present(fallback)) {
      value = fallback;
    } else {
      warnOnce(key);
      return key;
    }
  }

  if (!vars) return value;

  return Object.entries(vars).reduce(
    (text, [name, replacement]) => text.split(`{${name}}`).join(String(replacement)),
    value
  );
}
