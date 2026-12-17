// Interface design work, shown as its own section between the projects and
// the lab. Same shape of record as `projects` and `workflows`: an `id` the
// locale files key on, a `tone` that maps to a category hue, and plain strings.
//
// `link` is the public Figma URL. Leave it null until the file is shared —
// the card then renders without an "Open in Figma" control rather than
// pointing visitors at a file they cannot open.

export const designs = [
  {
    id: "portfolio-redesign",
    tone: "amber",
    title: "Portfolio — African redesign",
    kind: "Portfolio · 2026",
    summary:
      "A full redesign of this site: a warm earth palette, textile-inspired geometry, and a system that holds up across languages, themes and layouts.",
    scope: ["Desktop and mobile", "Six colour themes", "Four layouts", "UI kit"],
    tools: ["Figma", "Auto layout", "Variables", "Components"],
    link: null,
  },
  {
    id: "eventapp-redesign",
    tone: "blue",
    title: "EventApp — Redesign",
    kind: "Product · App redesign",
    summary:
      "Screens and flows for an event platform: discovery, ticketing, check-in and organiser tooling.",
    scope: ["Web app", "Screens and flows"],
    tools: ["Figma"],
    link: null,
  },
];
