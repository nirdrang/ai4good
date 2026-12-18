import type { DeclineReason, Invitation, MatchState, Terms, Viewer } from "./model";

export type InvitationSnapshot =
  | { readonly kind: "signed-out" }
  | {
      readonly kind: "ready";
      readonly viewer: Viewer;
      readonly invitation: Invitation;
      readonly terms: Terms;
      readonly match: MatchState;
    };

export interface InvitationPort {
  load(): Promise<InvitationSnapshot>;
  /** Stores the agreed terms version first when one is given, then records the consent. */
  accept(input: { readonly agreedTermsVersion: number | null }): Promise<MatchState>;
  decline(input: {
    readonly reason: DeclineReason;
    readonly note: string | null;
  }): Promise<MatchState>;
  signOut(): Promise<InvitationSnapshot>;
  signIn(): Promise<InvitationSnapshot>;
}
