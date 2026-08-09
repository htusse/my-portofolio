// How each project is actually put together, keyed by project id.
//
// Optional by design: a project with no record here renders exactly as it did
// before, with no toggle. Five projects are deliberately absent — Esorpa, the
// Cricut wishlist plugin and the three Strapi plugins are each one box and a
// database, and a diagram of that is filler.
//
// Three rules, all enforced by architectures.test.js:
//   - an edge may only join adjacent layers
//   - no layer may hold more than four nodes, and no label more than 22 chars
//   - a node's `tech` must appear verbatim in that project's `technologies`
//
// The last one is what keeps these records honest as project stacks are edited.
// `kind: "external"` marks a third-party service and draws dashed.

export const architectures = {
  // Read from the real docker-compose and package manifests in the
  // secret-sale-build workspace: three Next.js clients over one Medusa v2 API,
  // with Postgres, Redis and Meilisearch behind it.
  "secret-sale": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "store", label: "Storefront", tech: "Next.js 15" },
          { id: "pos", label: "POS Admin" },
          { id: "camp", label: "Campaign CMS" },
        ],
      },
      {
        label: "Service",
        nodes: [{ id: "api", label: "MedusaJS v2 API", tech: "MedusaJS v2" }],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "pg", label: "PostgreSQL", tech: "PostgreSQL" },
          { id: "redis", label: "Redis", tech: "Redis" },
          { id: "meili", label: "Meilisearch", tech: "Meilisearch" },
          { id: "pay", label: "Stripe · PayFast", kind: "external" },
        ],
      },
    ],
    edges: [
      ["store", "api"],
      ["pos", "api"],
      ["camp", "api"],
      ["api", "pg"],
      ["api", "redis"],
      ["api", "meili", "index"],
      ["api", "pay", "checkout"],
    ],
  },

  "rectron-summit": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "app", label: "Summit App", tech: "React Native" },
          { id: "admin", label: "Admin Panel", tech: "React Admin Panel" },
        ],
      },
      { label: "Service", nodes: [{ id: "api", label: "Node.js API", tech: "Node.js" }] },
      {
        label: "Firebase",
        nodes: [
          { id: "fs", label: "Firestore", tech: "Firebase" },
          { id: "storage", label: "Cloud Storage", tech: "Firebase" },
          { id: "fcm", label: "Cloud Messaging", tech: "Firebase" },
        ],
      },
    ],
    edges: [
      ["app", "api"],
      ["admin", "api"],
      ["api", "fs"],
      ["api", "storage"],
      ["api", "fcm", "push"],
    ],
  },

  "comic-con-africa": {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Event App", tech: "Expo" }] },
      {
        label: "Services",
        nodes: [
          { id: "strapi", label: "Strapi CMS", tech: "Strapi CMS" },
          { id: "cognito", label: "AWS Cognito", tech: "AWS Cognito" },
          { id: "fs", label: "Firestore", tech: "Firebase" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "sdb", label: "Content store" },
          { id: "howler", label: "Howler tickets", tech: "Howler API", kind: "external" },
          { id: "quests", label: "Quest state" },
        ],
      },
    ],
    edges: [
      ["app", "strapi"],
      ["app", "cognito"],
      ["app", "fs"],
      ["strapi", "sdb"],
      ["strapi", "howler", "tickets"],
      ["fs", "quests"],
    ],
  },

  "cricut-ambassador": {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Ambassador App", tech: "Expo" }] },
      {
        label: "Services",
        nodes: [
          { id: "strapi", label: "Strapi CMS", tech: "Strapi CMS" },
          { id: "regional", label: "Regional APIs", tech: "Multi-region APIs" },
          { id: "fb", label: "Firebase", tech: "Firebase" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "sdb", label: "Content store" },
          { id: "push", label: "Push delivery", tech: "Push Notifications" },
          { id: "wallet", label: "Bank payouts", kind: "external" },
        ],
      },
    ],
    edges: [
      ["app", "strapi"],
      ["app", "regional"],
      ["app", "fb"],
      ["strapi", "sdb"],
      ["fb", "push"],
      ["regional", "wallet", "payouts"],
    ],
  },

  "vaya-x": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "app", label: "Rider & Driver", tech: "Expo" },
          { id: "dash", label: "Fleet Dashboard", tech: "React" },
        ],
      },
      {
        label: "Services",
        nodes: [
          { id: "fns", label: "Cloud Functions", tech: "Cloud Functions" },
          { id: "fs", label: "Firestore", tech: "Firebase" },
          { id: "maps", label: "Google Maps", tech: "Google Maps", kind: "external" },
        ],
      },
      {
        label: "Integrations",
        nodes: [
          { id: "pay", label: "Payment gateways", tech: "Multi-payment APIs", kind: "external" },
          { id: "push", label: "Notifications" },
        ],
      },
    ],
    edges: [
      ["app", "fns"],
      ["app", "fs"],
      ["app", "maps"],
      ["dash", "fns"],
      ["dash", "fs"],
      ["fns", "pay", "checkout"],
      ["fns", "push"],
    ],
  },

  joj: {
    layers: [
      { label: "Client", nodes: [{ id: "app", label: "Festival App", tech: "React Native" }] },
      {
        label: "Services",
        nodes: [
          { id: "api", label: "Node.js API", tech: "Node.js" },
          { id: "fs", label: "Firestore", tech: "Firebase" },
        ],
      },
      {
        label: "Integrations",
        nodes: [
          { id: "howler", label: "Howler tickets", tech: "Howler API", kind: "external" },
          { id: "push", label: "Notifications" },
        ],
      },
    ],
    edges: [
      ["app", "api"],
      ["app", "fs"],
      ["api", "howler", "tickets"],
      ["fs", "push"],
    ],
  },

  "equity-bank-portal": {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "Angular Portal", tech: "Angular 7" }] },
      {
        label: "Service",
        nodes: [
          { id: "api", label: "Spring Boot API", tech: "Spring Boot" },
          { id: "jwt", label: "JWT auth", tech: "JWT" },
        ],
      },
      {
        label: "Data",
        nodes: [
          { id: "mysql", label: "MySQL", tech: "MySQL" },
          { id: "mongo", label: "MongoDB", tech: "MongoDB" },
          { id: "fb", label: "Firebase", tech: "Firebase" },
        ],
      },
    ],
    edges: [
      ["web", "api"],
      ["web", "jwt"],
      ["api", "mysql"],
      ["api", "mongo"],
      ["jwt", "fb"],
    ],
  },

  "poster-builder": {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "app", label: "Poster Editor", tech: "React" },
          { id: "canvas", label: "Fabric.js canvas", tech: "Fabric.js" },
        ],
      },
      {
        label: "Services",
        nodes: [
          { id: "fns", label: "Cloud Functions", tech: "Cloud Functions" },
          { id: "fb", label: "Firestore & Auth", tech: "Firebase" },
        ],
      },
      {
        label: "Integrations",
        nodes: [
          { id: "openai", label: "OpenAI", tech: "OpenAI API", kind: "external" },
          { id: "fonts", label: "Google Fonts", tech: "Google Fonts API", kind: "external" },
          { id: "storage", label: "Cloud Storage", tech: "Firebase" },
        ],
      },
    ],
    edges: [
      ["app", "fb"],
      ["app", "fns"],
      ["canvas", "fns", "export"],
      ["fns", "openai", "templates"],
      ["fns", "fonts"],
      ["fb", "storage"],
    ],
  },

  "whatsapp-bot": {
    layers: [
      { label: "User", nodes: [{ id: "wa", label: "WhatsApp user" }] },
      {
        label: "Platform",
        nodes: [
          { id: "meta", label: "WhatsApp Cloud", tech: "Meta WhatsApp API", kind: "external" },
        ],
      },
      {
        label: "Ingress",
        nodes: [
          { id: "ngrok", label: "ngrok tunnel", tech: "ngrok" },
          { id: "hook", label: "Webhook endpoint", tech: "Webhooks" },
        ],
      },
      {
        label: "Bot",
        nodes: [
          { id: "srv", label: "Express server", tech: "Express" },
          { id: "cmds", label: "Command handlers", tech: "Node.js" },
        ],
      },
    ],
    edges: [
      ["wa", "meta", "message"],
      ["meta", "ngrok"],
      ["meta", "hook"],
      ["ngrok", "srv"],
      ["hook", "cmds"],
    ],
  },

  jaride: {
    layers: [
      {
        label: "Client",
        nodes: [
          { id: "web", label: "WordPress site", tech: "WordPress" },
          { id: "apps", label: "iOS & Android", tech: "Mobile Apps" },
        ],
      },
      {
        label: "Services",
        nodes: [
          { id: "api", label: "Multi-service API", tech: "Multi-service API" },
          { id: "php", label: "PHP backend", tech: "PHP" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "db", label: "MySQL" },
          { id: "pay", label: "Credits & payments", tech: "Payment Integration", kind: "external" },
        ],
      },
    ],
    edges: [
      ["web", "api"],
      ["web", "php"],
      ["apps", "api"],
      ["api", "db"],
      ["api", "pay"],
      ["php", "db"],
    ],
  },

  jacasa: {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "WordPress site", tech: "WordPress" }] },
      {
        label: "Services",
        nodes: [
          { id: "listings", label: "Real Estate API", tech: "Real Estate API" },
          { id: "booking", label: "Booking System", tech: "Booking System" },
          { id: "geo", label: "Location search", tech: "Geolocation" },
        ],
      },
      { label: "Data", nodes: [{ id: "db", label: "MySQL" }] },
    ],
    edges: [
      ["web", "listings"],
      ["web", "booking"],
      ["web", "geo"],
      ["listings", "db"],
      ["booking", "db"],
      ["geo", "db"],
    ],
  },

  "jaride-eat": {
    layers: [
      { label: "Client", nodes: [{ id: "web", label: "WordPress store", tech: "WordPress" }] },
      {
        label: "Services",
        nodes: [
          { id: "orders", label: "Food Delivery API", tech: "Food Delivery API" },
          { id: "inv", label: "Inventory", tech: "Inventory Management" },
        ],
      },
      {
        label: "Data & integrations",
        nodes: [
          { id: "db", label: "MySQL" },
          { id: "pay", label: "Payments", tech: "Payment Integration", kind: "external" },
        ],
      },
    ],
    edges: [
      ["web", "orders"],
      ["web", "inv"],
      ["orders", "db"],
      ["orders", "pay", "checkout"],
      ["inv", "db"],
    ],
  },
};

export const architectureFor = (id) => architectures[id];
