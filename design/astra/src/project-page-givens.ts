export const PROJECT_PAGE_SCENARIOS = [
  "ngo-prd",
  "ngo-prd-caught-up",
  "ngo-design",
  "ngo-design-caught-up",
  "ngo-design-changed",
  "ngo-looking",
  "volunteer-prd",
  "volunteer-design",
  "public-looking",
  "public-prd",
  "public-design",
  "public-design-changed",
  "public-chat-running",
  "ngo-brief-confirmed",
  "public-prd-unpublished",
  "no-role-design",
  "other-ngo-design",
  "unassigned-volunteer-design",
  "platform-admin-design",
] as const;
export type ProjectPageScenario = (typeof PROJECT_PAGE_SCENARIOS)[number];

export type ProjectPageWho =
  | "ngo-admin"
  | "volunteer"
  | "platform-admin"
  | "public"
  | "no-role"
  | "other-ngo-admin"
  | "unassigned-volunteer";

export type ProjectPageGiven = Readonly<{
  who: ProjectPageWho;
  stage: "looking" | "prd" | "design";
  waiting: boolean;
  changeAsked?: true;
  briefUnpublished?: "chat-running" | "confirmed";
}>;

export const PROJECT_PAGE_GIVEN = {
  "ngo-prd": { who: "ngo-admin", stage: "prd", waiting: true },
  "ngo-prd-caught-up": { who: "ngo-admin", stage: "prd", waiting: false },
  "ngo-design": { who: "ngo-admin", stage: "design", waiting: true },
  "ngo-design-caught-up": { who: "ngo-admin", stage: "design", waiting: false },
  "ngo-design-changed": { who: "ngo-admin", stage: "design", waiting: true, changeAsked: true },
  "ngo-looking": { who: "ngo-admin", stage: "looking", waiting: false },
  "volunteer-prd": { who: "volunteer", stage: "prd", waiting: true },
  "volunteer-design": { who: "volunteer", stage: "design", waiting: true },
  "public-looking": { who: "public", stage: "looking", waiting: false },
  "public-prd": { who: "public", stage: "prd", waiting: true },
  "public-design": { who: "public", stage: "design", waiting: true },
  "public-design-changed": { who: "public", stage: "design", waiting: true, changeAsked: true },
  "public-chat-running": {
    who: "public",
    stage: "looking",
    waiting: false,
    briefUnpublished: "chat-running",
  },
  "ngo-brief-confirmed": {
    who: "ngo-admin",
    stage: "looking",
    waiting: false,
    briefUnpublished: "confirmed",
  },
  "public-prd-unpublished": {
    who: "public",
    stage: "prd",
    waiting: true,
    briefUnpublished: "confirmed",
  },
  "no-role-design": { who: "no-role", stage: "design", waiting: true },
  "other-ngo-design": { who: "other-ngo-admin", stage: "design", waiting: true },
  "unassigned-volunteer-design": { who: "unassigned-volunteer", stage: "design", waiting: true },
  "platform-admin-design": { who: "platform-admin", stage: "design", waiting: true },
} as const satisfies Record<ProjectPageScenario, ProjectPageGiven>;
