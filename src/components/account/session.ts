export type OnSessionEnded = (listener: () => void) => () => void;

export type OpenSession<Edits> = {
  /** Calls the listener when the session ends, except by this tab's own sign-out. */
  readonly onEnded: OnSessionEnded;
  keep(email: string, edits: Edits): void;
  /** Gives the kept edits back once, and only to the account that made them. */
  take(email: string): Edits | null;
};

export class OrganisationAccount extends Error {
  constructor(readonly organisation: string) {
    super(`${organisation} is signed in with an organisation account`);
  }
}
