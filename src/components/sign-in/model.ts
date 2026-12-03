import { ACKNOWLEDGMENT_IDENTITY_COPY } from "../../../supabase/functions/_shared/acknowledgment-copy.ts";

export type AccountType = "ngo" | "volunteer";
export type Provider = "google" | "github";

export type GithubProfile = {
  handle: string;
  languages: string[];
  repositories: number;
  contributions: number;
};

export type Account = {
  email: string;
  type: AccountType;
  via: "email" | Provider;
  name: string | null;
  github: GithubProfile | null;
  who: string | null;
};

export type AuthSession =
  | { kind: "signed-out" }
  | { kind: "awaiting-confirmation"; email: string; type: AccountType }
  | { kind: "unfinished"; account: Account }
  | { kind: "recovering"; email: string }
  | { kind: "signed-in"; account: Account; justFinished: boolean };

export const STEPS = [
  "sign-up",
  "check-email",
  "finish",
  "sign-in",
  "forgot",
  "forgot-sent",
  "reset",
  "home",
] as const;
export type Step = (typeof STEPS)[number];

export function isStep(value: string): value is Step {
  return (STEPS as readonly string[]).includes(value);
}

/** The statement the complete-signup function requires, word for word. */
export const AUTHORITY_STATEMENT = ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement;

export const PASSWORD_MIN = 8;

export const SAME_PASSWORD = "Choose a password different from your current one.";

/** The auth service sends one mail of each kind per email per minute. */
export const RESEND_WAIT_SECONDS = 60;

export function resendWaitText(seconds: number): string {
  return `You can send another link in ${seconds} ${seconds === 1 ? "second" : "seconds"}.`;
}

export function emailProblem(email: string): string | null {
  const value = email.trim();
  if (!value) return "Enter your email address.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Enter an email like name@example.org.";
  return null;
}

export function passwordProblem(password: string): string | null {
  if (!password) return "Choose a password.";
  const length = Array.from(password).length;
  if (length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters. It has ${length}.`;
  return null;
}

export type NgoDetails = { orgName: string; fullName: string; title: string };

export function ngoProblems(details: NgoDetails): Record<keyof NgoDetails, string | null> {
  return {
    orgName: details.orgName.trim() ? null : "Enter your organisation’s name.",
    fullName: details.fullName.trim() ? null : "Enter your full name.",
    title: details.title.trim() ? null : "Enter your role, for example Director.",
  };
}

const every = (step: Step): Record<Step, Step> =>
  Object.fromEntries(STEPS.map((from) => [from, step])) as Record<Step, Step>;

const ROUTES: Record<AuthSession["kind"], Record<Step, Step>> = {
  "signed-out": {
    "sign-up": "sign-up",
    "check-email": "sign-up",
    finish: "sign-in",
    "sign-in": "sign-in",
    forgot: "forgot",
    "forgot-sent": "forgot-sent",
    reset: "forgot",
    home: "sign-in",
  },
  "awaiting-confirmation": {
    "sign-up": "sign-up",
    "check-email": "check-email",
    finish: "check-email",
    "sign-in": "sign-in",
    forgot: "forgot",
    "forgot-sent": "forgot-sent",
    reset: "forgot",
    home: "check-email",
  },
  unfinished: every("finish"),
  recovering: every("reset"),
  "signed-in": every("home"),
};

/** The step a session may see when it asks for `requested`. Illegal screens are unreachable. */
export function resolveStep(
  requested: Step,
  at: { session: AuthSession; resetSent: boolean },
): Step {
  const step = ROUTES[at.session.kind][requested];
  return step === "forgot-sent" && !at.resetSent ? "forgot" : step;
}
