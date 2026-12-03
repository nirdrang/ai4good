import type { Account, AccountType } from "./model";

export type Busy = "submit" | "google" | "github" | "link" | "later" | "resend";

export type Notice =
  | { kind: "signed-out" }
  | { kind: "finish-later"; via: Account["via"] }
  | { kind: "password-changed" };

export type SignInError = { text: string; unconfirmed: boolean; badEmail: boolean };

export type MailWait = { email: string; until: number };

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
  failure: string | null;
  signInError: SignInError | null;
  notice: Notice | null;
  resent: boolean;
  confirmWait: MailWait | null;
  resetSentTo: string | null;
  resetResent: boolean;
  resetWait: MailWait | null;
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
  | { type: "busy"; busy: Busy }
  | { type: "failed"; message: string }
  | { type: "sign-in-refused"; error: SignInError; clearPassword: boolean }
  | { type: "arrive"; sentEmail: string | null; name: string | null; finishing: string | null }
  | { type: "restart" }
  | { type: "set"; patch: Partial<Draft> };

export function initialDraft(notice: Notice | null = null): Draft {
  return {
    type: null,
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
    failure: null,
    signInError: null,
    notice,
    resent: false,
    confirmWait: null,
    resetSentTo: null,
    resetResent: false,
    resetWait: null,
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

export function draftReducer(draft: Draft, event: DraftEvent): Draft {
  switch (event.type) {
    case "pick-type":
      return { ...draft, type: event.value, oauthTried: false };
    case "edit":
      if (event.field === "email" && draft.signInError?.unconfirmed) {
        return {
          ...draft,
          email: event.value,
          signInError: { ...draft.signInError, unconfirmed: false },
        };
      }
      return { ...draft, [event.field]: event.value };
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
      return { ...draft, busy: event.busy, failure: null };
    case "failed":
      return { ...draft, busy: null, failure: event.message };
    case "sign-in-refused":
      return {
        ...draft,
        busy: null,
        showPassword: false,
        notice: null,
        signInError: event.error,
        password: event.clearPassword ? "" : draft.password,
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
        email: event.sentEmail ?? draft.email,
        fullName: kept.fullName || (event.name ?? ""),
        tried: false,
        oauthTried: false,
        busy: null,
        failure: null,
        showPassword: false,
        signInError: null,
      };
    }
    case "restart":
      return initialDraft();
    case "set":
      return { ...draft, ...event.patch };
  }
}
