export type NextTarget = "my-projects" | "public" | "project-page" | "prd" | "help" | "file";

export const PLACEHOLDER: Readonly<Record<NextTarget, { title: string; text: string }>> = {
  "my-projects": {
    title: "My projects",
    text: "Your projects and open candidacies are designed on their own canvas.",
  },
  public: {
    title: "Public projects",
    text: "The public project list is designed on its own canvas.",
  },
  "project-page": {
    title: "Project page",
    text: "The project page, with its messages between you and the kitchen, is designed on its own canvas.",
  },
  prd: { title: "PRD workspace", text: "The PRD workspace is designed on its own canvas." },
  help: {
    title: "Help",
    text: "Help and the message form to the ai4good team are designed on their own canvas.",
  },
  file: {
    title: "Reference file",
    text: "Files open in a viewer that is designed with the project page.",
  },
};
