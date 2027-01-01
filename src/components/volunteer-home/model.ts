export type IsoDate = string;

export type GitHubAccount = { readonly login: string; readonly url: string };

export type Volunteer = {
  readonly name: string;
  readonly email: string;
  readonly github: GitHubAccount;
};

export type Invitation = {
  readonly projectId: string;
  readonly title: string;
  readonly projectStopped: boolean;
  readonly ngoName: string;
  readonly cause: string;
  readonly summary: string;
  readonly skills: readonly string[];
  readonly matchedOn: IsoDate;
  readonly answerBy: IsoDate;
};

export type WaitingQuestion = { readonly text: string; readonly askedOn: IsoDate };

export type NgoQuestions = {
  readonly answered: number;
  readonly unread: number;
  readonly waiting: readonly WaitingQuestion[];
};

export type Step = "prd" | "design";

export type AssignedProject = {
  readonly id: string;
  readonly title: string;
  readonly ngoName: string;
  readonly repoUrl: string | null;
  readonly step: Step;
  readonly prdStarted: boolean;
  readonly questions: NgoQuestions;
};

export type GitHubFigures = {
  readonly publicRepos: number;
  readonly recentActivity: string;
  readonly topLanguages: readonly string[];
};

export const CAUSES = [
  { id: "food", label: "Food security" },
  { id: "housing", label: "Housing" },
  { id: "education", label: "Education" },
  { id: "health", label: "Health" },
  { id: "environment", label: "Environment" },
  { id: "refugees", label: "Refugees and migrants" },
  { id: "elderly", label: "Older people" },
  { id: "animals", label: "Animal welfare" },
] as const;

export type CauseId = (typeof CAUSES)[number]["id"];

export type Profile = {
  readonly github: GitHubFigures;
  readonly skills: readonly string[];
  readonly causes: readonly CauseId[];
  readonly hours: number;
  readonly bio: string;
};

export type ProfileInput = Omit<Profile, "github">;

export type Notice = "accepted" | "declined" | "prd-closed";

export const SKILL_MAX = 40;
export const SKILLS_MAX = 20;
export const BIO_MAX = 500;
export const HOURS_MIN = 1;
export const HOURS_MAX = 40;

const DAY_MS = 86_400_000;

function utc(date: IsoDate): number {
  return Date.parse(`${date.slice(0, 10)}T00:00:00Z`);
}

function format(date: IsoDate, withYear: boolean): string {
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "long",
    ...(withYear ? { year: "numeric" } : {}),
    timeZone: "UTC",
  }).format(utc(date));
}

export function daysLeft(answerBy: IsoDate, today: IsoDate): number {
  return Math.round((utc(answerBy) - utc(today)) / DAY_MS);
}

export function answerByLine(invitation: Invitation, today: IsoDate): string {
  const left = daysLeft(invitation.answerBy, today);
  const when =
    left > 1
      ? `${left} days left`
      : left === 1
        ? "1 day left"
        : left === 0
          ? "today is the last day"
          : "the date has passed";
  return `Read the brief and answer by ${format(invitation.answerBy, true)} (${when}).`;
}

export function cutoffLine(invitation: Invitation): string {
  return `Answer by 23:59 your time on ${format(invitation.answerBy, false)}. After that the invitation ends, and ai4good may match the project with another volunteer.`;
}

export function matchedLine(invitation: Invitation): string {
  return `ai4good matched you on ${format(invitation.matchedOn, false)} and emailed you. You accept or decline on the invitation page.`;
}

const plural = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

export function stepText(project: AssignedProject): { prd: string; design: string } {
  return project.step === "design"
    ? { prd: "1 · PRD closed", design: "2 · UI Design (now)" }
    : { prd: "1 · Write the PRD (now)", design: "2 · UI Design" };
}

export function nextLine(project: AssignedProject): string {
  if (project.step === "design")
    return "Next: design the screens in UI Design with the NGO. Your part in the pilot ends when you have signed off every screen.";
  const verb = project.prdStarted ? "keep writing" : "start writing";
  return `Next: ${verb} the PRD with the AI. When it is complete, close the PRD to open UI Design.`;
}

export function questionsSummary(project: AssignedProject): string {
  const { answered, unread, waiting } = project.questions;
  const closed = project.step === "design";
  if (answered + waiting.length === 0)
    return closed
      ? "No questions were asked during the PRD."
      : "No questions yet. You ask the NGO questions in the PRD workspace.";
  if (waiting.length === 0 && unread === 0)
    return `All ${plural(answered, "question", "questions")} answered.`;
  const fresh = unread
    ? `${plural(unread, "new answer", "new answers")} you have not read`
    : "No unread answers";
  const still = waiting.length
    ? `${plural(waiting.length, "question", "questions")} ${closed ? "not answered before the PRD closed" : "still waiting for the NGO"}`
    : "none waiting";
  return `${fresh} · ${still}. ${answered} of ${answered + waiting.length} answered.`;
}

