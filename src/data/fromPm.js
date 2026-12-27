// Work added from Xcellence PM. Its "Website updates" page writes one file,
// from-pm.json, and nothing else in this repo. This turns that file into the
// same records as the hand-written ones in designs.js, lab.js and workflows.js.
//
// An entry that is broken or already here by hand is left out, so an update
// can never take the site down or show something twice.

import file from './from-pm.json';

const TONES = ['blue', 'amber', 'green', 'teal', 'plum'];
const TILES = ['indigo', 'terracotta', 'forest', 'ochre'];

const text = (value) => (typeof value === 'string' ? value.trim() : '');
const list = (value) => (Array.isArray(value) ? value.map(text).filter(Boolean) : []);
const webLink = (value) => (/^https:\/\/[^\s"'<>]+$/.test(text(value)) ? text(value) : null);

/** The entries that have an id, a title and a summary, each id once. */
const usable = (entries) => {
  const seen = new Set();
  return (Array.isArray(entries) ? entries : []).filter((entry) => {
    const ok = entry && text(entry.id) && text(entry.title) && text(entry.summary) && !seen.has(entry.id);
    if (ok) seen.add(entry.id);
    return ok;
  });
};

const year = (line) => /\b20\d\d\b/.exec(text(line))?.[0] || '';

export function toDesign(entry, index) {
  const inside = list(entry.points);
  return {
    id: entry.id,
    tone: TONES[index % TONES.length],
    title: text(entry.title),
    kind: text(entry.line) || 'Design',
    summary: text(entry.summary),
    scope: inside.slice(0, 3),
    surfaces: text(entry.line),
    inside,
    frames: inside.slice(0, 4).map((label, i) => ({ label: label.split(/[—,:(]/)[0].trim().slice(0, 24), tile: TILES[i] })),
    tools: list(entry.stack),
    link: webLink(entry.link),
  };
}

export function toApp(entry, index) {
  const stack = list(entry.stack);
  const demo = webLink(entry.link);
  return {
    id: entry.id,
    tone: TONES[index % TONES.length],
    status: demo ? 'live' : 'inProgress',
    name: text(entry.title),
    summary: text(entry.summary),
    started: year(entry.line),
    description: text(entry.summary),
    features: list(entry.points),
    log: [],
    stack: stack.slice(0, 4),
    fullStack: stack,
    links: demo ? { demo } : {},
  };
}

export function toWorkflow(entry, index) {
  const cadence = text(entry.line) || 'On demand';
  const stack = list(entry.stack);
  return {
    id: entry.id,
    tone: TONES[(index + 3) % TONES.length],
    name: text(entry.title),
    type: `${stack[0] || 'Automation'} workflow`,
    cadence,
    problem: text(entry.summary),
    // "Collect: reads eight job boards" is a step with its detail.
    stages: list(entry.points).map((point) => {
      const at = point.indexOf(':');
      return at > 0 && at < 40 ? { label: point.slice(0, at).trim(), detail: point.slice(at + 1).trim() } : { label: point, detail: '' };
    }),
    facts: [{ key: 'Trigger', value: cadence }, ...(stack.length ? [{ key: 'Built with', value: stack.join(', ') }] : [])],
    notes: [],
    stack,
  };
}

/** The hand-written records first, then what came from the file and isn't there yet. */
export function withPm(own, entries, convert, same) {
  const known = new Set(own.map(same).filter(Boolean));
  return [...own, ...usable(entries).map(convert).filter((record) => !known.has(same(record)))];
}

export const pmFile = file.format === 1 ? file : { designs: [], apps: [], workflows: [] };
