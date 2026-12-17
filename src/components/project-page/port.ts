import type { ProjectPageView, ReferenceFile, Viewer } from "./model";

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
  downloadFile(file: ReferenceFile): Promise<void>;
  readonly notes: { readonly file: string; readonly signIn: string };
}
