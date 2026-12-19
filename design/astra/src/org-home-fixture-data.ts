import type { Credit } from "../../../src/components/account/credit";
import type { OrgProfile, ProjectSummary } from "../../../src/components/org-home/model";
import type { Person } from "../../../src/components/org-home/port";

export const ORG_HOME_PERSON: Person = { name: "Dana Okonkwo", email: "dana@harborkitchen.org.uk" };

export const ORG_HOME_NAME = "Harbor Community Kitchen";

export const ORG_HOME_PROFILE: Omit<OrgProfile, "vetting"> = {
  name: ORG_HOME_NAME,
  mission:
    "We cook and serve free hot meals three evenings a week for people in Harbourside who are homeless or short of money, with about 60 volunteers.",
  country: "United Kingdom",
  website: "harborkitchen.org.uk",
  logo: null,
};

export const ORG_HOME_PROJECTS: readonly ProjectSummary[] = [
  { id: "food-donation-log", stage: "draft", title: "Food donation log", when: "Saved 2 days ago" },
  {
    id: "volunteer-scheduling",
    stage: "discovery",
    title: "Volunteer scheduling",
    when: "Public card posted 24 November · last reply 2 hours ago",
    waitingQuestions: 3,
  },
  {
    id: "weekly-meal-counts",
    stage: "brief-ready",
    title: "Weekly meal counts report",
    when: "Planning chat finished 12 November",
  },
  {
    id: "client-case-notes",
    stage: "declined",
    title: "Client case notes",
    when: "Declined 3 November",
    reason:
      "a case-notes system holds sensitive records and needs a developer to keep it safe and working for years. After a volunteer leaves, your staff could not change it by chat.",
    nextStep:
      "a simple form that books first appointments, with no case notes, which your staff can keep changing themselves.",
  },
];

export const ORG_HOME_CREDIT: Credit = {
  donated: 180,
  bought: 0,
  projects: [
    { title: "Volunteer scheduling", left: 20 },
    { title: "Weekly meal counts report", left: 0 },
  ],
};
