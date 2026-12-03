import type { NextTarget } from "./navigation";

export const PLACEHOLDER: Readonly<
  Record<NextTarget, { title: string; text: string; namesProject: boolean }>
> = {
  intake: {
    title: "The intake form",
    text: "Here the admin writes the project's title, the problem and its urgency, checks the public card and posts it. It is designed on the Project intake canvas.",
    namesProject: false,
  },
  discovery: {
    title: "The Discovery chat",
    text: "Here the admin answers the AI's questions and builds the brief. It is designed on the Discovery canvas.",
    namesProject: true,
  },
  brief: {
    title: "The Discovery brief",
    text: "Here the admin reads the finished brief. Nobody needs to change it; the ai4good team reviews it next. It is designed on the Discovery canvas.",
    namesProject: true,
  },
  "past-chat": {
    title: "The past Discovery chat",
    text: "Here the admin reads the closed chat. Discovery found this project is not a fit, so the chat takes no new answers. It is designed on the Discovery canvas.",
    namesProject: true,
  },
  "public-card": {
    title: "The public project list",
    text: "Here anyone can see the project's public card. It is designed on the Project intake canvas.",
    namesProject: true,
  },
  "public-list": {
    title: "The public project list",
    text: "Here anyone can see every posted project card. It is designed on the Project intake canvas.",
    namesProject: false,
  },
};

export function nextScreenName(target: NextTarget): string {
  return PLACEHOLDER[target].title.replace(/^The /, "the ");
}
