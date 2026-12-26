import { firstName, type Destination, type ProjectPageView } from "./model";
import type { ProjectPagePort } from "./port";

export type PlaceholderCopy = { readonly title: string; readonly text: string };

export function placeholderCopy(
  to: Destination,
  view: ProjectPageView,
  notes: ProjectPagePort["notes"],
): PlaceholderCopy {
  const ngo = view.workspaces?.role === "ngo-admin";
  const volunteer = view.project.volunteer
    ? firstName(view.project.volunteer.name)
    : "the volunteer";
  const admin = view.workspaces?.adminName ?? "the organisation";
  if (typeof to === "object") {
    const file = view.files.find((item) => item.id === to.file);
    return {
      title: file?.name ?? "The file",
      text: notes.file,
    };
  }
  switch (to) {
    case "prd":
      return {
        title: "The requirements workspace",
        text: ngo
          ? `This opens the requirements workspace, where ${volunteer} writes the requirements with the AI and asks you questions. That screen is not part of this page.`
          : `This opens the requirements workspace, where you write the requirements with the AI, post questions to ${admin} and close them. That screen is not part of this page.`,
      };
    case "prd-read":
      return {
        title: "The closed requirements",
        text: "This opens the closed requirements to read. Nobody can change them after they are closed. That screen is not part of this page.",
      };
    case "design":
      return {
        title: "UI Design",
        text: ngo
          ? `This opens UI Design, where you see each screen ${volunteer} designs and answer questions about it. That screen is not part of this page.`
          : `This opens UI Design, where you review each screen with the AI, ask ${admin} about it and sign it off. That screen is not part of this page.`,
      };
    case "brief":
      return {
        title: "The brief",
        text: `This opens the brief ${view.project.ngo.name}'s planning chat wrote, to read. Anyone can read it. That screen is not part of this page.`,
      };
    case "your-projects":
      return {
        title: "Your projects",
        text: `This opens Your projects, ${view.project.ngo.name}'s home. That screen is not part of this page.`,
      };
    case "your-work":
      return {
        title: "Your work",
        text: "This opens Your work, the volunteer home. That screen is not part of this page.",
      };
    case "public-list":
      return {
        title: "Public projects",
        text: "This opens the list of public projects. That screen is not part of this page.",
      };
    case "org-profile":
      return {
        title: "Organisation profile",
        text: `This opens ${view.project.ngo.name}'s profile on Your projects, ready to edit. That screen is not part of this page.`,
      };
    case "volunteer-profile":
      return {
        title: "Your profile",
        text: "This opens your profile on Your work, ready to edit. That screen is not part of this page.",
      };
    case "sign-in":
      return {
        title: "Sign in",
        text: notes.signIn,
      };
  }
}
