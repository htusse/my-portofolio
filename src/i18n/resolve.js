import { DEFAULT_LANGUAGE, LANGUAGE_CODES, isLanguageCode } from './languages';

/**
 * Which language to show, from the three places a preference can come from.
 *
 * Pure so it can be tested without a DOM, and so the inline script in
 * public/index.html can mirror it exactly.
 *
 * KEEP IN SYNC with that script — it runs before this module loads, and a
 * disagreement shows up as a flash of the wrong direction on first paint.
 * src/prepaint.test.js fails if the two drift apart.
 */

// Codes the browser reports that are not codes we ship, but that have an
// obvious home. Chinese is the only real case: we ship one script.
const ALIASES = { zh: 'zh-Hans', 'zh-cn': 'zh-Hans', 'zh-sg': 'zh-Hans', 'zh-tw': 'zh-Hans', 'zh-hk': 'zh-Hans' };

const LOWER = new Map(LANGUAGE_CODES.map((code) => [code.toLowerCase(), code]));

/** One browser tag ("fr-CA") to a code we ship ("fr"), or null. */
function negotiateOne(tag) {
  if (typeof tag !== 'string' || tag === '') return null;
  const lower = tag.toLowerCase();

  if (ALIASES[lower]) return ALIASES[lower];
  if (LOWER.has(lower)) return LOWER.get(lower);

  const base = lower.split('-')[0];
  if (ALIASES[base]) return ALIASES[base];
  if (LOWER.has(base)) return LOWER.get(base);

  return null;
}

export function negotiate(languages = []) {
  for (const tag of languages) {
    const match = negotiateOne(tag);
    if (match) return match;
  }
  return null;
}

export function resolveLanguage({ search = '', stored = null, languages = [] } = {}) {
  const fromUrl = new URLSearchParams(search).get('lang');
  if (isLanguageCode(fromUrl)) return fromUrl;
  if (isLanguageCode(stored)) return stored;
  return negotiate(languages) || DEFAULT_LANGUAGE;
}
