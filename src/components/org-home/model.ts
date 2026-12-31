import { COUNTRIES, type Country } from "./countries";

export type Vetting = "not-vetted" | "founder-vetted";

export type Logo = { readonly src: string };

export type OrgProfile = {
  readonly name: string;
  readonly mission: string;
  readonly country: Country;
  readonly website: string | null;
  readonly logo: Logo | null;
  readonly vetting: Vetting;
};

export type ProfileInput = Omit<OrgProfile, "vetting">;

type ProjectBase = { readonly id: string; readonly title: string; readonly when: string };

export type BriefProgress = "confirmed" | "published";

export type VolunteerWork =
  | { readonly kind: "not-started" }
  | { readonly kind: "brief-changed" }
  | { readonly kind: "writing"; readonly waiting: number }
  | { readonly kind: "screens" };

export type ProjectSummary =
  | (ProjectBase & { readonly stage: "draft" })
  | (ProjectBase & {
      readonly stage: "discovery";
      readonly waitingQuestions: number;
      readonly publishedBriefChanged: boolean;
    })
  | (ProjectBase & { readonly stage: "brief-ready"; readonly brief: BriefProgress })
  | (ProjectBase & {
      readonly stage: "matched";
      readonly volunteer: string | null;
      readonly work: VolunteerWork;
      readonly briefPublished: boolean;
    })
  | (ProjectBase & {
      readonly stage: "declined";
      readonly reason: string;
      readonly nextStep: string;
    });

export type Stage = ProjectSummary["stage"];

export function workNeedsAdmin(work: VolunteerWork): boolean {
  return work.kind === "brief-changed" || (work.kind === "writing" && work.waiting > 0);
}

function rank(project: ProjectSummary, vetting: Vetting): number {
  switch (project.stage) {
    case "discovery":
      return 0;
    case "draft":
      return 1;
    case "brief-ready":
      return project.brief === "confirmed" && vetting === "founder-vetted" ? 2 : 3;
    case "matched":
      return workNeedsAdmin(project.work) ? 0 : 3;
    case "declined":
      return 4;
  }
}

export function byAdminNeed(
  projects: readonly ProjectSummary[],
  vetting: Vetting,
): ProjectSummary[] {
  return [...projects].sort((a, b) => rank(a, vetting) - rank(b, vetting));
}

export function draftProject(projects: readonly ProjectSummary[]): ProjectSummary | null {
  return projects.find((project) => project.stage === "draft") ?? null;
}

export type ProfileDraft = {
  readonly name: string;
  readonly mission: string;
  readonly country: string;
  readonly website: string;
  readonly logo: Logo | null;
};

export type ProfileField = "name" | "mission" | "country" | "website";

export const FIELD_ORDER: readonly ProfileField[] = ["name", "mission", "country", "website"];

export type ProfileErrors = Partial<Record<ProfileField, string>>;

export const NAME_MAX = 120;
export const MISSION_MAX = 600;
export const LOGO_TYPES: readonly string[] = ["image/png", "image/jpeg", "image/webp"];

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

export function textLength(text: string): number {
  return Array.from(graphemes.segment(text)).length;
}

export function isCountry(value: string): value is Country {
  return (COUNTRIES as readonly string[]).includes(value);
}

export function isWebAddress(text: string): boolean {
  const trimmed = text.trim();
  if (/\s/.test(trimmed)) return false;
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    new URL(withScheme);
  } catch {
    return false;
  }
  const host = withScheme
    .replace(/^https?:\/\//i, "")
    .replace(/[/?#].*$/, "")
    .replace(/:\d+$/, "")
    .replace(/^www\./i, "");
  return /^([\p{L}\p{M}\p{N}-]+\.)+(\p{L}[\p{L}\p{M}]+|xn--[a-z0-9-]+)$/iu.test(host);
}

export function websiteHref(website: string): string {
  return /^https?:\/\//i.test(website) ? website : `https://${website}`;
}

export function validateProfile(draft: ProfileDraft): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = draft.name.trim();
  const mission = draft.mission.trim();
  if (!name) errors.name = "Add your organisation's name.";
  else if (textLength(name) > NAME_MAX)
    errors.name = `Shorten the name to ${NAME_MAX} characters or fewer. It has ${textLength(name)}.`;
  if (!mission) errors.mission = "Say what your organisation does.";
  else if (textLength(mission) > MISSION_MAX)
    errors.mission = `Shorten this to ${MISSION_MAX} characters or fewer. It has ${textLength(mission)}.`;
  if (!isCountry(draft.country)) errors.country = "Choose a country.";
  if (draft.website.trim() && !isWebAddress(draft.website))
    errors.website = "Enter a web address such as harborkitchen.org.uk, or leave it empty.";
  return errors;
}

export function profileInput(draft: ProfileDraft): ProfileInput | null {
  if (Object.keys(validateProfile(draft)).length > 0 || !isCountry(draft.country)) return null;
  const website = draft.website.trim();
  return {
    name: draft.name.trim(),
    mission: draft.mission.trim(),
    country: draft.country,
    website: website || null,
    logo: draft.logo,
  };
}

export function draftFromProfile(profile: OrgProfile): ProfileDraft {
  return {
    name: profile.name,
    mission: profile.mission,
    country: profile.country,
    website: profile.website ?? "",
    logo: profile.logo,
  };
}

export function sameDraft(a: ProfileDraft, b: ProfileDraft): boolean {
  return (
    a.name === b.name &&
    a.mission === b.mission &&
    a.country === b.country &&
    a.website === b.website &&
    a.logo?.src === b.logo?.src
  );
}

export type LogoFile = { readonly name: string; readonly type: string };

export function logoFileProblem(file: LogoFile): string | null {
  if (!LOGO_TYPES.includes(file.type))
    return `Choose a PNG, JPEG or WebP image. "${file.name}" is not one.`;
  return null;
}

export const LOGO_UNREADABLE =
  "This file is not a picture that can be opened. Choose a PNG, JPEG or WebP image.";

export function initialsOf(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word.replace(/^[^\p{L}\p{N}]+/u, ""))
    .filter((word) => word.length > 0)
    .slice(0, 2)
    .map((word) => (Array.from(graphemes.segment(word))[0]?.segment ?? "").toUpperCase())
    .join("");
}
