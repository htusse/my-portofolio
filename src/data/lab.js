// The lab: small apps shown while they are still being built. A new one is
// added here the day work starts, not the day it ships — that is the point of
// the section.
//
// `status` is one of LAB_STATUSES; the label is a UI string (`lab.status.*`
// in the locale files) so it translates with the rest of the chrome.
// `links.demo` / `links.source` are optional; a missing one hides its control.

export const LAB_STATUSES = ["inProgress", "prototype", "live"];

export const labApps = [
  {
    id: "eventapp",
    tone: "blue",
    status: "inProgress",
    name: "EventApp",
    summary:
      "Event discovery, ticketing, check-in and organiser tools for corporate events and training.",
    stack: ["React 19", "TypeScript", "Firebase", "Tailwind CSS"],
    links: { demo: "https://eventapp-7ed73.web.app/" },
  },
  {
    id: "vaya-x",
    tone: "amber",
    status: "live",
    name: "Vaya X",
    summary:
      "Ride-hailing built for South Africa — cash and mobile payments, local languages, low data use.",
    stack: ["Expo", "React Native", "Firebase"],
    links: { demo: "https://vayax-78d77.web.app/" },
  },
];
