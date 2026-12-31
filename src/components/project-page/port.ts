import type { OnSessionEnded } from "../account/session";
import type { ProjectPageView, ReferenceFile, Viewer } from "./model";

export type PersonAccount =
  | { readonly kind: "ngo"; readonly organisation: string }
  | { readonly kind: "volunteer" }
  | { readonly kind: "other" };

export type Person = {
  readonly name: string;
  readonly email: string;
  readonly role: string;
  readonly account: PersonAccount;
};

export type ProjectPageSnapshot = {
  readonly viewer: Viewer;
  readonly person: Person | null;
  readonly asOf: string;
  readonly page: ProjectPageView;
};

export interface ProjectPagePort {
  readonly onSessionEnded?: OnSessionEnded;
  load(): Promise<ProjectPageSnapshot>;
  signOut(): Promise<ProjectPageSnapshot>;
  signIn(): Promise<ProjectPageSnapshot>;
  downloadFile(file: ReferenceFile): Promise<void>;
  readonly notes: { readonly file: string; readonly signIn: string };
}
