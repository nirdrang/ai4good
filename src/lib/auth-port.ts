import type { AuthError, Session, SupabaseClient } from "@supabase/supabase-js";
import type { AuthPort, AuthRefusal, Result } from "../components/sign-in/port";
import type {
  Account,
  AccountType,
  AuthSession,
  GithubProfile,
  Provider,
} from "../components/sign-in/model";
import { AUTHORITY_STATEMENT, RESEND_WAIT_SECONDS } from "../components/sign-in/model";

export type AccountStatus = {
  email: string;
  emailConfirmed: boolean;
  type: AccountType | null;
  finished: boolean;
  name: string | null;
  organizationId: string | null;
  organizationName: string | null;
  github: GithubProfile | null;
};

export type RealAuthPort = AuthPort & { status(): Promise<AccountStatus | null> };

const TERMS_VERSION = "tos-platform-promise-v1";
const TYPE_KEY = "ai4good.sign-up-type";
const AWAITING_KEY = "ai4good.awaiting-type";
const RECOVERING_KEY = "ai4good.recovering";
const UNANSWERED = "This service is not answering. Try again in a few minutes.";
const FAILED = "That did not work. Try again in a minute.";
const NO_SCREEN_TYPE = "This account does not sign in on this page.";
const SIGN_IN_AGAIN = "Sign in again to finish signing up.";

function ok<T>(value: T): Result<T> {
  return { ok: true, value };
}

function refused<T>(refusal: AuthRefusal): Result<T> {
  return { ok: false, refusal };
}

function unavailable<T>(message: string): Result<T> {
  return refused({ kind: "unavailable", message });
}

function waitSeconds(message: string): number {
  const match = /(\d+)\s*seconds?/.exec(message);
  return match ? Number(match[1]) : RESEND_WAIT_SECONDS;
}

function refusalOf(error: AuthError, email = ""): AuthRefusal {
  switch (error.code) {
    case "invalid_credentials":
      return { kind: "wrong-credentials" };
    case "email_not_confirmed":
      return { kind: "unconfirmed", email };
    case "same_password":
      return { kind: "same-password" };
    case "identity_already_exists":
      return { kind: "github-taken" };
    case "over_email_send_rate_limit":
      return { kind: "too-soon", retryInSeconds: waitSeconds(error.message) };
  }
  if (error.status === undefined || error.status === 0 || error.status >= 500)
    return { kind: "unavailable", message: UNANSWERED };
  return { kind: "unavailable", message: error.message || FAILED };
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function accountType(value: unknown): AccountType | null {
  return value === "ngo" || value === "volunteer" ? value : null;
}

function githubProfile(value: unknown): GithubProfile | null {
  if (!record(value) || typeof value.handle !== "string") return null;
  const { languages, repositories, contributions } = value;
  const stats =
    Array.isArray(languages) &&
    typeof repositories === "number" &&
    typeof contributions === "string"
      ? {
          languages: languages.filter((item) => typeof item === "string"),
          repositories,
          contributions,
        }
      : null;
  return { handle: value.handle, stats };
}

function accountStatus(value: unknown): AccountStatus | null {
  if (!record(value) || value.ok !== true) return null;
  return {
    email: text(value.email) ?? "",
    emailConfirmed: value.emailConfirmed === true,
    type: accountType(value.type),
    finished: value.finished === true,
    name: text(value.name),
    organizationId: text(value.organizationId),
    organizationName: text(value.organizationName),
    github: githubProfile(value.github),
  };
}

function via(session: Session): Account["via"] {
  const provider = session.user.app_metadata.provider;
  return provider === "google" || provider === "github" ? provider : "email";
}

function account(status: AccountStatus, type: AccountType, signedInVia: Account["via"]): Account {
  const label =
    type === "ngo" ? status.organizationName : status.github ? `@${status.github.handle}` : null;
  return {
    email: status.email,
    type,
    via: signedInVia,
    name: status.name,
    github: status.github,
    who: status.finished
      ? `${[status.name, label].filter(Boolean).join(" · ")} (${status.email})`
      : null,
  };
}

function browserStorage(): Storage | null {
  return typeof sessionStorage === "undefined" ? null : sessionStorage;
}

function awaitingTypes(): Record<string, AccountType> {
  if (typeof localStorage === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(AWAITING_KEY) ?? "{}");
    return record(parsed) ? (parsed as Record<string, AccountType>) : {};
  } catch {
    return {};
  }
}

