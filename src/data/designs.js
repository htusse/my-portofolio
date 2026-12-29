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

import { pmFile, toDesign, withPm } from './fromPm';

const ownDesigns = [
  {
    id: "portfolio-redesign",
    tone: "amber",
    title: "Portfolio — African redesign",
    kind: "Portfolio · 2026",
    summary:
      "A full redesign of this site: a warm earth palette, textile-inspired geometry, and a system that holds up across languages, colours and layouts.",
    scope: ["Desktop", "Mobile", "4 colours", "5 layouts"],
    surfaces: "Desktop · Mobile",
    inside: [
      "Desktop and mobile homepages",
      "Four colour palettes driven by variables",
      "Five layouts — Classic, Bento, Split screen, Cinematic, Editorial",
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
    link: "https://www.figma.com/design/L9aTQcgFsQ7dQ2agmsjAxY",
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
    link: "https://www.figma.com/design/ozVMfjojgjzdr5ACmxcZzH",
  },
  {
    id: "xcelpay-redesign",
    tone: "green",
    title: "PaidInRand — Redesign",
    kind: "Product · Invoicing app",
    summary:
      "An invoicing app for small South African businesses: a dashboard of what is owed, a four-step invoice builder, clients and company settings, with rand by default and VAT optional.",
    scope: ["Mobile", "Desktop", "Invoice PDF"],
    surfaces: "Mobile · Desktop · A4 PDF",
    inside: [
      "Dashboard with outstanding, overdue and paid this month",
      "Invoice list, filters and status pills — draft, sent, paid, overdue",
      "Four-step invoice builder — client, items, terms, review",
      "Invoice preview and the A4 PDF it prints to",
      "Clients and company settings, with VAT on or off",
      "Empty, error and first-run states",
    ],
    frames: [
      { label: "Dashboard", tile: "forest" },
      { label: "New invoice", tile: "indigo" },
      { label: "Invoice PDF", tile: "terracotta" },
      { label: "Settings", tile: "ochre" },
    ],
    tools: ["Figma", "Auto layout", "Variables", "Components"],
    link: "https://www.figma.com/design/RA3onyKXTkAq3CL6hGMUqZ",
  },
  {
    id: "xcelcv-redesign",
    tone: "blue",
    title: "XcelCV — Redesign",
    kind: "Product · Resume builder",
    summary:
      "A free resume and cover letter builder: ten templates, a built-in ATS checker and a live preview beside the form, in light and dark.",
    scope: ["Mobile", "Desktop", "Light", "Dark"],
    surfaces: "Mobile · Desktop · Light and dark",
    inside: [
      "Home, sign-in, registration and password reset",
      "Dashboard to pick up where you left off",
      "Resume builder — edit, live preview, design and section order",
      "Template gallery with ten templates",
      "Cover letter builder and lists",
      "ATS checker, settings and a 404 page",
    ],
    frames: [
      { label: "Builder", tile: "indigo" },
      { label: "Templates", tile: "ochre" },
      { label: "ATS check", tile: "forest" },
      { label: "Dark", tile: "terracotta" },
    ],
    tools: ["Figma", "Auto layout", "Variables", "Light and dark modes"],
    link: "https://www.figma.com/design/FoFricLcz96dCAiXCXgDct",
  },
  {
    id: "xtech-website-redesign",
    tone: "amber",
    title: "Xcellence Tech — Website redesign",
    kind: "Website · Software studio",
    summary:
      "The marketing site for a Pretoria software studio: a services and work story told through eight case studies, plus a blog with a small admin to publish it.",
    scope: ["Desktop", "Mobile", "8 case studies"],
    surfaces: "Desktop · Mobile",
    inside: [
      "Home, services, about, work and contact",
      "Eight case studies — problem, what was built, stack and result",
      "Blog and blog post",
      "Admin — sign in, posts, edit and delete",
      "Contact form states — sending, missing details, not sent, sent",
      "Privacy, terms and 404",
    ],
    frames: [
      { label: "Home", tile: "indigo" },
      { label: "Case study", tile: "ochre" },
      { label: "Blog", tile: "forest" },
      { label: "Admin", tile: "terracotta" },
    ],
    tools: ["Figma", "Auto layout", "Variables", "Components"],
    link: "https://www.figma.com/design/5FDNVGq95gq0BsmumV6XYj",
  },
];

export const designs = withPm(ownDesigns, pmFile.designs, toDesign, (design) => design.link);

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
