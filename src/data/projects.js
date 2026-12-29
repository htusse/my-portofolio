// Single source of truth for the work shown on the site.
// Imported by both the hero index and the projects section.

export const projects = [
    {
      id: "secret-sale",
      title: "Secret Sale",
      start: "2025-08",
      end: "2025-09",
      category: "web",
      type: "Online store and point of sale",
      description: "An online store built on MedusaJS v2, with a point-of-sale screen for staff, a campaign manager and order handling from payment to delivery.",
      benefits: [
        "Next.js 15 storefront on a MedusaJS v2 backend",
        "Till screen for staff, with order management and label printing",
        "Payments through Stripe, PayFast or by hand",
        "Product search with Meilisearch",
        "Products imported and exported in bulk by CSV",
        "Orders can ship in parts, with each item tracked",
      ],
      technologies: [
        "Next.js 15",
        "MedusaJS v2",
        "TypeScript",
        "PostgreSQL",
        "Redis",
        "Meilisearch",
        "Docker",
        "TailwindCSS",
        "Shadcn UI",
      ],
      links: {
        website: "https://secretsale.co.za/",
      },
      images: ["/secret-sale.webp"],
      featured: true,
    },
    {
      id: "jaride",
      title: "Jaride",
      start: "2024-01",
      end: "2024-03",
      category: "web",
      type: "Taxi, food and booking platform",
      description: "One platform for taxis, food delivery, places to stay and cargo, with payments built in and apps for iOS and Android.",
      benefits: [
        "Transport, food, accommodation and cargo in one place",
        "Customers can buy credits and pay with them",
        "Apps on the App Store and Google Play",
        "Live booking and tracking on every service",
        "Several languages and local ways to pay",
      ],
      technologies: [
        "WordPress",
        "PHP",
        "JavaScript",
        "Mobile Apps",
        "Payment Integration",
        "Multi-service API",
      ],
      images: ["/85.webp"],
      featured: false,
      links: {
        website: "https://jaride.org",
        appStore: "https://apps.apple.com/us/app/ja-ride/id6478985246",
        playStore:
          "https://play.google.com/store/apps/details?id=com.xcellencetech.jaride",
      },
    },
    {
      id: "jacasa",
      title: "JaCASA",
      start: "2024-06",
      end: "2024-11",
      category: "web",
      type: "Property and accommodation site",
      description: "A property site where agents list homes and visitors search, filter and book them.",
      benefits: [
        "Search by amenities and other filters",
        "Booking for both rentals and sales",
        "Agents and agencies manage and promote their own listings",
        "Apartments, condos, offices and shops",
        "Search by location across several cities",
      ],
      technologies: [
        "WordPress",
        "PHP",
        "JavaScript",
        "Real Estate API",
        "Booking System",
        "Geolocation",
      ],
      images: ["/82.webp"],
      featured: false,
      links: {},
    },
    {
      id: "jaride-eat",
      title: "Jaride Eat",
      start: "2024-04",
      end: "2024-10",
      category: "web",
      type: "Food and grocery delivery",
      description: "The food side of Jaride: order a meal online, collect it or have it delivered, and get groceries too.",
      benefits: [
        "Order for pickup or delivery",
        "Restaurant and grocery stock kept up to date",
        "Browse by type of food, from BBQ and burgers to vegetarian",
        "Specials and discounted menu items",
        "Basket and customer accounts",
      ],
      technologies: [
        "WordPress",
        "PHP",
        "JavaScript",
        "Food Delivery API",
        "Payment Integration",
        "Inventory Management",
      ],
      images: ["/84.webp"],
      featured: false,
      links: {},
    },
    {
      id: "esorpa",
      title: "Esorpa Inc",
      start: "2024-03",
      end: "2024-04",
      category: "web",
      type: "Company website",
      description: "A company website in React that explains what the business does and works well on any screen.",
      benefits: [
        "Layouts for phone, tablet and desktop",
        "Pages that load quickly",
        "Design that follows the company’s branding",
        "Page structure that search engines can read",
      ],
      technologies: [
        "React",
        "JavaScript",
        "CSS3",
        "Responsive Design",
        "SEO Optimization",
      ],
      images: ["/83.webp"],
      featured: false,
      links: {},
    },
    {
      id: "rectron-summit",
      title: "Rectron Summit App",
      start: "2024-08",
      end: "2024-09",
      category: "mobile",
      type: "Event app",
      description: "The app for the Rectron Summit, built in three weeks. Attendees used it to find their way around, meet people and follow the programme.",
      benefits: [
        "Attendees complete objectives and earn rewards",
        "Digital business cards to share contact details",
        "Interactive floorplan",
        "Notifications when the programme changes",
      ],
      technologies: [
        "React Native",
        "Firebase",
        "Node.js",
        "React Admin Panel",
      ],
      images: [
        "/11.webp", // Cover image
        "/12.webp", // Additional images
        "/13.webp",
        "/14.webp",
        "/15.webp",
        "/16.webp",
        "/17.webp",
      ],
      featured: true,
      links: {
        appStore: "https://apps.apple.com/us/app/rectron-summit/id6503193353",
        playStore:
          "https://play.google.com/store/apps/details?id=com.nexus.rrsummit",
      },
    },
    {
      id: "comic-con-africa",
      title: "Comic Con Africa",
      start: "2023-04",
      end: "2023-09",
      category: "mobile",
      type: "Event app with quests",
      description: "The app for Africa’s largest pop culture convention: the programme, the exhibitors, tickets, and quests that send visitors around the floor.",
      benefits: [
        "Quests, treasure hunts and a leaderboard",
        "Live programme with event details and notifications",
        "Exhibitor list with profiles and a floorplan",
        "QR codes for check-in, treasure hunts and hidden content",
        "Tickets through the Howler API, scanned at the door",
        "Areas for KidsCon, StreamerCon and Otaku",
      ],
      technologies: [
        "Expo",
        "React Native",
        "Firebase",
        "Strapi CMS",
        "AWS Cognito",
        "Howler API",
        "QR Scanning",
      ],
      images: [
        "/40.webp",
        "/41.webp",
        "/42.webp",
        "/43.webp",
        "/44.webp",
        "/45.webp",
        "/46.webp",
        "/47.webp",
        "/48.webp",
        "/49.webp",
        "/50.webp",
      ],
      featured: true,
      links: {
        playStore:
          "https://play.google.com/store/apps/details?id=com.nexus.comicconafrica",
      },
    },
    {
      id: "equity-bank-portal",
      title: "Equity Bank diaspora portal",
      start: "2021-01",
      end: "2022-01",
      category: "web",
      type: "Credit card applications",
      description: "A web portal that lets Congolese citizens apply for a credit card from anywhere in the world.",
      benefits: [
        "Applications made and processed online",
        "No need to visit a branch in Congo",
        "Available in several languages",
      ],
      technologies: [
        "Angular 7",
        "Java",
        "Spring Boot",
        "MongoDB",
        "MySQL",
        "JWT",
        "Firebase",
      ],
      images: ["/81.webp"],
      featured: false,
      links: {
        website:
          "https://www.equitybcdc-diasporabanking.com/equity-bank-ui/home",
      },
    },
    {
      id: "cricut-ambassador",
      title: "Cricut Ambassadors",
      start: "2024-10",
      end: "2025-03",
      category: "mobile",
      type: "App for brand ambassadors",
      description: "The app Cricut’s ambassadors use to train, book demos and get paid, in South Africa, the Middle East, Israel and Turkey.",
      benefits: [
        "Wallets and payouts set up separately for each of the 4 markets",
        "Challenges, a leaderboard and reward tiers",
        "Training videos, quizzes and certificates",
        "Demo bookings checked by GPS, with a buddy system",
        "Commission paid out to a bank account or spent on products",
        "Push notifications, and updates over the air through Expo",
      ],
      technologies: [
        "React Native",
        "Expo",
        "Strapi CMS",
        "Firebase",
        "Sentry",
        "Multi-region APIs",
        "Push Notifications",
        "Geolocation",
      ],
      images: [
        "/70.webp", // Cover image
        "/71.webp", // Additional images
        "/72.webp",
        "/73.webp",
        "/74.webp",
        "/75.webp",
        "/76.webp",
        "/77.webp",
        "/78.webp",
      ],
      featured: false,
    },
    {
      id: "cricut-wishlist",
      title: "Cricut Wishlist",
      start: "2025-02",
      end: "2025-03",
      category: "wordpress",
      type: "WordPress plugin",
      description: "A WordPress plugin for building a wishlist of Cricut products and sharing it, with a preview that changes as you type.",
      benefits: [
        "Live preview drawn on an HTML5 canvas",
        "Shared lists show a proper preview on Facebook and Twitter",
        "A QR code for every list",
        "Admin page with shares and wishlist numbers",
        "Messages and backgrounds set for each campaign",
        "Made for phones first, with the brand’s own type",
      ],
      technologies: [
        "WordPress",
        "PHP",
        "jQuery",
        "HTML5 Canvas",
        "AJAX",
        "QRCode.js",
        "Open Graph API",
        "MySQL",
      ],
      images: ["/80.webp"],
      featured: false,
    },
    {
      id: "joj",
      title: "JOJ Mobile App",
      start: "2022-10",
      end: "2023-12",
      category: "mobile",
      type: "Festival app",
      description: "The app for the Standard Bank Joy of Jazz festival, with the line-up, the times and a map.",
      benefits: [
        "Line-up and set times, updated live",
        "Your own schedule and an interactive map",
        "On Google Play and the App Store",
      ],
      technologies: ["React Native", "Firebase", "Node.js", "Howler API"],
      images: [
        "/51.webp", // Cover image
        "/52.webp", // Additional images
        "/53.webp",
        "/54.webp",
        "/55.webp",
        "/56.webp",
        "/57.webp",
        "/58.webp",
        "/59.webp",
        "/60.webp",
      ],
      featured: false,
      links: {
        appStore:
          "https://apps.apple.com/us/app/standard-bank-joy-of-jazz/id6467728574",
        playStore:
          "https://play.google.com/store/apps/details?id=com.ganizani.joj",
      },
    },
    {
      id: "vaya-x",
      title: "Vaya X",
      start: "2025-01",
      end: "present",
      category: "mobile",
      type: "Ride and delivery platform",
      description: "Taxis, food delivery, accommodation and cargo in more than 20 African countries, run from one codebase that covers the phone app, the web dashboard and the cloud functions.",
      benefits: [
        "More than 20 countries and their currencies, including Tanzania’s e-ticketing rules",
        "More than 15 payment gateways, Stripe, PayPal, PayStack and Flutterwave among them",
        "Business logic shared by the app, the dashboard and the cloud functions",
        "Bookings matched to a driver, tracked live, with automatic notifications",
        "Fleet dashboard with figures for admins and operators",
        "Wallet that keeps referral bonuses and promo credits apart",
      ],
      technologies: [
        "Expo",
        "React Native",
        "React",
        "Firebase",
        "Cloud Functions",
        "Redux Toolkit",
        "Multi-payment APIs",
        "Google Maps",
      ],
      images: [
        "/20.webp", // Cover image
        "/21.webp", // Additional images
        "/22.webp",
        "/23.webp",
        "/24.webp",
        "/25.webp",
        "/26.webp",
        "/27.webp",
        "/28.webp",
        "/29.webp",
        "/30.webp",
        "/31.webp",
        "/19.webp",
      ],
      featured: false,
      links: {
        website: "https://vayax-78d77.web.app/",
      },
    },
    {
      id: "poster-builder",
      title: "AmissihArt",
      start: "2025-08",
      end: "2025-12",
      category: "web",
      type: "Poster maker",
      description: "An online editor for posters, flyers and social media graphics. Start from a template, or describe what you want and let it draft one.",
      benefits: [
        "Templates drafted from a text prompt with OpenAI",
        "Drag-and-drop editor on a Fabric.js canvas",
        "Five chart types: bar, line, pie, donut and area",
        "More than 500 templates for business, marketing, education and events",
        "Export to PNG, JPG, PDF or SVG, at up to twice the size",
        "Free, Pro and Business plans",
      ],
      technologies: [
        "React",
        "Firebase",
        "Material-UI",
        "Fabric.js",
        "OpenAI API",
        "Google Fonts API",
        "Cloud Functions",
      ],
      images: ["/poster-builder.webp"],
      featured: false,
      links: {},
    },
    // {
    //   title: "EventApp - Event Management Platform",
    //   period: "December 2025 - Present",
    //   category: "web",
    //   type: "React Event Management PWA",
    //   status: "In Progress",
    //   description:
    //     "Comprehensive event management platform enabling users to create, manage, and sell tickets for events with integrated PayFast payment processing, QR-coded tickets, and real-time order management.",
    //   benefits: [
    //     "Complete event creation and management with draft saving at every step",
    //     "PayFast payment integration with secure webhook handling and signature verification",
    //     "Automated QR-coded ticket generation upon successful payment",
    //     "4-day free trial system for new users",
    //     "Order management with automatic cleanup of abandoned orders",
    //     "Mobile-first responsive design with PWA capabilities",
    //   ],
    //   technologies: [
    //     "React 19",
    //     "TypeScript",
    //     "Vite",
    //     "Tailwind CSS 4",
    //     "Firebase",
    //     "PayFast API",
    //     "Cloud Functions",
    //   ],
    //   images: ["/eventapp.webp"],
    //   featured: false,
    // },
    // {
    //   title: "TruFit Lifestyle - Health & Wellness PWA",
    //   period: "2025 - Present",
    //   category: "web",
    //   type: "Progressive Web Application",
    //   status: "In Progress",
    //   description:
    //     "Mobile-first Progressive Web Application for health and wellness management featuring client onboarding, referral tracking, subscription management, e-commerce health shop, and community features.",
    //   benefits: [
    //     "Client database supporting 5,000+ users with unique WhatsApp referral links",
    //     "Three-tier subscription system (Free, Monthly/Quarterly, One-Time Programs)",
    //     "Integrated e-commerce health shop with member discounts",
    //     "Live webinar platform with Zoom/Google Meet integration",
    //     "Real-time community chat with group rooms and private messaging",
    //     "PayFast payment integration for South African market",
    //   ],
    //   technologies: [
    //     "React 19",
    //     "TypeScript",
    //     "Vite",
    //     "Tailwind CSS 4",
    //     "Firebase",
    //     "Zustand",
    //     "TanStack Query",
    //     "PayFast",
    //   ],
    //   images: ["/trufit.webp"],
    //   featured: false,
    // },
    {
      id: "whatsapp-bot",
      title: "WhatsApp Business Bot",
      start: "2025-12",
      end: "2026-01",
      category: "automation",
      type: "Customer replies on WhatsApp",
      description: "A bot that answers customers on WhatsApp for a business, built on Meta’s official API.",
      benefits: [
        "Answers customers by itself, with commands you can change",
        "Messages handled as they arrive, through webhooks",
        "Buttons, images and other media",
        "Runs on a local machine with ngrok while in development",
        "Structured so new commands are easy to add",
        "Commands for greeting, help, info and contact",
      ],
      technologies: [
        "Node.js",
        "Express",
        "Meta WhatsApp API",
        "Webhooks",
        "ngrok",
      ],
      images: ["/whatsapp-bot.webp"],
      featured: false,
      links: {},
    },
    {
      id: "strapi-excel-exporter",
      title: "Strapi Excel Export",
      start: "2024",
      end: "2024",
      category: "strapi",
      type: "Strapi plugin",
      description: "A Strapi plugin that lets an admin download any collection as an Excel file, with the columns and filters they choose.",
      benefits: [
        "Pick the columns and export in one click",
        "Exports only what the current filters show",
        "Column formats can be changed",
        "Sits inside the normal Strapi admin screens",
        "Handles large exports for reports",
      ],
      technologies: [
        "Strapi",
        "Node.js",
        "xlsx",
        "React",
        "Strapi Plugin API",
      ],
      images: ["/strapi-excel-exporter.webp"],
      featured: false,
    },
    {
      id: "strapi-ambassador-dashboard",
      title: "Ambassador Dashboard",
      start: "2024",
      end: "2024",
      category: "strapi",
      type: "Strapi plugin",
      description: "A page inside the Strapi admin that shows how an ambassador programme is doing in each region.",
      benefits: [
        "Live figures for each ambassador",
        "All regions together, or one country at a time",
        "Demos, finished training and other activity",
        "Leaderboard based on points",
        "Shortcuts to each ambassador’s profile",
      ],
      technologies: [
        "Strapi",
        "Node.js",
        "React",
        "Chart.js",
        "Strapi Plugin API",
      ],
      images: ["/strapi-ambassador-dashboard.webp"],
      featured: false,
    },
    {
      id: "strapi-email-plugin",
      title: "Strapi Email Templates",
      start: "2024",
      end: "2024",
      category: "strapi",
      type: "Strapi plugin",
      description: "A Strapi plugin for writing email templates and sending them to groups of ambassadors through SendGrid.",
      benefits: [
        "Templates that fill in names and other details",
        "Bulk email to ambassadors, trainees or trainers",
        "Delivery tracking through SendGrid",
        "Emails scheduled ahead of time",
        "Recipients chosen by role",
      ],
      technologies: [
        "Strapi",
        "Node.js",
        "SendGrid API",
        "React",
        "Strapi Plugin API",
      ],
      images: ["/strapi-email-plugin.webp"],
      featured: false,
    },
];

