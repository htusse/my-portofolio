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

  // Attendance register: one learner a row, with present / late / absent.
  register: [
    ...browser('cream'),
    ['r', 10, 16, 280, 16, 'forest', 0], ['r', 18, 21, 26, 6, 'cream', 2],
    ...rows(4, (i) => [['r', 150 + i * 32, 23, 22, 3, 'cream', 1, i === 0 ? 1 : 0.55]]),
    ['r', 22, 41, 78, 8, 'ink', 2], ['r', 22, 53, 52, 3, 'ink', 1, 0.35],
    ['r', 226, 41, 52, 14, 'terracotta', 7], ['r', 237, 47, 30, 3, 'cream', 1],
    ...rows(5, (i) => { const m = [0, 0, 1, 0, 2][i]; return [
      ['r', 22, 64 + i * 20, 256, 17, 'ink', 4, 0.05],
      ['e', 28, 67.5 + i * 20, 10, ['ochre', 'indigo', 'terracotta', 'forest', 'clay'][i]],
      ['r', 44, 71 + i * 20, [62, 48, 70, 54, 60][i], 3, 'ink', 1, 0.65],
      ...rows(3, (k) => [['r', 184 + k * 31, 67.5 + i * 20, 27, 10, k === m ? ['forest', 'ochre', 'terracotta'][k] : 'ink', 5, k === m ? 1 : 0.1]]),
    ]; }),
  ],

  // Deal board: a column a stage, cards with brand, fee and work.
  deals: [
    ...browser('cream'),
    ['r', 10, 16, 50, 154, 'sand', 0], ['e', 18, 24, 9, 'terracotta'], ['r', 30, 27, 22, 3, 'ink', 1],
    ['r', 17, 40, 36, 10, 'terracotta', 5],
    ...rows(6, (i) => [['r', 18, 60 + i * 12, [24, 30, 28, 20, 28, 26][i], 3, i === 3 ? 'terracotta' : 'ink', 1, i === 3 ? 1 : 0.35]]),
    ['r', 70, 25, 58, 8, 'ink', 2], ['r', 242, 24, 38, 11, 'ink', 5],
    ...rows(4, (c) => [['r', 70 + c * 53, 43, 49, 120, 'ink', 5, 0.06], ['r', 75 + c * 53, 49, 26, 6, ['ochre', 'indigo', 'terracotta', 'forest'][c], 3]]),
    ...[[0, 0], [0, 1], [1, 0], [1, 1], [1, 2], [2, 0], [3, 0], [3, 1]].flatMap(([c, r]) => { const x = 74 + c * 53, y = 60 + r * 34; return [
      ['r', x, y, 41, 30, 'dune', 4, 0.75], ['e', x + 4, y + 4, 7, ['indigo', 'forest', 'terracotta'][(c + r) % 3]],
      ['r', x + 14, y + 6, 20, 3, 'ink', 1, 0.45], ['r', x + 4, y + 15, 26, 5, 'ink', 2], ['r', x + 4, y + 23, 32, 2, 'ink', 1, 0.35]]; }),
  ],

  // Audit report: the score on the right, findings by severity on the left.
  audit: [
    ...browser('cream'),
    ['r', 10, 16, 280, 16, 'sand', 0], ['r', 18, 20, 8, 8, 'terracotta', 2], ['r', 30, 22, 36, 4, 'ink', 1],
    ...rows(4, (i) => [['r', 150 + i * 32, 22, 20, 4, i === 3 ? 'terracotta' : 'ink', 1, i === 3 ? 1 : 0.35]]),
    ['r', 22, 41, 90, 9, 'ink', 2], ['r', 22, 54, 64, 3, 'ink', 1, 0.35],
    ...rows(4, (i) => { const c = ['terracotta', 'terracotta', 'ochre', 'forest'][i], y = 65 + i * 25; return [
      ['r', 22, y, 156, 21, 'ink', 3, 0.06], ['r', 22, y, 4, 21, c, 1],
      ['r', 32, y + 4, 24, 3, c, 1], ['r', 32, y + 11, [104, 86, 112, 72][i], 4, 'ink', 1, 0.7]]; }),
    ['r', 188, 41, 90, 121, 'night', 6], ['e', 206, 51, 54, 'ochre'], ['e', 212, 57, 42, 'night'],
    ['r', 221, 72, 24, 9, 'cream', 2], ['r', 226, 85, 14, 3, 'cream', 1, 0.5],
    ...rows(4, (i) => [['r', 198, 115 + i * 11, 70, 4, 'cream', 2, 0.18], ['r', 198, 115 + i * 11, [30, 46, 58, 38][i], 4, ['terracotta', 'ochre', 'forest', 'ochre'][i], 2]]),
  ],

  // Owner's day: today's sales, sales by hour, branches, best sellers.
  sales: [
    ...browser('cream'),
    ['r', 10, 16, 50, 154, 'night', 0], ['r', 18, 24, 10, 10, 'ochre', 2], ['r', 32, 27, 20, 4, 'cream', 1],
    ...rows(7, (i) => [['r', 18, 46 + i * 13, [28, 22, 32, 26, 30, 20, 26][i], 4, 'cream', 1, i === 0 ? 1 : 0.4]]),
    ['r', 70, 25, 210, 74, 'ink', 6, 0.06], ['r', 80, 33, 40, 3, 'ink', 1, 0.4], ['r', 80, 41, 74, 12, 'ink', 2],
    ['r', 162, 42, 34, 10, 'forest', 5],
    ...rows(12, (i) => { const h = [8, 12, 18, 24, 30, 34, 28, 22, 26, 32, 20, 10][i]; return [['r', 80 + i * 16, 94 - h, 12, h, i === 5 ? 'terracotta' : 'indigo', 2, i === 5 ? 1 : 0.55]]; }),
    ...rows(3, (i) => [['r', 70 + i * 47, 107, 43, 55, 'ink', 5, 0.06], ['r', 76 + i * 47, 114, 24, 3, 'ink', 1, 0.45], ['r', 76 + i * 47, 122, 30, 7, 'ink', 2, 0.85],
      ['r', 76 + i * 47, 150, 31, 4, 'ink', 2, 0.12], ['r', 76 + i * 47, 150, [26, 18, 12][i], 4, ['forest', 'ochre', 'terracotta'][i], 2]]),
    ['r', 211, 107, 69, 55, 'ink', 5, 0.06],
    ...rows(4, (i) => [['r', 217, 115 + i * 12, [32, 26, 30, 20][i], 3, 'ink', 1, 0.6], ['r', 260, 115 + i * 12, 14, 3, 'ink', 1, 0.35]]),
  ],

  // Search results: verified homes on the left, prices on the map.
  rentals: [
    ...browser('cream'),
    ['r', 18, 22, 22, 6, 'forest', 2], ['r', 84, 20, 100, 11, 'ink', 5, 0.1], ['r', 92, 24, 56, 3, 'ink', 1, 0.5], ['e', 172, 21, 9, 'forest'], ['e', 268, 20, 11, 'ochre'],
    ...rows(4, (i) => { const x = 20 + (i % 2) * 78, y = 38 + Math.floor(i / 2) * 64; return [
      ['r', x, y, 70, 38, ['ochre', 'terracotta', 'indigo', 'dune'][i], 5],
      ['r', x + 14, y + 12, 20, 26, 'cream', 0, 0.75], ['r', x + 38, y + 20, 18, 18, 'cream', 0, 0.5],
      ...rows(4, (k) => [['r', x + 18 + (k % 2) * 7, y + 17 + Math.floor(k / 2) * 8, 4, 4, 'ink', 0, 0.45]]),
      ['r', x + 4, y + 4, 24, 7, 'forest', 3],
      ['r', x, y + 43, 48, 4, 'ink', 1, 0.8], ['r', x, y + 51, 30, 3, 'ink', 1, 0.35], ['r', x + 52, y + 43, 18, 4, 'forest', 1]]; }),
    ['r', 178, 38, 104, 124, 'forest', 6, 0.18], ['r', 178, 74, 104, 5, 'cream', 0], ['r', 178, 122, 104, 5, 'cream', 0], ['r', 212, 38, 5, 124, 'cream', 0], ['r', 252, 38, 5, 124, 'cream', 0],
    ...rows(5, (i) => { const [x, y] = [[186, 54], [226, 60], [222, 96], [186, 102], [252, 134]][i]; return [['r', x, y, 26, 12, i === 2 ? 'terracotta' : 'ink', 6], ['r', x + 6, y + 4.5, 14, 3, 'cream', 1]]; }),
  ],

  // An invoice on paper and the invoice list on a phone.
  invoicePhone: [
    ['r', 34, 6, 124, 158, 'cream', 6], ['r', 34, 6, 124, 6, 'forest', 3],
    ['r', 46, 22, 20, 20, 'forest', 4], ['r', 104, 23, 42, 8, 'ink', 2], ['r', 118, 35, 28, 3, 'ink', 1, 0.35],
    ['r', 46, 52, 44, 3, 'ink', 1, 0.6], ['r', 46, 59, 32, 3, 'ink', 1, 0.3],
    ['r', 46, 72, 100, 9, 'ink', 2, 0.85],
    ...rows(3, (i) => [['r', 46, 88 + i * 12, [50, 40, 46][i], 3, 'ink', 1, 0.5], ['r', 122, 88 + i * 12, 24, 3, 'ink', 1, 0.5], ['r', 46, 95 + i * 12, 100, 1, 'ink', 0, 0.12]]),
    ['r', 90, 130, 56, 14, 'forest', 3], ['r', 108, 135, 32, 4, 'cream', 1],
    ['r', 176, 10, 90, 150, 'ink', 14], ['r', 180, 14, 82, 142, 'cream', 11], ['r', 205, 17, 32, 4, 'ink', 2],
    ['r', 188, 30, 66, 38, 'night', 6], ['r', 195, 38, 26, 3, 'cream', 1, 0.5], ['r', 195, 47, 46, 9, 'cream', 2],
    ...rows(4, (i) => [['r', 188, 75 + i * 15, 66, 12, 'ink', 3, 0.06], ['r', 192, 79.5 + i * 15, [26, 20, 28, 22][i], 3, 'ink', 1, 0.6], ['r', 231, 77.5 + i * 15, 19, 7, ['forest', 'forest', 'ochre', 'forest'][i], 3]]),
    ['r', 188, 138, 66, 12, 'ochre', 6],
  ],

  // The builder: numbered sections, the form, the live preview.
  builder: [
    ...browser('cream'),
    ['r', 18, 22, 40, 4, 'ink', 1], ['r', 112, 20, 52, 9, 'dune', 4], ['r', 114, 21, 24, 7, 'cream', 3], ['r', 236, 20, 44, 9, 'indigo', 4],
    ['r', 10, 34, 280, 1, 'ink', 0, 0.15],
    ['r', 18, 42, 58, 3, 'ink', 1, 0.15], ['r', 18, 42, 24, 3, 'forest', 1],
    ...rows(6, (i) => [...(i === 2 ? [['r', 15, 51 + 2 * 18, 64, 15, 'indigo', 4, 0.15]] : []), ['e', 19, 54 + i * 18, 9, i < 2 ? 'forest' : i === 2 ? 'indigo' : 'dune'], ['r', 33, 57 + i * 18, [34, 28, 38, 32, 22, 36][i], 3, 'ink', 1, i === 2 ? 0.9 : 0.45]]),
    ['r', 92, 43, 60, 8, 'ink', 2], ['r', 92, 55, 78, 3, 'ink', 1, 0.3],
    ...rows(4, (i) => [['r', 92, 66 + i * 21, 24, 3, 'ink', 1, 0.45], ['r', 92, 72 + i * 21, 82, 10, 'ink', 3, 0.09]]),
    ['r', 134, 151, 40, 11, 'indigo', 5],
    ['r', 184, 35, 106, 135, 'dune', 0, 0.7], ['r', 194, 44, 86, 118, 'cream', 3], ['r', 194, 44, 86, 22, 'indigo', 3], ['r', 202, 50, 40, 5, 'cream', 1], ['r', 202, 58, 28, 3, 'cream', 1, 0.6],
    ...rows(3, (i) => [['r', 202, 74 + i * 29, 24, 4, 'indigo', 1], ['r', 202, 82 + i * 29, 70, 3, 'ink', 1, 0.4], ['r', 202, 88 + i * 29, 62, 3, 'ink', 1, 0.4], ['r', 202, 94 + i * 29, 46, 3, 'ink', 1, 0.4]]),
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
  // added from Xcellence PM (data/from-pm.json): designs, then lab apps
  'pm-design-3ac45fda-8fb4-4dc6-8fd1-6d5b8dea2473': { art: 'register', tile: 'forest' }, // School management system
  'pm-design-75af4422-edbb-48eb-a9c1-828fb5a6ae01': { art: 'deals', tile: 'terracotta' }, // Influencer helper
  'pm-design-987ce4ee-0359-46d3-a89c-4a755b652228': { art: 'audit', tile: 'clay' }, // Site audit agent
  'pm-design-b9dd185b-e0dc-4ee6-9b5a-2f69cba89d16': { art: 'sales', tile: 'indigo' }, // Xcellence ERP
  'pm-design-e9632567-7115-4efc-a7eb-b24ce23cb4f1': { art: 'rentals', tile: 'ochre' }, // Ndako
  'pm-app-026cdb1e-d875-4521-9987-1c08225bf2b1': { art: 'invoicePhone', tile: 'terracotta' }, // PaidInRand
  'pm-app-84fe9e9f-4fc0-4d8f-877f-43601f68359c': { art: 'builder', tile: 'ochre' }, // XcelCV
};

const FALLBACK = { art: 'site', tile: 'terracotta' };

export const coverFor = (id) => COVERS[id] || FALLBACK;
