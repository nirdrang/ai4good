import type { OpenSession } from "../account/session";
import type { DeclineDraft, DeclineReason, Invitation, MatchState, Terms, Viewer } from "./model";

export type ReadyInvitation = {
  readonly kind: "ready";
  readonly viewer: Viewer;
  readonly invitation: Invitation;
  readonly terms: Terms;
  readonly match: MatchState;
};

export type InvitationSnapshot = { readonly kind: "signed-out" } | ReadyInvitation;

export type DeclineEdits = { readonly decline: DeclineDraft; readonly open: boolean };

export interface InvitationPort {
  readonly session?: OpenSession<DeclineEdits>;
  load(): Promise<InvitationSnapshot>;
  /** Stores the agreed terms version first when one is given, then records the consent. */
  accept(input: { readonly agreedTermsVersion: number | null }): Promise<ReadyInvitation>;
  decline(input: {
    readonly reason: DeclineReason;
    readonly note: string | null;
  }): Promise<ReadyInvitation>;
  signOut(): Promise<InvitationSnapshot>;
  signIn(): Promise<InvitationSnapshot>;
}