export const categories = [
    { key: "all", labelKey: "category.all" },
    { key: "mobile", labelKey: "category.mobile" },
    { key: "web", labelKey: "category.web" },
    { key: "wordpress", labelKey: "category.wordpress" },
    { key: "strapi", labelKey: "category.strapi" },
    { key: "automation", labelKey: "category.automation" }
];

// Each kind of work gets its own hue, so the site can be scanned by colour.
// Consumed by the projects grid, the filter bar and the hero index.
export const categoryTone = {
  web: "green",
  mobile: "blue",
  wordpress: "amber",
  strapi: "plum",
  automation: "teal",
};

export const toneStyle = (category) => {
  const tone = categoryTone[category];
  if (!tone) return undefined;
  return {
    "--tone": `var(--c-${tone})`,
    "--tone-tint": `var(--c-${tone}-tint)`,
  };
};

// --- Sorting -------------------------------------------------------------
// Projects carry structured dates — "YYYY-MM", "YYYY", or "present" — so that
// ordering never depends on parsing prose, and so the same records can be read
// in any language. Display formatting lives in src/i18n/format.js.

// Months since year 0, so periods compare as plain numbers. Ongoing work sorts
// above everything finished.
export const periodEnd = (project = {}) => {
  const value = project.end;
  if (value === "present") return Number.MAX_SAFE_INTEGER;
  if (typeof value !== "string") return 0;

  const match = /^(\d{4})(?:-(\d{2}))?$/.exec(value);
  if (!match) return 0;

  // A bare year means "some time that year" — treat it as December so it does
  // not sort below January of the same year.
  const month = match[2] ? Number(match[2]) - 1 : 11;
  return Number(match[1]) * 12 + month;
};

