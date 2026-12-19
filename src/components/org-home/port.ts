import type { Credit } from "@/components/account/credit";
import type { OrgProfile, ProfileDraft, ProfileInput, ProjectSummary } from "./model";

export type Person = { readonly name: string; readonly email: string };

export type HomeSnapshot =
  | { readonly kind: "signed-out" }
  | { readonly kind: "needs-profile"; readonly person: Person; readonly saved: ProfileDraft }
  | {
      readonly kind: "ready";
      readonly person: Person;
      readonly profile: OrgProfile;
      readonly projects: readonly ProjectSummary[];
      readonly credit: Credit | null;
    };

export interface OrgHomePort {
  load(): Promise<HomeSnapshot>;
  saveProfile(input: ProfileInput): Promise<HomeSnapshot>;
  discardDraft(projectId: string): Promise<HomeSnapshot>;
  signOut(): Promise<HomeSnapshot>;
  signIn(): Promise<HomeSnapshot>;
}
