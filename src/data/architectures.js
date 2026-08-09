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
};

export const architectureFor = (id) => architectures[id];
