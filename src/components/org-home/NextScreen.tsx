import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SavedBanner } from "./HomeView";
import type { NextTarget } from "./navigation";
import { testIds } from "./testids";
import { ACTION, CARD, FOCUS, OUTLINE } from "./ui";

const PLACEHOLDER: Readonly<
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

export function NextScreenView({
  target,
  project,
  banner,
  onBack,
}: {
  target: NextTarget;
  project: string | null;
  banner: string | null;
  onBack: () => void;
}) {
  const placeholder = PLACEHOLDER[target];
  return (
    <div className="flex flex-col gap-3">
      {banner ? <SavedBanner text={banner} /> : null}
      <div
        data-testid={testIds.nextScreen}
        className={cn(CARD, "flex flex-col gap-3 border-dashed border-muted-foreground p-5")}
      >
        <span className="text-[13px] font-semibold text-muted-foreground">Another canvas</span>
        <h1 tabIndex={-1} className={cn("text-[22px] font-bold leading-7", FOCUS)}>
          {placeholder.namesProject && project
            ? `${placeholder.title}: ${project}`
            : placeholder.title}
        </h1>
        <p className="text-[15px] leading-[22px] text-foreground/80">{placeholder.text}</p>
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.nextScreenBack}
          onClick={onBack}
          className={cn(ACTION, OUTLINE, "self-start")}
        >
          Back to Your projects
        </Button>
      </div>
    </div>
  );
}
