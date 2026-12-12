import { firstName, type Destination, type ProjectPageView } from "./model";

export type PlaceholderCopy = { readonly title: string; readonly text: string };

export function placeholderCopy(to: Destination, view: ProjectPageView): PlaceholderCopy {
  const ngo = view.workspaces?.role === "ngo-admin";
  const volunteer = view.project.volunteer
    ? firstName(view.project.volunteer.name)
    : "the volunteer";
  const admin = view.workspaces?.adminName ?? "the organisation";
  if (typeof to === "object") {
    const file = view.files.find((item) => item.id === to.file);
    return {
      title: file?.name ?? "The file",
      text: "The file opens in a new tab. In this sample no real file opens.",
    };
  }
  switch (to) {
    case "prd":
      return {
        title: "The PRD workspace",
        text: ngo
          ? `This opens the PRD workspace, where ${volunteer} writes the requirements with the AI and asks you questions. That screen is not part of this page.`
          : `This opens the PRD workspace, where you write the requirements with the AI, post questions to ${admin} and close the PRD. That screen is not part of this page.`,
      };
    case "prd-read":
      return {
        title: "The closed PRD",
        text: "This opens the closed PRD to read. Nobody can change it after it is closed. That screen is not part of this page.",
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
        text: `This opens the brief the ${view.project.ngo.shortName}'s planning chat wrote, to read. Anyone can read it. That screen is not part of this page.`,
      };
    case "your-projects":
      return {
        title: "Your projects",
        text: `This opens Your projects, the ${view.project.ngo.shortName}'s home. That screen is not part of this page.`,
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
    case "sign-in":
      return {
        title: "Sign in",
        text: "This opens the sign-in page. In this sample, the first button signs you in.",
      };
  }
}
