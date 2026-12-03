import type { AccountType, AuthSession, GithubProfile, Provider } from "./model";

export type AuthRefusal =
  | { kind: "wrong-credentials" }
  | { kind: "unconfirmed"; email: string }
  | { kind: "same-password" }
  | { kind: "unavailable"; message: string };

export type Result<T> = { ok: true; value: T } | { ok: false; refusal: AuthRefusal };

/** Everything the sign-up, sign-in and reset screens read or write. */
export interface AuthPort {
  session(): Promise<AuthSession>;
  /** Changes made outside the screen: a confirmation or reset link opened, a sign-out elsewhere. */
  subscribe(listener: (session: AuthSession) => void): () => void;
  signUp(input: {
    type: AccountType;
    email: string;
    password: string;
  }): Promise<Result<AuthSession>>;
  /** Sends the confirmation link again. The session waits for that email. */
  resendConfirmation(email: string): Promise<Result<AuthSession>>;
  signIn(input: { email: string; password: string }): Promise<Result<AuthSession>>;
  /** Sign-up passes the account type; sign-in passes null. */
  continueWith(provider: Provider, type: AccountType | null): Promise<Result<AuthSession>>;
  linkGithub(): Promise<Result<GithubProfile>>;
  finishNgo(input: {
    orgName: string;
    fullName: string;
    title: string;
    authority: true;
    terms: true;
  }): Promise<Result<AuthSession>>;
  finishVolunteer(input: { terms: true }): Promise<Result<AuthSession>>;
  /** Signs out. The next sign-in returns to the finish step. */
  finishLater(): Promise<Result<void>>;
  /** The same answer for any well-formed email. */
  requestReset(email: string): Promise<Result<void>>;
  /** Needs the recovering session that the reset link opens. */
  saveNewPassword(password: string): Promise<Result<void>>;
  signOut(): Promise<Result<void>>;
}
