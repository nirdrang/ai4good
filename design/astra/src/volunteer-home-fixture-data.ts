import type {
  AssignedProject,
  Invitation,
  Profile,
  Volunteer,
  WaitingQuestion,
} from "../../../src/components/volunteer-home/model";

export const VOLUNTEER_TODAY = "2026-12-11";

export const VOLUNTEER: Volunteer = {
  name: "Maya Chen",
  email: "maya.chen@example.org",
  github: { login: "mayachen-dev", url: "https://github.com/mayachen-dev" },
};

export const VOLUNTEER_PROFILE: Profile = {
  github: {
    publicRepos: 42,
    recentActivity: "37 public GitHub activities in the last 30 days",
    topLanguages: ["TypeScript", "Python"],
  },
  skills: ["TypeScript", "React", "Postgres", "Accessibility"],
  causes: ["food", "education"],
  hours: 6,
  bio: "Front-end developer in Lisbon. I like small tools that save busy people time.",
};

export const PROJECT_ID = "volunteer-shift-scheduling";
export const PROJECT_TITLE = "Volunteer shift scheduling";
export const NGO_NAME = "Harbor Community Kitchen";
export const REPO_URL = "https://github.com/ai4good-projects/harbor-volunteer-scheduling";

export const INVITATION: Invitation = {
  projectId: PROJECT_ID,
  title: PROJECT_TITLE,
  projectStopped: false,
  ngoName: NGO_NAME,
  cause: "Food security",
  summary:
    "A simple way for 60 kitchen volunteers to pick weekly shifts, swap them, and see who is coming, instead of a shared spreadsheet and group texts.",
  skills: ["Web forms", "Calendars", "Email reminders"],
  matchedOn: "2026-12-10",
  answerBy: "2026-12-17",
};

export const OLDEST_WAITING: WaitingQuestion = {
  text: "Who approves a shift swap, the coordinator or the two volunteers?",
  askedOn: "2026-12-09",
};

export const NEWER_WAITING: WaitingQuestion = {
  text: "Do volunteers sign up for a whole evening or for single hours?",
  askedOn: "2026-12-10",
};

export const ACCEPTED_PROJECT: AssignedProject = {
  id: PROJECT_ID,
  title: PROJECT_TITLE,
  ngoName: NGO_NAME,
  repoUrl: null,
  step: "prd",
  prdStarted: false,
  questions: { answered: 0, unread: 0, waiting: [] },
};

export const PRD_PROJECT: AssignedProject = {
  ...ACCEPTED_PROJECT,
  repoUrl: REPO_URL,
  prdStarted: true,
  questions: { answered: 2, unread: 2, waiting: [NEWER_WAITING, OLDEST_WAITING] },
};

export const DESIGN_PROJECT: AssignedProject = {
  ...PRD_PROJECT,
  step: "design",
  questions: { answered: 5, unread: 0, waiting: [] },
};
