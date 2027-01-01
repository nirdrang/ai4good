export type Viewer = { readonly name: string; readonly email: string; readonly github: string };

export type DeclineReason = "no-time" | "skills" | "not-interested" | "other";

export type TermsPoint = { readonly id: string; readonly text: string };

export type Terms = {
  readonly version: number;
  readonly date: string;
  readonly points: readonly TermsPoint[];
};

export type TermsStanding =
  | { readonly kind: "never" }
  | { readonly kind: "current"; readonly agreedOn: string }
  | {
      readonly kind: "outdated";
      readonly agreedOn: string;
      readonly change: string;
      readonly changedPointIds: readonly string[];
    };

export type ReferenceFile = { readonly id: string; readonly name: string; readonly meta: string };

export type Coordinator = { readonly name: string; readonly role: string };

export type BriefSection = {
  readonly key: string;
  readonly heading: string;
  readonly text: string;
};

export type OpenQuestion = {
  readonly key: string;
  readonly question: string;
  readonly why: string;
  readonly importance: string;
};

export type Invitation = {
  readonly projectTitle: string;
  readonly projectStopped: boolean;
  readonly ngoName: string;
  readonly ngoShortName: string;
  readonly ngoPlace: string;
  readonly ngoVetted: boolean;
  readonly interestOn: string | null;
  readonly answerBy: string;
  readonly brief: {
    readonly confirmedOn: string;
    readonly sections: readonly BriefSection[];
    readonly openQuestions: readonly OpenQuestion[];
  };
  readonly facts: {
    readonly tier: string;
    readonly skills: readonly string[];
    readonly causes: readonly string[];
    readonly dataTier: string;
  };
  readonly fileCount: number;
};

export type TermsAgreement =
  | { readonly kind: "with-accept"; readonly version: number; readonly renewed: boolean }
  | { readonly kind: "earlier"; readonly agreedOn: string };

export type Consent = { readonly acceptedOn: string; readonly terms: TermsAgreement };

export type MatchState =
  | { readonly kind: "invited"; readonly terms: TermsStanding }
  | {
      readonly kind: "started";
      readonly coordinator: Coordinator;
      readonly consent: Consent;
      readonly files: readonly ReferenceFile[];
    }
  | { readonly kind: "declined"; readonly reason: DeclineReason; readonly note: string | null }
  | { readonly kind: "expired" };

export const REASON_LABEL: Readonly<Record<DeclineReason, string>> = {
  "no-time": "I do not have time right now",
  skills: "My skills do not fit this project",
  "not-interested": "The project is not for me",
  other: "Something else",
};

export const DECLINE_REASONS: readonly DeclineReason[] = [
  "no-time",
  "skills",
  "not-interested",
  "other",
];

export const NOTE_MAX = 300;

export function textLength(text: string): number {
  return Array.from(text).length;
}

export function clipNote(text: string): string {
  if (textLength(text) <= NOTE_MAX) return text;
  return Array.from(text).slice(0, NOTE_MAX).join("");
}

export type DeclineDraft = {
  readonly reason: DeclineReason | null;
  readonly note: string;
  readonly tried: boolean;
};

export type DeclineProblems = { readonly reason: string | null; readonly note: string | null };

export function declineProblems(draft: DeclineDraft): DeclineProblems {
  return {
    reason: draft.reason === null ? "Choose a reason to decline." : null,
    note:
      draft.reason === "other" && draft.note.trim() === ""
        ? 'You chose "Something else": add a few words so the team understands.'
        : null,
  };
}

export function statusChip(match: MatchState, projectStopped: boolean): string {
  switch (match.kind) {
    case "invited":
      if (projectStopped) return "Invitation · project not going ahead";
      return "Invitation · waiting for your answer";
    case "started":
      return "Accepted · writing the requirements (PRD)";
    case "declined":
      return "Declined";
    case "expired":
      return "Invitation ended";
  }
}

const DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

const DAY_MONTH = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

const SHORT_DATE = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

export function formatDate(isoDate: string): string {
  return DATE.format(new Date(`${isoDate}T00:00:00Z`));
}

export function formatShortDate(isoDate: string): string {
  return SHORT_DATE.format(new Date(`${isoDate}T00:00:00Z`));
}

export function cutoffLine(answerBy: string): string {
  return `Answer by 23:59 your time on ${DAY_MONTH.format(new Date(`${answerBy}T00:00:00Z`))}. After that the invitation ends, and ai4good may match the project with another volunteer.`;
}

export function initialsOf(name: string): string {
  return name
    .split(/\s+/)
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => word[0]!.toUpperCase())
    .join("");
}

export function fileCountText(count: number): string {
  return count === 1 ? "1 reference file" : `${count} reference files`;
}
