import type { OrgProfile, ProfileInput, ProjectSummary } from "./model";

export type Person = { readonly name: string; readonly email: string };

export type HomeSnapshot =
  | { readonly kind: "signed-out" }
  | { readonly kind: "needs-profile"; readonly person: Person; readonly orgName: string }
  | {
      readonly kind: "ready";
      readonly person: Person;
      readonly profile: OrgProfile;
      readonly projects: readonly ProjectSummary[];
    };

export interface OrgHomePort {
  load(): Promise<HomeSnapshot>;
  saveProfile(input: ProfileInput): Promise<HomeSnapshot>;
  discardDraft(projectId: string): Promise<HomeSnapshot>;
  signOut(): Promise<HomeSnapshot>;
  signIn(): Promise<HomeSnapshot>;
}