// --- Filtering -----------------------------------------------------------

/**
 * Technology names are written differently in different places — "React.js" in
 * the skills list, "React" on a project, "Next.js 15" and "Angular 7" carrying
 * versions. Strip the decoration so those line up.
 *
 * Matching is on the normalised name in full, deliberately not on substrings:
 * "React Native" contains "React", so a substring rule would return React web
 * apps when the reader asked for React Native ones.
 */
export const normalizeTech = (value = "") =>
  value
    .toLowerCase()
    .replace(/\.js\b/g, "")
    .replace(/\bv?\d+(\.\d+)*\b/g, "")
    .replace(/[^a-z0-9+#/ ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export const projectMatchesTech = (project, tech) => {
  const needle = normalizeTech(tech);
  return project.technologies.some((t) => normalizeTech(t) === needle);
};

// The English original is searched alongside the translation. Someone typing
// "medusa" or "e-commerce" is reaching for a word that was never translated,
// and it would be a poor experience for that to stop working in French.
const ENGLISH_BY_ID = new Map(projects.map((project) => [project.id, project]));

const searchCorpus = (project) => {
  const english = ENGLISH_BY_ID.get(project.id);
  const parts = [project.title, project.type, project.description, ...project.technologies];

  // `english !== project` is an identity check, not a value comparison: when
  // the caller passes the untranslated English array itself, `english` *is*
  // that same object, so the English fields are skipped rather than doubled
  // up in the corpus. When the caller passes merged translated objects, the
  // spread in the caller always produces a new object, so the identity check
  // is false and the English text is appended for fallback search.
  if (english && english !== project) {
    parts.push(english.title, english.type, english.description);
  }

  return parts.join(" ").toLowerCase();
};

/**
 * The one place filtering happens. Category, stack and text narrow the list
 * together — each is an AND — and selecting several technologies requires all
 * of them, which is what "React *and* Firebase" is normally taken to mean.
 *
 * `list` is the projects as the reader sees them, which in a translated
 * language is not the English array this module exports. It defaults to that
 * array so English callers and tests need not pass anything.
 */
export const selectProjects = (
  { query = "", category = "all", techs = [], sort = "recent" } = {},
  list = projects,
  locale = "en"
) => {
  const hasFilters = query.trim() !== "" || category !== "all" || techs.length > 0;
  const needle = query.trim().toLowerCase();

  // The featured spread shows one project: the first one flagged featured.
  const spotlight = list.find((project) => project.featured);

  const result = list.filter((project) => {
    // With nothing selected the grid is the catalogue of everything that isn't
    // already on display in the featured spread above it.
    if (!hasFilters && project === spotlight) return false;
    if (category !== "all" && project.category !== category) return false;
    if (!techs.every((tech) => projectMatchesTech(project, tech))) return false;
    if (needle && !searchCorpus(project).includes(needle)) return false;
    return true;
  });

  const sorted = [...result];
  if (sort === "az") {
    sorted.sort((a, b) => a.title.localeCompare(b.title, locale));
  } else if (sort === "oldest") {
    sorted.sort((a, b) => periodEnd(a) - periodEnd(b));
  } else {
    sorted.sort((a, b) => periodEnd(b) - periodEnd(a));
  }

  return sorted;
};

// Every technology that appears on at least one project, with its count,
// most-used first — the source for the stack picker.
export const techIndex = () => {
  const counts = new Map();
  projects.forEach((project) => {
    project.technologies.forEach((tech) => {
      counts.set(tech, (counts.get(tech) || 0) + 1);
    });
  });
  return [...counts.entries()]
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
};

// The same technology is spelled differently in different places ("React.js"
// in the skills list, "React" on a project). Filters store the project's own
// spelling, so a chip clicked in the skills section and the matching row in the
// stack picker refer to the same thing and both read as selected.
const CANONICAL = new Map();
projects.forEach((project) => {
  project.technologies.forEach((tech) => {
    const key = normalizeTech(tech);
    if (!CANONICAL.has(key)) CANONICAL.set(key, tech);
  });
});

export const canonicalTech = (name) => CANONICAL.get(normalizeTech(name)) || name;
