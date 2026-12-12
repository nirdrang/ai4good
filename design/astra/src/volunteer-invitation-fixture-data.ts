import type {
  Coordinator,
  Invitation,
  MatchState,
  ReferenceFile,
  Terms,
  Viewer,
} from "../../../src/components/volunteer-invitation/model";

export const INVITATION_SCENARIOS = [
  "invitation-first",
  "invitation-signed",
  "invitation-changed",
  "invitation-expired",
  "invitation-waiting",
  "invitation-started",
] as const;
export type InvitationScenario = (typeof INVITATION_SCENARIOS)[number];

export type InvitationPace = "test" | "demo";

export const INVITATION_SAVE_MS: Readonly<Record<InvitationPace, number>> = {
  test: 600,
  demo: 900,
};

export const INVITATION_CALL_PROBE = "atFixtureInvitationCall";

export const SAMPLE_TODAY = "2026-12-11";

export const ANSWER_DAYS = 7;

export function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export const INVITATION_VIEWER: Viewer = {
  name: "Priya Raman",
  email: "priya.raman@example.org",
  github: "priyaraman",
};

export const INVITATION_COORDINATOR: Coordinator = {
  name: "Dana Okonkwo",
  role: "volunteer coordinator",
};

export const INVITATION_FILES: readonly ReferenceFile[] = [
  {
    id: "rota-photo",
    name: "Paper rota on the kitchen door.jpg",
    meta: "Picture · 1.2 MB · uploaded by the kitchen",
  },
  {
    id: "volunteer-rules",
    name: "Volunteer rules 2026.pdf",
    meta: "PDF, 4 pages · 310 KB · uploaded by the kitchen",
  },
];

export const INVITED_ON = "2026-12-10";
export const EXPIRED_INVITED_ON = "2026-12-01";

export const INVITATION: Invitation = {
  projectTitle: "Volunteer shift scheduling",
  ngoName: "Harbor Community Kitchen",
  ngoShortName: "kitchen",
  ngoPlace: "London, United Kingdom",
  interestOn: "2026-12-03",
  answerBy: addDays(INVITED_ON, ANSWER_DAYS),
  brief: {
    confirmedOn: "2026-12-08",
    sections: [
      {
        key: "need",
        heading: "What the kitchen needs",
        text: "A simple way for the 60 volunteers on the kitchen list to sign up for evening meal shifts, and for the coordinator to see who is coming each night. Today it is a paper rota on the kitchen door and a WhatsApp group, and shifts go unfilled when nobody checks the door.",
      },
      {
        key: "priority",
        heading: "Main priority",
        text: "A volunteer can see the open shifts and sign up from a phone in under a minute, without creating an account.",
      },
      {
        key: "information",
        heading: "Information the tool handles",
        text: "Volunteer first names, phone numbers, and the shifts they take. No health data and no information about the guests the kitchen serves.",
      },
      {
        key: "owner",
        heading: "Who looks after the tool",
        text: "The volunteer coordinator. She is not technical and must be able to change shift times and add a shift herself.",
      },
      {
        key: "users",
        heading: "Who uses it today",
        text: "Of the 60 on the list, about 15 volunteers come each week, with three shift leads and the coordinator.",
      },
      {
        key: "success",
        heading: "How the kitchen will know it works",
        text: "At most one unfilled shift a week, down from about four.",
      },
    ],
    openQuestions: [
      {
        key: "swaps",
        importance: "medium",
        question: "Can volunteers swap shifts with each other?",
        why: "The coordinator wants to see every change, but swaps by message are common today. The kitchen decides this with you in the requirements.",
      },
    ],
  },
  facts: {
    tier: "Small tool: a few screens and one simple list",
    skills: ["Web app", "simple database", "phone-friendly pages"],
    causes: ["Food security"],
    dataTier: "Personal data (names, phone numbers): you work with sample data only",
  },
  fileCount: INVITATION_FILES.length,
};

export const INVITATION_TERMS: Terms = {
  version: 3,
  date: "2026-12-01",
  points: [
    {
      id: "coordination",
      text: "ai4good coordinates projects. It promises no result, to you or to the NGO.",
    },
    { id: "volunteering", text: "This is volunteering, not a job. You are not paid." },
    {
      id: "open-source",
      text: "All your work on ai4good projects is public and open source under the MIT license.",
    },
    {
      id: "project-key",
      text: "Your project AI key is for this project only. Do not share it or use it for anything else.",
    },
    {
      id: "sample-data",
      text: "Use sample data only, never real records. Keep confidential what you learn about the NGO and the people it serves, including the photos and files it uploads.",
    },
    {
      id: "deactivation",
      text: "If you break these terms, ai4good can close your account and remove your completion credit (the record that you finished a project).",
    },
  ],
};

const SIGNED_ON = "2026-12-04";
const EARLIER_ACCEPT = "2026-12-09";

export type InvitationGiven = Readonly<{
  match: MatchState;
  invitation: Invitation;
  fundingLanded: boolean;
}>;

export const INVITATION_GIVEN: Readonly<Record<InvitationScenario, InvitationGiven>> = {
  "invitation-first": {
    match: { kind: "invited", terms: { kind: "never" } },
    invitation: INVITATION,
    fundingLanded: true,
  },
  "invitation-signed": {
    match: { kind: "invited", terms: { kind: "current", agreedOn: SIGNED_ON } },
    invitation: INVITATION,
    fundingLanded: true,
  },
  "invitation-changed": {
    match: {
      kind: "invited",
      terms: {
        kind: "outdated",
        agreedOn: "2026-11-18",
        change: "point 5 now also covers the photos and files an NGO uploads.",
        changedPointIds: ["sample-data"],
      },
    },
    invitation: INVITATION,
    fundingLanded: true,
  },
  "invitation-expired": {
    match: { kind: "expired" },
    invitation: { ...INVITATION, answerBy: addDays(EXPIRED_INVITED_ON, ANSWER_DAYS) },
    fundingLanded: true,
  },
  "invitation-waiting": {
    match: {
      kind: "waiting",
      coordinator: INVITATION_COORDINATOR,
      consent: { acceptedOn: EARLIER_ACCEPT, terms: { kind: "earlier", agreedOn: SIGNED_ON } },
    },
    invitation: INVITATION,
    fundingLanded: false,
  },
  "invitation-started": {
    match: {
      kind: "started",
      coordinator: INVITATION_COORDINATOR,
      consent: { acceptedOn: EARLIER_ACCEPT, terms: { kind: "earlier", agreedOn: SIGNED_ON } },
      files: INVITATION_FILES,
    },
    invitation: INVITATION,
    fundingLanded: true,
  },
};