function rememberAwaitingType(email: string, type: AccountType): void {
  if (typeof localStorage === "undefined") return;
  localStorage.setItem(
    AWAITING_KEY,
    JSON.stringify({ ...awaitingTypes(), [email.trim().toLowerCase()]: type }),
  );
}

function awaitingType(email: string): AccountType | null {
  return accountType(awaitingTypes()[email.trim().toLowerCase()]);
}

const redirecting = <T>(): Promise<T> => new Promise<T>(() => {});

export function authPort(client: SupabaseClient, opts: { redirectTo: string }): RealAuthPort {
  const { redirectTo } = opts;
  const listeners = new Set<(session: AuthSession) => void>();
  const resets = new Map<string, number>();
  let recovering =
    (typeof location !== "undefined" && /type=recovery/.test(location.hash)) ||
    browserStorage()?.getItem(RECOVERING_KEY) === "1";
  function setRecovering(value: boolean): void {
    recovering = value;
    if (value) browserStorage()?.setItem(RECOVERING_KEY, "1");
    else browserStorage()?.removeItem(RECOVERING_KEY);
  }
  if (recovering) setRecovering(true);
  let awaiting: { email: string; type: AccountType } | null = null;
  let own = 0;

  async function quietly<T>(run: () => Promise<T>): Promise<T> {
    own += 1;
    try {
      return await run();
    } finally {
      own -= 1;
    }
  }

  client.auth.onAuthStateChange((event) => {
    if (event === "PASSWORD_RECOVERY") setRecovering(true);
    if (event === "SIGNED_OUT") setRecovering(false);
    if (event === "SIGNED_IN") awaiting = null;
    if (own > 0 || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED") return;
    setTimeout(() => {
      void current().then((next) => listeners.forEach((listener) => listener(next)));
    }, 0);
  });

  async function status(): Promise<AccountStatus | null> {
    const { data, error } = await client.functions.invoke("account-status", { body: {} });
    return error ? null : accountStatus(data);
  }

  async function chosenType(
    found: AccountStatus,
    signedInVia: Account["via"],
  ): Promise<AccountType> {
    if (found.type !== null) return found.type;
    const storage = browserStorage();
    const stored = accountType(storage?.getItem(TYPE_KEY));
    const type = stored ?? (signedInVia === "github" ? "volunteer" : "ngo");
    const { error } = await quietly(() =>
      client.auth.updateUser({ data: { account_type: type } }),
    );
    if (!error) storage?.removeItem(TYPE_KEY);
    return type;
  }

  async function current(justFinished = false): Promise<AuthSession> {
    const { data } = await client.auth.getSession();
    const session = data.session;
    if (!session)
      return awaiting ? { kind: "awaiting-confirmation", ...awaiting } : { kind: "signed-out" };
    if (recovering) return { kind: "recovering", email: session.user.email ?? "" };
    const found = await status();
    if (!found || (found.finished && found.type === null)) return { kind: "signed-out" };
    const signedInVia = via(session);
    const type = await chosenType(found, signedInVia);
    if (!found.emailConfirmed) return { kind: "awaiting-confirmation", email: found.email, type };
    const view = account(found, type, signedInVia);
    return found.finished
      ? { kind: "signed-in", account: view, justFinished }
      : { kind: "unfinished", account: view };
  }

  async function completeSignup(body: Record<string, unknown>): Promise<Result<AuthSession>> {
    const before = await current();
    if (before.kind !== "unfinished") return unavailable(SIGN_IN_AGAIN);
    const { error } = await client.functions.invoke("complete-signup", {
      body: { accountType: before.account.type, acknowledgmentTextVersion: TERMS_VERSION, ...body },
    });
    if (error) return unavailable(FAILED);
    return ok(await current(true));
  }

  return {
    status,
    session: () => current(),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    async signUp({ type, email, password }) {
      const { data, error } = await quietly(() =>
        client.auth.signUp({
          email,
          password,
          options: { data: { account_type: type }, emailRedirectTo: redirectTo },
        }),
      );
      if (error && error.code !== "user_already_exists") return refused(refusalOf(error));
      if (data.session) return ok(await current());
      rememberAwaitingType(email, type);
      awaiting = { email, type };
      return ok({ kind: "awaiting-confirmation", email, type });
    },
    async resendConfirmation(email) {
      const { error } = await client.auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: redirectTo },
      });
      if (error) return refused(refusalOf(error));
      const type =
        (awaiting?.email === email ? awaiting.type : null) ?? awaitingType(email) ?? "ngo";
      awaiting = { email, type };
      return ok({ kind: "awaiting-confirmation", email, type });
    },
    async signIn({ email, password }) {
      const { error } = await quietly(() => client.auth.signInWithPassword({ email, password }));
      if (error) return refused(refusalOf(error, email));
      awaiting = null;
      const found = await status();
      if (!found) {
        await quietly(() => client.auth.signOut());
        return unavailable(UNANSWERED);
      }
      if (found.finished && found.type === null) {
        await quietly(() => client.auth.signOut());
        return unavailable(NO_SCREEN_TYPE);
      }
      return ok(await current());
    },
    async continueWith(provider: Provider, type: AccountType | null) {
      const storage = browserStorage();
      if (type) storage?.setItem(TYPE_KEY, type);
      else storage?.removeItem(TYPE_KEY);
      const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo } });
      if (error) return refused(refusalOf(error));
      return redirecting();
    },
    async linkGithub() {
      const before = await current();
      if (before.kind !== "unfinished") return unavailable("Sign in again to link GitHub.");
      if (before.account.github) return ok(before.account.github);
      const { error } = await client.auth.linkIdentity({
        provider: "github",
        options: { redirectTo },
      });
      if (error) return refused(refusalOf(error));
      return redirecting();
    },
    finishNgo: (input) =>
      completeSignup({
        organizationName: input.orgName,
        signerName: input.fullName,
        signerTitle: input.title,
        authorityAttestation: AUTHORITY_STATEMENT,
      }),
    async finishVolunteer() {
      const finished = await completeSignup({});
      if (finished.ok)
        await client.functions.invoke("volunteer-home", {
          body: { timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
        });
      return finished;
    },
    async finishLater() {
      await quietly(() => client.auth.signOut());
      return ok(undefined);
    },
    async requestReset(email) {
      const key = email.trim().toLowerCase();
      const last = resets.get(key);
      const left = last === undefined ? 0 : last + RESEND_WAIT_SECONDS * 1000 - Date.now();
      if (left > 0) return refused({ kind: "too-soon", retryInSeconds: Math.ceil(left / 1000) });
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo });
      if (error && error.code !== "over_email_send_rate_limit") return refused(refusalOf(error));
      resets.set(key, Date.now());
      return ok(undefined);
    },
    async saveNewPassword(password) {
      const { data } = await client.auth.getSession();
      if (!recovering || !data.session) return unavailable("Open the reset link again.");
      const { error } = await quietly(() => client.auth.updateUser({ password }));
      if (error) return refused(refusalOf(error));
      await quietly(() => client.auth.signOut());
      setRecovering(false);
      return ok(undefined);
    },
    async signOut() {
      await quietly(() => client.auth.signOut());
      awaiting = null;
      setRecovering(false);
      return ok(undefined);
    },
  };
}
