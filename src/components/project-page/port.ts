import type { ProjectPageView, Viewer } from "./model";

export type Person = { readonly name: string; readonly email: string; readonly role: string };

export type ProjectPageSnapshot = {
  readonly viewer: Viewer;
  readonly person: Person | null;
  readonly asOf: string;
  readonly page: ProjectPageView;
};

export interface ProjectPagePort {
  load(): Promise<ProjectPageSnapshot>;
  signOut(): Promise<ProjectPageSnapshot>;
  signIn(): Promise<ProjectPageSnapshot>;
}
