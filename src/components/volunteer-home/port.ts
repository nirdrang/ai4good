import type { OpenSession } from "../account/session";
import type {
  AssignedProject,
  Invitation,
  Notice,
  Profile,
  ProfileDraft,
  ProfileInput,
  Volunteer,
} from "./model";

export type ReadyHome = {
  readonly kind: "ready";
  readonly volunteer: Volunteer;
  readonly invitation: Invitation | null;
  readonly project: AssignedProject | null;
  readonly profile: Profile;
  readonly notice: Notice | null;
};

export type HomeSnapshot = { readonly kind: "signed-out" } | ReadyHome;

export type OpenTarget =
  | { readonly kind: "invitation"; readonly projectId: string }
  | { readonly kind: "prd-workspace"; readonly projectId: string }
  | { readonly kind: "prd-answers"; readonly projectId: string }
  | { readonly kind: "prd-read"; readonly projectId: string }
  | { readonly kind: "ui-design"; readonly projectId: string }
  | { readonly kind: "project-page"; readonly projectId: string };

export type AskToLeave = (leave: () => void) => void;

export class ProfileNotSaved extends Error {
  constructor(readonly reason: string) {
    super(reason);
  }
}

export type ProfileEdits = { readonly draft: ProfileDraft; readonly typed: string };

export interface VolunteerHomePort {
  readonly session?: OpenSession<ProfileEdits>;
  load(): Promise<HomeSnapshot>;
  saveProfile(input: ProfileInput): Promise<HomeSnapshot>;
  signOut(): Promise<HomeSnapshot>;
  signIn(): Promise<HomeSnapshot>;
}
