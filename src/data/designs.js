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
    title: "This portfolio",
    kind: "Personal site",
    summary: "The site you are on. Warm earth colours and patterns borrowed from African textiles, drawn so that they work in every colour, layout and language.",
    scope: ["Desktop", "Mobile", "4 colours", "5 layouts"],
    surfaces: "Desktop · Mobile",
    inside: [
      "Desktop and mobile homepages",
      "Four colour palettes: Savanna, Baobab, Indigo and Ember",
      "Five layouts: Classic, Bento, Split screen, Cinematic and Editorial",
      "English and French",
      "Pop-ups, forms, messages and graphs",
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
    title: "EventApp",
    kind: "Event platform",
    summary: "Screens for finding an event, buying a ticket, checking in at the door and running it all as an organiser.",
    scope: ["Event app", "Screens and flows"],
    surfaces: "Web app",
    inside: [
      "Finding an event and buying a ticket",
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
    title: "PaidInRand",
    kind: "Invoicing app",
    summary: "Invoicing for small South African businesses. You see what you are owed as soon as you open it, and a new invoice takes four steps. Amounts are in rand and VAT is optional.",
    scope: ["Mobile", "Desktop", "Invoice PDF"],
    surfaces: "Mobile · Desktop · A4 PDF",
    inside: [
      "Dashboard with outstanding, overdue and paid this month",
      "Invoice list with filters, marked draft, sent, paid or overdue",
      "New invoice in four steps: client, items, terms, review",
      "Invoice preview and the A4 PDF it prints to",
      "Clients and company settings, with VAT on or off",
      "Empty, error and first-run screens",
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
    title: "XcelCV",
    kind: "CV builder",
    summary: "A free CV and cover letter builder. You type on one side and see the page on the other, pick from ten templates, and check the result against an ATS before you apply.",
    scope: ["Mobile", "Desktop", "Light", "Dark"],
    surfaces: "Mobile · Desktop · Light and dark",
    inside: [
      "Home, sign-in, registration and password reset",
      "Dashboard to pick up where you left off",
      "CV builder with live preview, design and section order",
      "Gallery of ten templates",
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
    title: "Xcellence Tech",
    kind: "Company website",
    summary: "The website of my software company in Pretoria. Eight case studies show the work, and a blog comes with its own small admin.",
    scope: ["Desktop", "Mobile", "8 case studies"],
    surfaces: "Desktop · Mobile",
    inside: [
      "Home, services, about, work and contact",
      "Eight case studies: the problem, what was built, the stack and the result",
      "Blog and blog post",
      "Admin to sign in and write, edit or delete posts",
      "Contact form while sending, with missing details, failed and sent",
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

// What each design added from Xcellence PM is, in a word or two. The app only
// sends "Product · year", which reads the same on every card.
const PM_KINDS = {
  "pm-design-3ac45fda-8fb4-4dc6-8fd1-6d5b8dea2473": "School software",
  "pm-design-75af4422-edbb-48eb-a9c1-828fb5a6ae01": "App for creators",
  "pm-design-987ce4ee-0359-46d3-a89c-4a755b652228": "Website checker",
  "pm-design-b9dd185b-e0dc-4ee6-9b5a-2f69cba89d16": "Till and back office",
  "pm-design-e9632567-7115-4efc-a7eb-b24ce23cb4f1": "Apartment rentals",
};

export const designs = withPm(ownDesigns, pmFile.designs, toDesign, (design) => design.link)
  .map((design) => (PM_KINDS[design.id] ? { ...design, kind: PM_KINDS[design.id] } : design));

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
