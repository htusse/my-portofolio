// The lab: small apps shown while they are still being built. A new one is
// added here the day work starts, not the day it ships — that is the point of
// the section.
//
// `status` is one of LAB_STATUSES; the label is a UI string (`lab.status.*`
// in the locale files) so it translates with the rest of the chrome.
// `links.demo` / `links.source` are optional; a missing one hides its control.
// `log` is the build log — { date, text } entries, newest first. While it is
// empty the detail view shows no Build log tab.

import { pmFile, toApp, withPm } from './fromPm';

export const LAB_STATUSES = ["inProgress", "prototype", "live"];

const ownApps = [
  {
    id: "eventapp",
    tone: "blue",
    status: "inProgress",
    name: "EventApp",
    summary:
      "Event discovery, ticketing, check-in and organiser tools for corporate events and training.",
    started: "2026",
    description:
      "A React, TypeScript and Firebase platform for event discovery, ticket sales, organiser tooling, in-person check-in and virtual sessions.",
    features: [
      "Event discovery and ticket sales",
      "In-person check-in and virtual sessions",
      "Organiser tooling and admin operations",
      "Social feed and blog",
      "Installable as a PWA",
      "PayFast payments",
    ],
    log: [],
    stack: ["React 19", "TypeScript", "Firebase", "Tailwind"],
    fullStack: ["React 19", "Vite 7", "TypeScript", "Firebase", "Tailwind CSS 4", "Vitest"],
    links: { demo: "https://eventapp-7ed73.web.app/" },
  },
  {
    id: "vaya-x",
    tone: "amber",
    status: "live",
    name: "Vaya X",
    summary:
      "Ride-hailing made for South Africa. Pay by cash or phone, use it in your own language, and spend little data.",
    started: "2025",
    description:
      "Ride-hailing made for South Africa. Pay by cash or phone, use it in your own language, and spend little data.",
    features: [
      "Taxi booking with driver matching and trip tracking",
      "Cash and mobile payments",
      "Multi-country and multi-currency support",
      "Fleet dashboard for admins and operators",
    ],
    log: [],
    stack: ["Expo", "React Native", "Firebase"],
    fullStack: ["Expo", "React Native", "Firebase"],
    links: { demo: "https://vayax-78d77.web.app/" },
  },
];

export const labApps = withPm(ownApps, pmFile.apps, toApp, (app) => app.links?.demo?.replace(/\/$/, ''));
