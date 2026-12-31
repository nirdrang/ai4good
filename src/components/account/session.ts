export type OnSessionEnded = (listener: () => void) => () => void;

export type OpenSession<Edits> = {
  readonly onEnded: OnSessionEnded;
  keep(email: string, edits: Edits): void;
  take(email: string): Edits | null;
};

export class OrganisationAccount extends Error {
  constructor(readonly organisation: string) {
    super(`${organisation} is signed in with an organisation account`);
  }
}

export class VolunteerAccount extends Error {
  constructor(readonly volunteer: string) {
    super(`${volunteer} is signed in with a volunteer account`);
  }
}