export function oldestWaiting(project: AssignedProject): { lead: string; text: string } | null {
  const oldest = [...project.questions.waiting].sort((a, b) => utc(a.askedOn) - utc(b.askedOn))[0];
  if (!oldest) return null;
  const date = format(oldest.askedOn, false);
  return {
    lead:
      project.step === "design"
        ? `Asked on ${date}, not answered before the PRD closed:`
        : `Waiting since ${date}:`,
    text: `“${oldest.text}”`,
  };
}

export function readAnswersLabel(unread: number): string {
  return unread === 1 ? "Read the new answer" : `Read the ${unread} new answers`;
}

export function unreadLabel(unread: number): string {
  return plural(unread, "unread answer", "unread answers");
}

export function noticeText(notice: Notice, project: AssignedProject | null): string {
  switch (notice) {
    case "accepted":
      return `You accepted. ${project?.title ?? "The project"} is your project now, and the PRD workspace is open.`;
    case "declined":
      return "You declined the invitation. ai4good will look for another match for you.";
    case "prd-closed":
      return "You closed the PRD. UI Design is open.";
  }
}

export const LOCK_NOTE = "Opens when you close the PRD.";
export const LOCK_EXPLAINED =
  "UI Design opens when you close the PRD. You close it in the PRD workspace.";

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

export function figuresLine(github: GitHubFigures): string {
  return `${github.publicRepos.toLocaleString("en-US")} repositories · ${github.recentActivity} · ${github.topLanguages.join(", ")}`;
}

export function causesText(causes: readonly CauseId[]): string {
  const picked = CAUSES.filter((cause) => causes.includes(cause.id)).map((cause) => cause.label);
  return picked.length ? picked.join(", ") : "None picked";
}

export function hoursText(hours: number): string {
  return plural(hours, "hour a week", "hours a week");
}

export function skillKey(skill: string): string {
  return skill.toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

export type ProfileDraft = {
  readonly skills: readonly string[];
  readonly causes: readonly CauseId[];
  readonly hours: string;
  readonly bio: string;
};

export function draftFromProfile(profile: Profile): ProfileDraft {
  return {
    skills: profile.skills,
    causes: profile.causes,
    hours: String(profile.hours),
    bio: profile.bio,
  };
}

export function sameDraft(a: ProfileDraft, b: ProfileDraft): boolean {
  const causes = (draft: ProfileDraft) => [...draft.causes].sort().join(",");
  return (
    a.skills.join("\n") === b.skills.join("\n") &&
    causes(a) === causes(b) &&
    a.hours.trim() === b.hours.trim() &&
    a.bio === b.bio
  );
}

export function cleanSkill(raw: string): string {
  return raw.trim().replace(/\s+/g, " ");
}

export type SkillAdd =
  | { readonly kind: "added"; readonly draft: ProfileDraft }
  | { readonly kind: "duplicate"; readonly existing: string }
  | { readonly kind: "too-long"; readonly length: number }
  | { readonly kind: "empty" };

export function addSkill(draft: ProfileDraft, raw: string): SkillAdd {
  const skill = cleanSkill(raw);
  if (!skill) return { kind: "empty" };
  if (skill.length > SKILL_MAX) return { kind: "too-long", length: skill.length };
  const existing = draft.skills.find((have) => have.toLowerCase() === skill.toLowerCase());
  if (existing) return { kind: "duplicate", existing };
  return { kind: "added", draft: { ...draft, skills: [...draft.skills, skill] } };
}

export function skillNote(result: Exclude<SkillAdd, { kind: "added" }>): {
  text: string;
  error: boolean;
} {
  switch (result.kind) {
    case "empty":
      return { text: "Type a skill first, then press Add.", error: false };
    case "too-long":
      return {
        text: `Keep each skill to ${SKILL_MAX} characters. This one has ${result.length}.`,
        error: true,
      };
    case "duplicate":
      return { text: `You already have ${result.existing}.`, error: false };
  }
}

export type DraftField = "skills" | "hours";

export type DraftProblem = { readonly field: DraftField; readonly message: string };

export const FIELD_NAME: Readonly<Record<DraftField, string>> = {
  skills: "Skills",
  hours: "Hours a week",
};

export function validateDraft(draft: ProfileDraft, typed = ""): DraftProblem[] {
  const problems: DraftProblem[] = [];
  if (cleanSkill(typed).length > SKILL_MAX)
    problems.push({ field: "skills", message: `Keep each skill to ${SKILL_MAX} characters.` });
  else if (draft.skills.length === 0)
    problems.push({ field: "skills", message: "Add at least one skill." });
  else if (draft.skills.length > SKILLS_MAX)
    problems.push({ field: "skills", message: `Keep to ${SKILLS_MAX} skills.` });
  const hours = draft.hours.trim();
  if (!/^\d+$/.test(hours) || Number(hours) < HOURS_MIN || Number(hours) > HOURS_MAX)
    problems.push({
      field: "hours",
      message: `Enter a whole number of hours from ${HOURS_MIN} to ${HOURS_MAX}.`,
    });
  return problems;
}

export function profileInput(draft: ProfileDraft): ProfileInput | null {
  if (validateDraft(draft).length > 0) return null;
  return {
    skills: draft.skills,
    causes: CAUSES.map((cause) => cause.id).filter((id) => draft.causes.includes(id)),
    hours: Number(draft.hours.trim()),
    bio: draft.bio,
  };
}
