import {
  renderSection,
  sectionPath,
  type SectionFile,
} from "../../../../supabase/functions/_shared/prd/file.ts";
import type { Scope } from "../../../../supabase/functions/_shared/scope.ts";

const story = (story: string, ...acceptanceCriteria: string[]) => ({ story, acceptanceCriteria });

const scope: Scope = {
  summary:
    "A volunteer schedule for the kitchen: volunteers claim shifts, and the coordinator sees what is still short.",
  userStories: [
    story(
      "A volunteer signs in with email",
      "S1.1 Only a person the coordinator added can sign in.",
      "S1.2 The volunteer stays signed in on their own phone.",
    ),
    story(
      "A volunteer sees the shift calendar",
      "S2.1 The calendar shows every published shift for the next two weeks, grouped by day.",
      "S2.2 Each shift shows its date, start and end time, and how many places are left.",
      "S2.3 A shift the volunteer already has is marked as theirs.",
    ),
    story(
      "A volunteer claims an open slot",
      "S3.1 A volunteer can claim a shift that has a place left.",
      "S3.2 A full shift cannot be claimed, and the screen says that it is full.",
      "S3.3 After claiming, the volunteer sees that the shift is theirs, and the places left go down by one.",
    ),
    story(
      "A volunteer asks to swap a shift, and the coordinator approves it",
      "S4.1 A volunteer can ask to swap a shift they have.",
      "S4.2 The shift stays theirs, marked as waiting, until the coordinator approves.",
    ),
    story(
      "The coordinator cancels a shift, and its volunteers get an email",
      "S5.1 A cancelled shift stays in the calendar, marked as cancelled, and cannot be claimed.",
    ),
    story(
      "A volunteer gets a reminder 24 hours before a shift",
      "S6.1 The reminder is an email with the date, time and place.",
    ),
    story(
      "The coordinator gets an email when a Saturday is still short 48 hours ahead",
      "S7.1 The email names the shift and the places left.",
    ),
    story(
      "The roster is imported once from the kitchen's Google Sheet",
      "S8.1 After the import, the app is the only source.",
    ),
  ],
  suggestedStack: ["React", "Supabase"],
  complexity: {
    tier: "small",
    rationale: "One calendar, one roster and two emails.",
    startSmallAdvice: "Start with the calendar and claiming.",
  },
  riskFlags: ["Volunteers aged 16 and 17 need a parent's consent."],
  dataSensitivity: {
    tier: "tier1",
    rationale: "The app stores volunteer names, emails and phone numbers.",
  },
  maintainabilityFit: {
    verdict: "fit",
    rationale: "The coordinator can keep the schedule by chat.",
  },
  causeLabels: ["food security"],
};

const section = (
  key: string,
  title: string,
  lines: string[],
  technicalScope?: Scope,
): SectionFile => ({
  key,
  title,
  document: {
    statements: lines.map((text) => ({ text, sources: ["Discovery revision 12"] })),
    decisions: [],
    ...(technicalScope ? { technicalScope } : {}),
  },
});

const sections = [
  section("users", "Users and roles", [
    "Three roles: the kitchen coordinator, shift leads, and volunteers.",
    "About 60 active volunteers and 3 shift leads. Maya is the coordinator.",
    "A shift lead sees and marks attendance for their own shift only.",
    "Volunteers sign in with email. There is no public sign-up.",
    "Many volunteers are over 65 and use the app on a phone.",
    "Volunteers aged 16 and 17 can join with a parent's consent, which the coordinator records.",
  ]),
  section("shifts", "Shift scheduling rules", [
    "Saturdays: two shifts, 8:00 to 12:00 and 12:00 to 16:00, 6 volunteers each.",
    "Weekdays: one evening shift, 17:00 to 20:00, 4 volunteers.",
    "The coordinator can cancel a single shift; its volunteers get an email.",
    "Swaps: the coordinator approves each swap.",
    "Publishing: two weeks ahead.",
    "Holidays: the coordinator sets the closed days once a year, and no shifts are published on them.",
  ]),
  section("notifications", "Notifications", [
    "An email reminder goes to each volunteer 24 hours before their shift.",
    "The coordinator gets an email when a Saturday shift is still short 48 hours ahead.",
    "Text messages are a later option, not part of the first version.",
  ]),
  section("data", "Data handling", [
    "Keep a volunteer's email and phone for a year after their last shift, then delete them. Shift history stays, without names.",
    "Only the coordinator can export the volunteer list.",
  ]),
  section(
    "scope",
    "Technical scope",
    ["8 user stories, with the swap approval story.", "Complexity: small."],
    scope,
  ),
  section("success", "Success criteria", [
    "Every Saturday shift is full by Thursday evening, four weeks in a row.",
  ]),
];

export const PRD_FILES: Record<string, string> = Object.fromEntries(
  sections.map((file) => [sectionPath(file.key), renderSection(file)]),
);
