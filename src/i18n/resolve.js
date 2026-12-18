import { DEFAULT_LANGUAGE, isShippedLanguageCode } from './languages';

/**
 * Which language to show: a ?lang= link, then a saved choice, then English.
 *
 * Pure so it can be tested without a DOM, and so the inline script in
 * public/index.html can mirror it exactly.
 *
 * KEEP IN SYNC with that script — it runs before this module loads, and a
 * disagreement shows up as a flash of the wrong direction on first paint.
 * src/prepaint.test.js fails if the two drift apart.
 *
 * Resolution only ever lands on a SHIPPED language: an unshipped code (from
 * the URL or storage) has no locale file, so honoring it would
 * stamp e.g. lang="ja" on the document while silently rendering English
 * content underneath — wrong for screen readers and font selection, and a
 * broken promise to search crawlers reading hreflang.
 */

/**
 * English unless the reader has asked for something else: a ?lang= link, or a
 * language they picked in the switcher earlier. The browser's own language is
 * deliberately not consulted, so the site always opens in English.
 */
export function resolveLanguage({ search = '', stored = null } = {}) {
  const fromUrl = new URLSearchParams(search).get('lang');
  if (isShippedLanguageCode(fromUrl)) return fromUrl;
  if (isShippedLanguageCode(stored)) return stored;
  return DEFAULT_LANGUAGE;
}
