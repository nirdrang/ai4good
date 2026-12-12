import type { AuthPort, Result } from "../../../src/components/sign-in/port";
import {
  AUTHORITY_STATEMENT,
  RESEND_WAIT_SECONDS,
  type Account,
  type AccountType,
  type AuthSession,
  type GithubProfile,
  type Provider,
} from "../../../src/components/sign-in/model";

export const AUTH_SCENARIOS = [
  "sign-up",
  "check",
  "finish-ngo",
  "finish-volunteer",
  "sign-in",
  "forgot",
] as const;
export type AuthScenario = (typeof AUTH_SCENARIOS)[number];
export type AuthPace = "test" | "demo";

export type Outbox =
  | { kind: "empty" }
  | { kind: "confirm"; email: string }
  | { kind: "confirmed"; email: string }
  | { kind: "taken"; email: string }
  | { kind: "reset"; email: string; known: boolean };

export type Acknowledgment = {
  email: string;
  orgName: string;
  signerName: string;
  signerTitle: string;
  authorityStatement: string;
};

type Stored = {
  email: string;
  password: string | null;
  confirmed: boolean;
  type: AccountType;
  name: string | null;
  github: GithubProfile | null;
  org: string | null;
  finished: boolean;
};

export type Person = { email: string; name: string };

const DANA: Person = { email: "dana@harborkitchen.org", name: "Dana Okonkwo" };
const SAM: Person = { email: "sam.rivera@gmail.com", name: "Sam Rivera" };
const SAM_GITHUB: GithubProfile = {
  handle: "samrivera",
  stats: {
    languages: ["TypeScript", "Python", "SQL"],
    repositories: 23,
    contributions: "37 public GitHub activities in the last 90 days",
  },
};

function danaFinished(): Stored {
  return {
    email: DANA.email,
    password: "Harbor-2026",
    confirmed: true,
    type: "ngo",
    name: DANA.name,
    github: null,
    org: "Harbor Community Kitchen",
    finished: true,
  };
}

function samFinished(): Stored {
  return {
    email: SAM.email,
    password: "Rivera-2026",
    confirmed: true,
    type: "volunteer",
    name: SAM.name,
    github: SAM_GITHUB,
    org: null,
    finished: true,
  };
}

function whoLine(stored: Stored): string {
  const label =
    stored.type === "ngo" ? stored.org : stored.github ? `@${stored.github.handle}` : null;
  return `${[stored.name, label].filter(Boolean).join(" · ")} (${stored.email})`;
}

function view(stored: Stored, via: Account["via"]): Account {
  return {
    email: stored.email,
    type: stored.type,
    via,
    name: stored.name,
    github: stored.github,
    who: stored.finished ? whoLine(stored) : null,
  };
}

function seed(scenario: AuthScenario): {
  accounts: Stored[];
  session: AuthSession;
  outbox: Outbox;
} {
  const signedOut: AuthSession = { kind: "signed-out" };
  switch (scenario) {
    case "sign-up":
      return { accounts: [], session: signedOut, outbox: { kind: "empty" } };
    case "check":
      return {
        accounts: [
          { ...danaFinished(), confirmed: false, org: null, finished: false },
          samFinished(),
        ],
        session: { kind: "awaiting-confirmation", email: DANA.email, type: "ngo" },
        outbox: { kind: "confirm", email: DANA.email },
      };
    case "finish-ngo": {
      const dana: Stored = { ...danaFinished(), org: null, finished: false };
      return {
        accounts: [dana, samFinished()],
        session: { kind: "unfinished", account: view(dana, "email") },
        outbox: { kind: "empty" },
      };
    }
    case "finish-volunteer": {
      const sam: Stored = { ...samFinished(), github: null, finished: false };
      return {
        accounts: [danaFinished(), sam],
        session: { kind: "unfinished", account: view(sam, "email") },
        outbox: { kind: "empty" },
      };
    }
    case "sign-in":
    case "forgot":
      return {
        accounts: [danaFinished(), samFinished()],
        session: signedOut,
        outbox: { kind: "empty" },
      };
  }
}

export type AuthWorld = {
  port: AuthPort;
  session(): AuthSession;
  outbox(): Outbox;
  googleSignIn(): Person;
  knownEmails(): string[];
  acknowledgments(): readonly Acknowledgment[];
  watch(listener: () => void): () => void;
  openConfirmation(): void;
  openResetLink(): void;
};

type MailKind = "confirm" | "reset";

