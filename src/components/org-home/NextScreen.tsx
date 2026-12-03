import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { SavedBanner } from "./HomeView";
import type { NextTarget } from "./navigation";
import { PLACEHOLDER } from "./next-screens";
import { testIds } from "./testids";
import { ACTION, CARD, FOCUS, OUTLINE } from "./ui";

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
