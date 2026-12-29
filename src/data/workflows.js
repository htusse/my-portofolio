// Automation workflows — n8n pipelines that run on a schedule without me.
// Same shape of record as `projects`, but the interesting part of a workflow is
// its pipeline, not its screenshots, so each one carries an ordered `stages`
// list and a small `facts` table instead of images.

import { pmFile, toWorkflow, withPm } from './fromPm';

const ownWorkflows = [
  {
    id: "job-board-aggregator",
    tone: "teal",
    name: "Job board digest",
    type: "n8n workflow",
    cadence: "Daily · 08:00",
    problem: "Checking eight job boards every morning is slow and easy to skip, and most remote jobs are closed to people in South Africa. This reads all eight, keeps the jobs I can actually apply for, and sends them to me in one email.",
    stages: [
      {
        label: "Trigger",
        detail: "Runs at 08:00 every day.",
      },
      {
        label: "Collect",
        detail: "Reads eight sources at the same time: RemoteOK, three WeWorkRemotely feeds, Remotive, Himalayas, Jobicy and Hacker News, including its \"seeking freelancer\" comments. Some are RSS and some are JSON.",
      },
      {
        label: "Normalize",
        detail: "Puts every job in the same shape (title, url, location, source and kind), so the later steps don’t care where it came from.",
      },
      {
        label: "Filter",
        detail: "Asks two questions. Can I apply from here? It reads the location field, or looks for excluded countries in the text when there is none. Is it my kind of work? It matches a list of full-stack keywords.",
      },
      {
        label: "Dedupe",
        detail: "A Google Sheet remembers what was already sent, so the same job never comes twice.",
      },
      {
        label: "Deliver",
        detail: "If there is nothing new, no email goes out. Otherwise I get one email with remote jobs and freelance gigs, and the new rows are added to the sheet.",
      },
    ],
    facts: [
      { key: "Trigger", value: "Every day at 08:00" },
      { key: "Sources", value: "8 feeds, RSS and JSON" },
      { key: "State", value: "Google Sheets" },
      { key: "Output", value: "One email over SMTP" },
      { key: "Tests", value: "22 unit tests" },
      { key: "Run cost", value: "R0, on free plans" },
    ],
    notes: [
      "Whether I can apply and whether the job suits me are checked separately. A job can be open to everyone and wrong for me, or perfect and only for US citizens.",
      "The words developer, engineer and software are not used as keywords, because they match almost every job.",
      "The rules for filtering, duplicates and the email sit in one module with unit tests, so they can be checked outside n8n.",
      "It saves about 30 minutes of checking a day.",
    ],
    stack: [
      "n8n",
      "JavaScript",
      "Google Sheets API",
      "SMTP",
      "RSS / JSON feeds",
      "Node test runner",
    ],
  },
  {
    id: "eventapp-lead-outreach",
    tone: "plum",
    name: "Finding event organisers",
    type: "n8n workflow",
    cadence: "Weekly · Mon 07:00",
    problem: "EventApp needs event organisers and venues in South Africa, and finding them and writing to each one takes hours. Once a week this collects new ones from free public sources and writes a Gmail draft for each. I read them and approve the ones to send.",
    stages: [
      {
        label: "Trigger",
        detail: "Runs on Monday at 07:00.",
      },
      {
        label: "Collect",
        detail: "Uses three public sources: South African event listings on 10times and Quicket for organisers, and OpenStreetMap for conference and exhibition venues that have a website.",
      },
      {
        label: "Enrich",
        detail: "Opens each homepage and looks for a public contact email. If there is none, the lead is dropped.",
      },
      {
        label: "Dedupe",
        detail: "Skips anyone already in the Google Sheet, and stops at 20 new leads a run.",
      },
      {
        label: "Draft",
        detail: "Adds the new leads to the sheet and writes a Gmail draft for each. Nothing is sent yet.",
      },
      {
        label: "Approve",
        detail: "I go through the sheet and mark each row approved or skip. I can also change the company and context fields to improve the email.",
      },
      {
        label: "Send",
        detail: "A second workflow, started by hand, emails the approved rows and marks them sent. If anything fails, another workflow tells me.",
      },
    ],
    facts: [
      { key: "Trigger", value: "Mondays at 07:00" },
      { key: "Sources", value: "3 public sources" },
      { key: "State", value: "Google Sheets" },
      { key: "Output", value: "Gmail drafts, checked first" },
      { key: "Cap", value: "20 new leads a run" },
      { key: "Compliance", value: "Careful with POPIA" },
    ],
    notes: [
      "The weekly workflow can only write drafts. Sending is a separate workflow that reads my approvals, so nothing goes out by accident.",
      "Each row moves from ready to drafted, approved and sent, or gets skipped. The sheet is also the record of who was already contacted.",
      "It respects POPIA: business contacts only, an opt-out line in every email, and few emails a week, each checked by a person.",
      "The parts most likely to break, reading websites and writing the emails, are separate modules with unit tests.",
    ],
    stack: [
      "n8n",
      "JavaScript",
      "Google Sheets API",
      "Gmail API",
      "OpenStreetMap Overpass",
      "HTTP scraping",
    ],
  },
];

export const workflows = withPm(ownWorkflows, pmFile.workflows, toWorkflow, (workflow) => workflow.name);

export const workflowToneStyle = (tone) => ({
  "--tone": `var(--c-${tone})`,
  "--tone-tint": `var(--c-${tone}-tint)`,
});
