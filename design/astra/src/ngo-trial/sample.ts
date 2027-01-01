import type { Part, TrialReport, TrialWorld } from "../../../../src/components/ngo-trial/port";

export type TrialStart = "trial" | "reports" | "building" | "sentBack" | "worked";

export const TRIAL_STARTS: readonly TrialStart[] = [
  "trial",
  "reports",
  "building",
  "sentBack",
  "worked",
];

const PARTS: readonly Part[] = [
  { id: "signup", name: "Shift sign-up form", built: true },
  { id: "reminders", name: "Reminder emails", built: true },
  { id: "coming", name: "Who is coming", built: true },
  { id: "google", name: "Google sign-in", built: true },
  { id: "roles", name: "Shift roles", built: false },
  { id: "hours", name: "Hours export", built: false },
];

const BASE: TrialWorld = {
  stage: "ngo_trial",
  ngo: "Harbor Kitchen",
  appUrl: "https://harbor-kitchen-shifts.example",
  volunteer: "Priya",
  sentOn: "30 Dec",
  parts: PARTS,
  reports: [],
  works: null,
  sentBack: null,
  tried: true,
};

const report = (
  id: string,
  part: string | null,
  text: string,
  sentAt: string,
  state: TrialReport["state"],
): TrialReport => ({ id, part, text, sentAt, keepTrying: true, about: null, state });

const BACK_NOTE = "The sign-up button does nothing on my phone, so volunteers cannot sign up.";

export function sampleTrial(start: TrialStart): TrialWorld {
  switch (start) {
    case "trial":
      return BASE;
    case "worked":
      return { ...BASE, works: { at: "Today 13:40" } };
    case "building":
      return { ...BASE, stage: "building", sentOn: null, tried: false };
    case "sentBack":
      return {
        ...BASE,
        stage: "building",
        sentBack: { part: "signup", note: BACK_NOTE, at: "today at 11:20" },
        reports: [
          {
            ...report("r1", "signup", BACK_NOTE, "Today 11:20", { kind: "sent" }),
            keepTrying: false,
          },
        ],
      };
    case "reports":
      return {
        ...BASE,
        reports: [
          report("r3", "coming", "The list shows last week’s names.", "Today 10:05", {
            kind: "sent",
          }),
          report("r2", "reminders", "The reminder came at 3 in the morning.", "Yesterday 16:30", {
            kind: "beingFixed",
          }),
          report("r1", "signup", "I could not pick Saturday.", "Mon 09:12", { kind: "fixed" }),
          report("r0", null, "Can the app be in Spanish too?", "Mon 09:15", {
            kind: "notChanged",
            reason:
              "This is a new wish, not a fault. I added it to the list of ideas for after the trial.",
          }),
        ],
      };
  }
}
