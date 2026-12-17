// Interface design work, shown as its own section between the projects and
// the lab. Same shape of record as `projects` and `workflows`: an `id` the
// locale files key on, a `tone` that maps to a category hue, and plain strings.
//
// `link` is the public Figma URL. Leave it null until the file is shared —
// the card then renders without an "Open in Figma" control rather than
// pointing visitors at a file they cannot open.
//
// `inside` is the dash list in the detail view, `frames` the strip under the
// cover, and `system: true` adds the colour-and-type tab for a design that
// ships its own design system.

export const designs = [
  {
    id: "portfolio-redesign",
    tone: "amber",
    title: "Portfolio — African redesign",
    kind: "Portfolio · 2026",
    summary:
      "A full redesign of this site: a warm earth palette, textile-inspired geometry, and a system that holds up across languages, themes and layouts.",
    scope: ["Desktop", "Mobile", "6 themes", "4 layouts"],
    surfaces: "Desktop · Mobile",
    inside: [
      "Desktop and mobile homepages",
      "Six colour themes driven by variables",
      "Four layouts — Index, Gallery, Zine, Console",
      "English and French",
      "UI kit: modals, forms, feedback and graphs",
    ],
    frames: [
      { label: "Desktop", tile: "terracotta" },
      { label: "Mobile", tile: "ochre" },
      { label: "Menu", tile: "indigo" },
      { label: "UI kit", tile: "forest" },
    ],
    system: true,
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
    scope: ["Event app", "Screens and flows"],
    surfaces: "Web app",
    inside: [
      "Event discovery and ticket purchase",
      "Check-in for in-person and virtual sessions",
      "Organiser tools and admin screens",
    ],
    frames: [
      { label: "Discover", tile: "indigo" },
      { label: "Tickets", tile: "terracotta" },
      { label: "Check-in", tile: "forest" },
      { label: "Organiser", tile: "ochre" },
    ],
    tools: ["Figma"],
    link: null,
  },
];

// The palette and type the System tab shows. The hex values are the design
// file's own swatches, printed as data — they are labels, not styling.
export const DESIGN_SYSTEM = {
  colours: [
    ["Night", "night"],
    ["Bark", "bark"],
    ["Clay", "clay"],
    ["Terracotta", "terracotta"],
    ["Ochre", "ochre"],
    ["Sand", "sand"],
    ["Cream", "cream"],
    ["Muted", "muted"],
    ["Indigo", "indigo"],
    ["Forest", "forest"],
    ["Ink", "ink"],
    ["Dune", "dune"],
  ],
};
