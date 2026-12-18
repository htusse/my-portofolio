// Drawn cover art: a small diagram of each project on a woven tile, used in
// place of a screenshot wherever a project is listed. Screenshots still live
// in the project modal.
//
// Every drawing sits on a 300 x 170 board. A shape is
//   ['r', x, y, w, h, colour, radius?, opacity?]   a rectangle
//   ['e', x, y, d, colour, opacity?]               a circle of diameter d
// and `colour` names a --cover-* token (see App.css), so the art never
// changes with the theme.

const rows = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).flat();

const browser = (body) => [
  ['r', 10, 0, 280, 170, 'ink', 10],
  ['r', 10, 16, 280, 154, body, 0],
  ['e', 18, 5, 6, 'terracotta'],
  ['e', 27, 5, 6, 'ochre'],
  ['e', 36, 5, 6, 'cream'],
];

const phone = [
  ['r', 109, 3, 82, 164, 'ink', 14],
  ['r', 113, 7, 74, 156, 'cream', 11],
  ['r', 135, 10, 30, 4, 'ink', 2],
];

export const COVER_ART = {
  // An online shop: dark nav, search, a welcome banner, a product row.
  shop: [
    ...browser('cream'),
    ['r', 10, 16, 280, 16, 'ink', 0, 0.92],
    ['r', 18, 20, 14, 8, 'cream', 2],
    ...rows(4, (i) => [['r', 84 + i * 26, 23, 18, 3, 'cream', 1, 0.55]]),
    ...rows(3, (i) => [['e', 248 + i * 12, 20, 8, 'cream']]),
    ['r', 22, 40, 256, 12, 'ink', 6, 0.08],
    ['r', 22, 60, 256, 52, 'ink', 6, 0.05],
    ['r', 34, 70, 30, 30, 'ink', 7],
    ['r', 84, 70, 70, 8, 'forest', 2, 0.5],
    ['r', 84, 82, 80, 8, 'forest', 2, 0.5],
    ['r', 84, 94, 40, 8, 'forest', 2, 0.5],
    ['r', 176, 70, 60, 6, 'ink', 2],
    ['r', 176, 81, 84, 4, 'ink', 2, 0.35],
    ['r', 176, 92, 92, 10, 'forest', 5, 0.5],
    ...rows(4, (i) => [
      ['r', 22 + i * 66, 120, 58, 42, 'ink', 5, 0.07],
      ['r', 36 + i * 66, 127, 30, 18, ['terracotta', 'ochre', 'indigo', 'forest'][i], 3],
      ['r', 30 + i * 66, 151, 34, 3, 'ink', 1, 0.4],
    ]),
  ],

  // A ride-hailing sign-in: logo badge, two fields, a button.
  vaya: [
    ...phone,
    ['e', 134, 24, 32, 'ink'],
    ['r', 130, 36, 40, 9, 'indigo', 2],
    ['r', 128, 66, 44, 5, 'indigo', 2],
    ['r', 124, 75, 52, 3, 'ink', 1, 0.3],
    ['r', 121, 88, 58, 10, 'ink', 3, 0.1],
    ['r', 121, 102, 58, 10, 'ink', 3, 0.1],
    ['r', 123, 117, 54, 11, 'indigo', 6],
    ['r', 125, 135, 50, 1.5, 'indigo', 0, 0.5],
    ['e', 144, 141, 12, 'ochre'],
  ],

  // A chat bot: a conversation card wired to the services around it.
  whatsapp: [
    ...rows(3, (i) => [
      ['r', 30, 38 + i * 40, 18, 18, 'cream', 5],
      ['r', 48, 46 + i * 40, 52, 2, 'cream', 0, 0.6],
    ]),
    ...rows(2, (i) => [
      ['r', 252, 56 + i * 46, 18, 18, 'cream', 5],
      ['r', 200, 64 + i * 46, 52, 2, 'cream', 0, 0.6],
    ]),
    ['r', 100, 8, 100, 154, 'cream', 12],
    ['r', 108, 18, 58, 18, 'ink', 6, 0.1],
    ['r', 140, 42, 52, 14, 'forest', 6, 0.8],
    ['r', 108, 62, 66, 24, 'ink', 6, 0.1],
    ['r', 108, 92, 36, 10, 'ink', 5, 0.14],
    ['r', 148, 92, 28, 10, 'ink', 5, 0.14],
    ['r', 108, 106, 42, 10, 'ink', 5, 0.14],
    ['r', 148, 124, 44, 14, 'forest', 6, 0.8],
  ],

  // A poster editor: tool strip, canvas with a selected image, layers.
  poster: [
    ['r', 14, 22, 22, 126, 'cream', 6, 0.92],
    ...rows(5, (i) => [['r', 19, 28 + i * 23, 12, 12, i ? 'ink' : 'indigo', 3, i ? 0.15 : 1]]),
    ['r', 46, 10, 150, 150, 'cream', 8],
    ['r', 58, 24, 96, 12, 'ink', 3],
    ['r', 58, 40, 64, 6, 'indigo', 2, 0.6],
    ['r', 58, 54, 126, 54, 'ochre', 2],
    ['e', 55, 51, 6, 'indigo'],
    ['e', 181, 51, 6, 'indigo'],
    ['e', 55, 105, 6, 'indigo'],
    ['e', 181, 105, 6, 'indigo'],
    ['r', 58, 118, 126, 5, 'ink', 2, 0.15],
    ['r', 58, 128, 88, 5, 'ink', 2, 0.15],
    ['r', 206, 22, 82, 104, 'cream', 6, 0.92],
    ...rows(5, (i) => [
      ['r', 212, 30 + i * 18, 8, 8, 'indigo', 2],
      ['r', 224, 32 + i * 18, 40 + (i % 3) * 8, 4, 'ink', 2, 0.2],
    ]),
    ...rows(4, (i) => [['e', 222 + i * 15, 136, 11, ['terracotta', 'ochre', 'forest', 'cream'][i]]]),
  ],

  // A brand app sign-in: green header, product shot, form.
  cricutApp: [
    ...phone,
    ['r', 113, 7, 74, 62, 'forest', 11, 0.25],
    ['r', 135, 10, 30, 4, 'ink', 2],
    ['r', 120, 18, 36, 9, 'forest', 3],
    ['r', 124, 36, 50, 14, 'cream', 3],
    ['r', 132, 48, 34, 12, 'ink', 3, 0.2],
    ['r', 120, 78, 40, 4, 'ink', 2],
    ['r', 120, 85, 28, 3, 'ink', 1, 0.4],
    ['r', 120, 94, 60, 8, 'ink', 4, 0.1],
    ['r', 120, 105, 60, 8, 'ink', 4, 0.1],
    ['r', 136, 119, 28, 8, 'forest', 4],
    ['r', 138, 133, 10, 8, 'ink', 2, 0.15],
    ['r', 152, 133, 10, 8, 'ink', 2],
    ['r', 118, 150, 64, 3, 'ink', 1, 0.25],
  ],

  // A wishlist builder on a laptop: form on the left, the card on the right.
  cricutWish: [
    ['r', 40, 10, 220, 130, 'ink', 8],
    ['r', 46, 16, 208, 118, 'cream', 3],
    ['r', 26, 140, 248, 8, 'cream', 3, 0.85],
    ['r', 132, 22, 36, 8, 'forest', 3],
    ['r', 118, 33, 64, 5, 'ink', 2],
    ['r', 100, 42, 100, 3, 'ink', 1, 0.3],
    ['r', 138, 49, 24, 6, 'forest', 3],
    ['r', 58, 62, 52, 7, 'ink', 2, 0.1],
    ['r', 58, 72, 52, 7, 'ink', 2, 0.1],
    ['r', 58, 82, 52, 22, 'ink', 2, 0.1],
    ['r', 58, 108, 52, 7, 'forest', 3, 0.6],
    ['r', 58, 118, 52, 7, 'forest', 3, 0.6],
    ['r', 118, 66, 58, 30, 'ink', 3, 0.25],
    ['r', 126, 100, 42, 6, 'forest', 3],
    ['r', 118, 112, 58, 16, 'terracotta', 8],
    ['r', 184, 62, 60, 68, 'forest', 4],
    ['r', 192, 68, 44, 4, 'cream', 2],
  ],

  // A data table exported to a spreadsheet file.
  strapi: [
    ['r', 16, 22, 168, 126, 'cream', 8],
    ['r', 16, 22, 168, 18, 'ink', 8, 0.1],
    ...rows(4, (i) => [['r', 26 + i * 40, 28, 26 + (i % 2) * 6, 5, 'indigo', 2, 0.7]]),
    ...rows(5, (r) => rows(4, (c) => [['r', 26 + c * 40, 50 + r * 17, 22 + ((r + c) % 3) * 6, 4, 'ink', 2, 0.16]])),
    ...rows(4, (i) => [['r', 194 + i * 9, 84, 5, 2, 'cream', 0, 0.85]]),
    ['r', 230, 80, 6, 10, 'cream', 1],
    ['r', 244, 40, 46, 90, 'cream', 6],
    ['r', 276, 40, 14, 14, 'ink', 0, 0.12],
    ['r', 250, 66, 30, 3, 'ink', 1, 0.18],
    ['r', 250, 74, 22, 3, 'ink', 1, 0.18],
    ['r', 250, 82, 32, 3, 'ink', 1, 0.18],
    ['r', 250, 104, 30, 12, 'forest', 3],
  ],

  // A dark landing page: nav, a three-line headline, two buttons.
  event: [
    ...browser('night'),
    ['r', 18, 22, 34, 4, 'cream', 1, 0.8],
    ...rows(5, (i) => [['r', 86 + i * 26, 22, 18, 3, 'cream', 1, 0.5]]),
    ['e', 264, 19, 10, 'indigo'],
    ['r', 112, 46, 76, 9, 'cream', 5, 0.15],
    ['r', 90, 62, 120, 12, 'cream', 3],
    ['r', 104, 78, 92, 12, 'cream', 3],
    ['r', 98, 94, 104, 12, 'indigo', 3],
    ['r', 100, 114, 100, 3, 'cream', 1, 0.5],
    ['r', 112, 121, 76, 3, 'cream', 1, 0.5],
    ['r', 104, 134, 44, 13, 'indigo', 5],
    ['r', 152, 134, 40, 13, 'cream', 5, 0.15],
  ],

  // This site: the name, the lede, two buttons and the recent-work card.
  portfolio: [
    ...browser('night'),
    ['r', 22, 26, 10, 10, 'terracotta', 3],
    ...rows(4, (i) => [['r', 120 + i * 24, 29, 16, 3, 'cream', 1, 0.5]]),
    ['r', 252, 26, 26, 9, 'ochre', 3],
    ['r', 22, 52, 60, 4, 'ochre', 1],
    ['r', 22, 64, 86, 20, 'cream', 3],
    ['r', 22, 88, 70, 20, 'cream', 3],
    ['r', 22, 118, 110, 3, 'cream', 1, 0.5],
    ['r', 22, 125, 90, 3, 'cream', 1, 0.5],
    ['r', 22, 138, 44, 13, 'terracotta', 5],
    ['r', 70, 138, 40, 13, 'cream', 5, 0.15],
    ['r', 168, 50, 110, 104, 'ink', 8],
    ['r', 168, 50, 110, 34, 'terracotta', 8],
    ...rows(4, (i) => [['r', 176, 94 + i * 14, 60 + (i % 2) * 20, 4, 'cream', 1, 0.6]]),
  ],

  // No drawing — the woven tile alone (the recent-work card's header).
  // An invoicing dashboard: dark sidebar with a bright "new" button, a dark
  // outstanding-balance card, two stat cards, and an invoice table with
  // status pills.
  invoices: [
    ...browser('cream'),
    ['r', 10, 16, 62, 154, 'night', 0],
    ['r', 18, 24, 34, 6, 'cream', 2],
    ['r', 18, 38, 46, 10, 'ochre', 5],
    ...rows(4, (i) => [['r', 18, 58 + i * 12, 38, 4, 'cream', 2, i === 0 ? 0.9 : 0.4]]),
    ['r', 82, 24, 60, 8, 'ink', 2],
    ['r', 82, 40, 64, 34, 'night', 5],
    ['r', 88, 48, 26, 3, 'cream', 1, 0.5],
    ['r', 88, 56, 44, 8, 'cream', 2],
    ['r', 152, 40, 60, 34, 'ink', 5, 0.06],
    ['r', 158, 48, 16, 3, 'terracotta', 1],
    ['r', 158, 56, 40, 7, 'ink', 2, 0.7],
    ['r', 218, 40, 62, 34, 'ink', 5, 0.06],
    ['r', 224, 48, 16, 3, 'forest', 1],
    ['r', 224, 56, 40, 7, 'ink', 2, 0.7],
    ...rows(5, (i) => [
      ['r', 82, 84 + i * 16, 198, 13, 'ink', 3, 0.05],
      ['r', 88, 89 + i * 16, 52, 3, 'ink', 1, 0.6],
      ['r', 196, 87 + i * 16, 26, 7, ['muted', 'indigo', 'terracotta', 'forest', 'forest'][i], 4, 0.55],
      ['r', 246, 89 + i * 16, 28, 3, 'ink', 1, 0.6],
    ]),
  ],

  // A resume builder: section checklist, the form being filled in, and the
  // live page preview beside it.
  resume: [
    ...browser('sand'),
    ['r', 18, 24, 62, 138, 'cream', 5],
    ['r', 24, 30, 40, 4, 'ink', 2],
    ['r', 24, 39, 50, 3, 'indigo', 2],
    ...rows(7, (i) => [
      ['e', 24, 50 + i * 14, 7, i < 3 ? 'forest' : 'dune'],
      ['r', 35, 52 + i * 14, 34, 3, 'ink', 1, i === 3 ? 0.9 : 0.4],
    ]),
    ['r', 88, 24, 96, 138, 'cream', 5],
    ['r', 96, 32, 50, 7, 'ink', 2],
    ['r', 96, 46, 80, 26, 'ink', 4, 0.06],
    ['r', 96, 78, 38, 10, 'ink', 3, 0.08],
    ['r', 138, 78, 38, 10, 'ink', 3, 0.08],
    ['r', 96, 94, 80, 10, 'ink', 3, 0.08],
    ['r', 96, 110, 80, 28, 'ink', 3, 0.08],
    ['r', 140, 146, 36, 10, 'indigo', 4],
    ['r', 192, 24, 90, 138, 'dune', 5, 0.6],
    ['r', 200, 32, 74, 122, 'cream', 2],
    ['r', 206, 39, 40, 5, 'indigo', 1],
    ['r', 206, 48, 56, 2, 'ink', 1, 0.4],
    ...rows(9, (i) => [['r', 206, 58 + i * 10, i % 3 === 0 ? 30 : 60, 2, 'ink', 1, i % 3 === 0 ? 0.75 : 0.3]]),
  ],

  // A studio website: dark hero with a serif headline, an amber call to
  // action and a phone beside it, a client strip, then a light case-study
  // card.
  studio: [
    ...browser('night'),
    ['r', 18, 22, 40, 5, 'cream', 2],
    ...rows(4, (i) => [['r', 150 + i * 20, 23, 14, 3, 'cream', 1, 0.5]]),
    ['r', 246, 20, 36, 9, 'ochre', 4],
    ['r', 22, 44, 34, 2, 'ochre', 1, 0.8],
    ['r', 22, 52, 116, 10, 'cream', 2],
    ['r', 22, 66, 98, 10, 'cream', 2],
    ['r', 22, 80, 108, 10, 'cream', 2],
    ['r', 22, 96, 110, 3, 'cream', 1, 0.4],
    ['r', 22, 102, 96, 3, 'cream', 1, 0.4],
    ['r', 22, 112, 34, 10, 'ochre', 4],
    ['r', 62, 115, 26, 3, 'muted', 1],
    ['r', 162, 40, 118, 86, 'bark', 6],
    ['r', 178, 46, 34, 70, 'ink', 7],
    ['r', 181, 51, 28, 60, 'muted', 4, 0.6],
    ...rows(4, (i) => [['r', 184, 56 + i * 12, 22, 7, i === 1 ? 'ochre' : 'cream', 2, 0.8]]),
    ['r', 222, 58, 48, 40, 'ink', 4],
    ...rows(3, (i) => [['r', 228, 64 + i * 10, 36, 4, 'cream', 1, 0.6]]),
    ['r', 10, 132, 280, 14, 'bark', 0],
    ...rows(5, (i) => [['r', 52 + i * 44, 137, 30, 4, 'cream', 1, 0.7]]),
    ['r', 10, 146, 280, 24, 'sand', 0],
    ['r', 22, 152, 70, 6, 'ink', 2],
  ],

  none: [],

  // Fallbacks by kind of product.
  site: [
    ...browser('cream'),
    ['r', 22, 26, 30, 5, 'ink', 2],
    ...rows(4, (i) => [['r', 180 + i * 26, 27, 18, 3, 'ink', 1, 0.35]]),
    ['r', 22, 48, 120, 12, 'ink', 3],
    ['r', 22, 66, 90, 6, 'ink', 2, 0.35],
    ['r', 22, 82, 52, 16, 'terracotta', 8],
    ['r', 168, 44, 110, 64, 'ochre', 6],
    ...rows(3, (i) => [['r', 22 + i * 88, 120, 80, 40, 'ink', 5, 0.1]]),
  ],
  app: [
    ...phone,
    ['r', 120, 22, 60, 36, 'ochre', 6],
    ['r', 120, 66, 44, 5, 'ink', 2],
    ['r', 120, 75, 58, 3, 'ink', 1, 0.3],
    ['r', 120, 82, 40, 3, 'ink', 1, 0.3],
    ['r', 120, 94, 28, 28, 'ink', 5, 0.1],
    ['r', 152, 94, 28, 28, 'ink', 5, 0.1],
    ['r', 120, 132, 60, 12, 'terracotta', 6],
  ],
};

