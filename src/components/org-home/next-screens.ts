import type { NextTarget } from "./navigation";

export const PLACEHOLDER: Readonly<
  Record<NextTarget, { title: string; text: string; namesProject: boolean }>
> = {
  intake: {
    title: "The new request form",
    text: "Here the admin writes the project's title, the problem and its urgency, checks the public card and posts it. It is designed on the New request canvas.",
    namesProject: false,
  },
  discovery: {
    title: "The planning chat",
    text: "Here the admin answers the AI's questions and builds the brief. It is designed on the planning chat canvas.",
    namesProject: true,
  },
  brief: {
    title: "The brief",
    text: "Here the admin reads the finished brief. Nobody needs to change it; the ai4good team reviews it next. It is designed on the planning chat canvas.",
    namesProject: true,
  },
  "past-chat": {
    title: "The past planning chat",
    text: "Here the admin reads the closed chat. The planning chat found this project is not a fit, so the chat takes no new answers. It is designed on the planning chat canvas.",
    namesProject: true,
  },
  "project-page": {
    title: "The project page",
    text: "Here the admin sees which step the project is in and opens its workspaces. It is designed on the project page canvas.",
    namesProject: true,
  },
  requirements: {
    title: "The requirements",
    text: "Here the admin answers the volunteer's questions about what the tool must do. It is designed on the requirements canvas.",
    namesProject: true,
  },
  "public-card": {
    title: "The public project list",
    text: "Here anyone can see the project's public card. It is designed on the New request canvas.",
    namesProject: true,
  },
  "public-list": {
    title: "The public project list",
    text: "Here anyone can see every posted project card. It is designed on the New request canvas.",
    namesProject: false,
  },
};

export function nextScreenName(target: NextTarget): string {
  return PLACEHOLDER[target].title.replace(/^The /, "the ");
}
