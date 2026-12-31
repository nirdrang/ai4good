import { emailProblem, type Account, type AccountType } from "./model";

export type Busy = "submit" | "google" | "github" | "link" | "later" | "resend";

export type Notice =
  | { kind: "signed-out" }
  | { kind: "finish-later"; via: Account["via"] }
  | { kind: "password-changed" };

export type SignInError = {
  text: string;
  unconfirmed: boolean;
  check: "email" | "missing" | null;
};

export type MailKind = "confirm" | "reset";

export type MailWait = { kind: MailKind; email: string; until: number };

export function waitKey(kind: MailKind, email: string): string {
  return `${kind} ${email.trim().toLowerCase()}`;
}

export type Draft = {
  type: AccountType | null;
  email: string;
  password: string;
  orgName: string;
  fullName: string;
  title: string;
  authority: boolean;
  terms: boolean;
  consentReset: boolean;
  showPassword: boolean;
  tried: boolean;
  oauthTried: boolean;
  busy: Busy | null;
  busyCall: number | null;
  failure: string | null;
  signInError: SignInError | null;
  notice: Notice | null;
  emailFirst: boolean;
  resent: boolean;
  waits: Record<string, number>;
  resetSentTo: string | null;
  resetResent: boolean;
  refusedPassword: string | null;
  finishingFor: string | null;
};

export type DraftEvent =
  | { type: "pick-type"; value: AccountType }
  | { type: "edit"; field: "email" | "password" | "fullName" | "title"; value: string }
  | { type: "edit-org"; value: string }
  | { type: "tick"; field: "authority" | "terms" }
  | { type: "toggle-password" }
  | { type: "invalid"; via: "submit" | "oauth" }
  | { type: "busy"; busy: Busy; call: number }
  | { type: "idle"; call: number; patch?: Partial<Draft> }
  | { type: "failed"; call: number; message: string }
  | { type: "sign-in-refused"; error: SignInError; clearPassword: boolean; call: number | null }
  | { type: "wait"; wait: MailWait }
  | {
      type: "arrive";
      sentEmail: string | null;
      name: string | null;
      finishing: string | null;
      recovering: string | null;
    }
  | { type: "restart" }
  | { type: "set"; patch: Partial<Draft> };

export function initialDraft(notice: Notice | null = null, type: AccountType | null = null): Draft {
  return {
    type,
    email: "",
    password: "",
    orgName: "",
    fullName: "",
    title: "",
    authority: false,
    terms: false,
    consentReset: false,
    showPassword: false,
    tried: false,
    oauthTried: false,
    busy: null,
    busyCall: null,
    failure: null,
    signInError: null,
    notice,
    emailFirst: false,
    resent: false,
    waits: {},
    resetSentTo: null,
    resetResent: false,
    refusedPassword: null,
    finishingFor: null,
  };
}

const FRESH_FINISH = {
  orgName: "",
  fullName: "",
  title: "",
  authority: false,
  terms: false,
  consentReset: false,
} satisfies Partial<Draft>;

function settle(draft: Draft, call: number | null): Draft {
  return call !== null && draft.busyCall === call
    ? { ...draft, busy: null, busyCall: null }
    : draft;
}

function fixSignIn(draft: Draft, field: string): Draft {
  const error = draft.signInError;
  if (!error) return draft;
  const fixed =
    error.check === "email"
      ? emailProblem(draft.email.trim()) === null
      : error.check === "missing"
        ? draft.email.trim() !== "" && draft.password !== ""
        : false;
  if (fixed) return { ...draft, signInError: null };
  if (field === "email" && error.unconfirmed)
    return { ...draft, signInError: { ...error, unconfirmed: false } };
  return draft;
}

export function draftReducer(draft: Draft, event: DraftEvent): Draft {
  switch (event.type) {
    case "pick-type":
      return { ...draft, type: event.value, oauthTried: false };
    case "edit":
      return fixSignIn({ ...draft, [event.field]: event.value }, event.field);
    case "edit-org":
      return draft.authority || draft.terms
        ? { ...draft, orgName: event.value, authority: false, terms: false, consentReset: true }
        : { ...draft, orgName: event.value };
    case "tick":
      return { ...draft, [event.field]: !draft[event.field] };
    case "toggle-password":
      return { ...draft, showPassword: !draft.showPassword };
    case "invalid":
      return event.via === "oauth"
        ? { ...draft, oauthTried: true }
        : { ...draft, tried: true, showPassword: false };
    case "busy":
      return { ...draft, busy: event.busy, busyCall: event.call, failure: null };
    case "idle":
      return settle({ ...draft, ...event.patch }, event.call);
    case "failed":
      return draft.busyCall === event.call
        ? { ...settle(draft, event.call), failure: event.message, showPassword: false }
        : draft;
    case "sign-in-refused":
      return settle(
        {
          ...draft,
          showPassword: false,
          notice: null,
          signInError: event.error,
          password: event.clearPassword ? "" : draft.password,
        },
        event.call,
      );
    case "wait":
      return {
        ...draft,
        waits: { ...draft.waits, [waitKey(event.wait.kind, event.wait.email)]: event.wait.until },
      };
    case "arrive": {
      const other =
        event.finishing !== null &&
        draft.finishingFor !== null &&
        event.finishing !== draft.finishingFor;
      const kept = other ? { ...draft, ...FRESH_FINISH } : draft;
      return {
        ...kept,
        finishingFor: event.finishing ?? draft.finishingFor,
        email: event.recovering ?? event.sentEmail ?? draft.email,
        password: event.recovering === null ? draft.password : "",
        fullName: kept.fullName || (event.name ?? ""),
        tried: false,
        oauthTried: false,
        busy: null,
        busyCall: null,
        failure: null,
        showPassword: false,
        signInError: null,
      };
    }
    case "restart":
      return { ...initialDraft(), waits: draft.waits };
    case "set":
      return { ...draft, ...event.patch };
  }
}