// Which drawing and which tile each record wears, keyed by its `id`.
export const COVERS = {
  'secret-sale': { art: 'shop', tile: 'indigo' },
  'whatsapp-bot': { art: 'whatsapp', tile: 'forest' },
  'poster-builder': { art: 'poster', tile: 'ochre' },
  'cricut-wishlist': { art: 'cricutWish', tile: 'clay' },
  'vaya-x': { art: 'vaya', tile: 'terracotta' },
  'cricut-ambassador': { art: 'cricutApp', tile: 'indigo' },
  'rectron-summit': { art: 'app', tile: 'forest' },
  jacasa: { art: 'site', tile: 'ochre' },
  'jaride-eat': { art: 'site', tile: 'terracotta' },
  esorpa: { art: 'site', tile: 'clay' },
  jaride: { art: 'site', tile: 'indigo' },
  'strapi-excel-exporter': { art: 'strapi', tile: 'terracotta' },
  'strapi-ambassador-dashboard': { art: 'site', tile: 'forest' },
  'strapi-email-plugin': { art: 'site', tile: 'ochre' },
  'comic-con-africa': { art: 'app', tile: 'indigo' },
  joj: { art: 'app', tile: 'terracotta' },
  'equity-bank-portal': { art: 'site', tile: 'clay' },
  // designs
  'portfolio-redesign': { art: 'portfolio', tile: 'terracotta' },
  'eventapp-redesign': { art: 'event', tile: 'indigo' },
  'xcelpay-redesign': { art: 'invoices', tile: 'forest' },
  'xcelcv-redesign': { art: 'resume', tile: 'indigo' },
  'xtech-website-redesign': { art: 'studio', tile: 'ochre' },
  // lab
  eventapp: { art: 'event', tile: 'indigo' },
};

const FALLBACK = { art: 'site', tile: 'terracotta' };

export const coverFor = (id) => COVERS[id] || FALLBACK;