export function openAuthWorld(
  scenario: AuthScenario,
  opts: { pace: AuthPace; now: () => number; outage?: boolean },
): AuthWorld {
  const { pace, now, outage = false } = opts;
  const start = seed(scenario);
  const accounts = new Map(start.accounts.map((stored) => [stored.email, stored]));
  let session = start.session;
  let outbox = start.outbox;
  let googlePerson: Person | null = null;
  const acknowledgments: Acknowledgment[] = [];
  const lastMail = new Map<string, number>();
  const resetLinks = new Set<string>();
  let githubHolder = start.accounts.find((stored) => stored.github)?.email ?? null;
  const outside = new Set<(session: AuthSession) => void>();
  const watchers = new Set<() => void>();

  async function superseded(): Promise<boolean> {
    const before = session;
    await new Promise<void>((done) => setTimeout(done, pace === "demo" ? 700 : 0));
    return session !== before;
  }
  const changed = () => watchers.forEach((listener) => listener());
  const ok = <T>(value: T): Result<T> => ({ ok: true, value });
  const refused = (message: string): Result<never> => ({
    ok: false,
    refusal: { kind: "unavailable", message },
  });
  const movedOn = () => refused("Something changed while this was in progress. Try again.");
  const unanswered = () => refused("This service is not answering. Try again in a few minutes.");

  function tooSoon(kind: MailKind, email: string): Result<never> | null {
    const key = `${kind} ${email.toLowerCase()}`;
    const last = lastMail.get(key);
    const left = last === undefined ? 0 : last + RESEND_WAIT_SECONDS * 1000 - now();
    if (left > 0)
      return { ok: false, refusal: { kind: "too-soon", retryInSeconds: Math.ceil(left / 1000) } };
    lastMail.set(key, now());
    return null;
  }

  function enter(next: AuthSession): AuthSession {
    const staleNote =
      (outbox.kind === "taken" && next.kind !== "awaiting-confirmation") ||
      (outbox.kind === "confirmed" && (next.kind === "signed-in" || next.kind === "signed-out"));
    if (staleNote) outbox = { kind: "empty" };
    session = next;
    changed();
    return next;
  }

  function signedInAs(stored: Stored, via: Account["via"]): AuthSession {
    return stored.finished
      ? { kind: "signed-in", account: view(stored, via), justFinished: false }
      : { kind: "unfinished", account: view(stored, via) };
  }

  function current(): Stored | null {
    return session.kind === "unfinished" ? (accounts.get(session.account.email) ?? null) : null;
  }

  const port: AuthPort = {
    async session() {
      return session;
    },
    subscribe(listener) {
      outside.add(listener);
      return () => outside.delete(listener);
    },
    async signUp({ type, email, password }) {
      if (await superseded()) return movedOn();
      if (outage) return unanswered();
      const key = email.toLowerCase();
      const refusal = tooSoon("confirm", key);
      if (refusal) return refusal;
      const existing = accounts.get(key);
      if (!existing?.confirmed) {
        accounts.set(key, {
          email: key,
          password,
          confirmed: false,
          type,
          name: null,
          github: null,
          org: null,
          finished: false,
        });
      }
      outbox = existing?.confirmed
        ? { kind: "taken", email: key }
        : { kind: "confirm", email: key };
      return ok(enter({ kind: "awaiting-confirmation", email, type }));
    },
    async resendConfirmation(email) {
      if (await superseded()) return movedOn();
      if (outage) return unanswered();
      const refusal = tooSoon("confirm", email);
      if (refusal) return refusal;
      const stored = accounts.get(email.toLowerCase());
      if (stored?.confirmed) return ok(session);
      if (stored) outbox = { kind: "confirm", email: stored.email };
      return ok(enter({ kind: "awaiting-confirmation", email, type: stored?.type ?? "ngo" }));
    },
    async signIn({ email, password }) {
      if (await superseded()) return movedOn();
      const stored = accounts.get(email.toLowerCase());
      if (!stored || stored.password !== password) {
        return { ok: false, refusal: { kind: "wrong-credentials" } };
      }
      if (!stored.confirmed)
        return { ok: false, refusal: { kind: "unconfirmed", email: stored.email } };
      return ok(enter(signedInAs(stored, "email")));
    },
    async continueWith(provider: Provider, type: AccountType | null) {
      if (await superseded()) return movedOn();
      if (outage) return unanswered();
      const person =
        provider === "github" || type === "volunteer"
          ? SAM
          : type === "ngo"
            ? DANA
            : (googlePerson ?? DANA);
      if (provider === "google" && type !== null) googlePerson = person;
      const linked = provider === "github" && githubHolder ? accounts.get(githubHolder) : undefined;
      let stored = linked ?? accounts.get(person.email);
      if (!stored) {
        stored = {
          email: person.email,
          password: null,
          confirmed: true,
          type: type ?? (provider === "github" ? "volunteer" : "ngo"),
          name: person.name,
          github: null,
          org: null,
          finished: false,
        };
        accounts.set(person.email, stored);
      }
      stored.confirmed = true;
      if (provider === "github" && stored.type === "volunteer") {
        stored.github ??= SAM_GITHUB;
        stored.name ??= SAM.name;
        githubHolder = stored.email;
      }
      return ok(enter(signedInAs(stored, provider)));
    },
    async linkGithub() {
      if (await superseded()) return movedOn();
      if (outage) return unanswered();
      const stored = current();
      if (!stored) return refused("Sign in again to link GitHub.");
      if (githubHolder !== null && githubHolder !== stored.email)
        return { ok: false, refusal: { kind: "github-taken" } };
      stored.github = SAM_GITHUB;
      stored.name ??= SAM.name;
      githubHolder = stored.email;
      if (session.kind === "unfinished")
        enter({ kind: "unfinished", account: { ...session.account, github: SAM_GITHUB } });
      return ok(SAM_GITHUB);
    },
    async finishNgo(input) {
      if (await superseded()) return movedOn();
      const stored = current();
      if (!stored || session.kind !== "unfinished" || stored.type !== "ngo") {
        return refused("Sign in again to finish signing up.");
      }
      acknowledgments.push({
        email: stored.email,
        orgName: input.orgName,
        signerName: input.fullName,
        signerTitle: input.title,
        authorityStatement: AUTHORITY_STATEMENT,
      });
      stored.name = input.fullName;
      stored.org = input.orgName;
      stored.finished = true;
      return ok(
        enter({
          kind: "signed-in",
          account: view(stored, session.account.via),
          justFinished: true,
        }),
      );
    },
    async finishVolunteer() {
      if (await superseded()) return movedOn();
      const stored = current();
      if (!stored?.github || session.kind !== "unfinished")
        return refused("Link GitHub to finish.");
      stored.finished = true;
      return ok(
        enter({
          kind: "signed-in",
          account: view(stored, session.account.via),
          justFinished: true,
        }),
      );
    },
    async finishLater() {
      if (await superseded()) return movedOn();
      enter({ kind: "signed-out" });
      return ok(undefined);
    },
    async requestReset(email) {
      if (await superseded()) return movedOn();
      if (outage) return unanswered();
      const key = email.toLowerCase();
      const known = accounts.has(key);
      const refusal = tooSoon("reset", key);
      if (!refusal && known) resetLinks.add(key);
      if (!known || resetLinks.has(key)) outbox = { kind: "reset", email, known };
      changed();
      return refusal ?? ok(undefined);
    },
    async saveNewPassword(password) {
      if (await superseded()) return movedOn();
      if (session.kind !== "recovering") return refused("Open the reset link again.");
      const stored = accounts.get(session.email.toLowerCase());
      if (stored?.password === password) return { ok: false, refusal: { kind: "same-password" } };
      if (stored) stored.password = password;
      enter({ kind: "signed-out" });
      return ok(undefined);
    },
    async signOut() {
      if (await superseded()) return movedOn();
      enter({ kind: "signed-out" });
      return ok(undefined);
    },
  };

  function fromOutside(next: AuthSession) {
    enter(next);
    outside.forEach((listener) => listener(next));
  }

  return {
    port,
    session: () => session,
    outbox: () => outbox,
    googleSignIn: () => googlePerson ?? DANA,
    knownEmails: () =>
      [...accounts.values()].filter((stored) => stored.confirmed).map((stored) => stored.email),
    acknowledgments: () => acknowledgments,
    watch(listener) {
      watchers.add(listener);
      return () => watchers.delete(listener);
    },
    openConfirmation() {
      if (outbox.kind !== "confirm") return;
      const stored = accounts.get(outbox.email);
      if (!stored) {
        outbox = { kind: "empty" };
        return changed();
      }
      stored.confirmed = true;
      outbox = { kind: "confirmed", email: stored.email };
      fromOutside(signedInAs(stored, "email"));
    },
    openResetLink() {
      if (outbox.kind !== "reset" || !resetLinks.delete(outbox.email.toLowerCase())) return;
      const email = outbox.email;
      outbox = { kind: "empty" };
      fromOutside({ kind: "recovering", email });
    },
  };
}
