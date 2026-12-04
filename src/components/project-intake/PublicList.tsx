import { ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { urgencyChip } from "./model";
import { testIds } from "./testids";
import {
  BUTTON,
  CHIP_INTAKE,
  CHIP_OPEN,
  HEADING,
  LEAD,
  MAIN,
  OUTLINE,
  urgencyChipClass,
  type ViewProps,
} from "./ui";

export function PublicList({ state, actions }: ViewProps) {
  const signedIn = state.viewer !== null;
  return (
    <div className={MAIN}>
      <div className="flex flex-col gap-1.5">
        <h2 tabIndex={-1} className={HEADING}>
          Projects looking for help
        </h2>
        <p className={LEAD}>
          Charities' needs on ai4good, newest first. <b>New request</b> means the charity has just
          described its need and is shaping a brief with our AI. <b>Open for volunteers</b> means
          the brief is ready.
        </p>
      </div>
      {(state.cards ?? []).map((card) => {
        const mine = card.mine && signedIn;
        const back = state.listFrom === "discovery" && signedIn && card.id === state.current;
        return (
          <article
            key={card.id}
            data-testid={
              card.state === "intake" ? testIds.publicIntakeCard : testIds.publicOpenCard
            }
            data-testkey={card.id}
            className={cn(
              "flex flex-col gap-2.5 rounded-[14px] bg-card p-4",
              mine ? "border-2 border-green-600" : "border border-border",
            )}
          >
            <div className="flex flex-wrap items-center gap-2">
              <span className={card.state === "intake" ? CHIP_INTAKE : CHIP_OPEN}>
                {card.state === "intake" ? "New request" : "Open for volunteers"}
              </span>
              {card.urgency ? (
                <span className={urgencyChipClass(card.urgency)}>{urgencyChip(card.urgency)}</span>
              ) : null}
              {mine ? (
                <span className="text-[13px] font-semibold text-green-900">Your project</span>
              ) : null}
            </div>
            <h3
              tabIndex={-1}
              className="m-0 text-lg leading-6 font-bold outline-none wrap-anywhere"
            >
              {card.title}
            </h3>
            <span className="text-sm text-muted-foreground">
              {card.orgName} · {card.posted}
            </span>
            <p className="m-0 text-[15px] leading-[22px] whitespace-pre-wrap text-foreground/80 wrap-anywhere">
              {card.description}
            </p>
            {back ? (
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.listBackToChat}
                onClick={actions.backToDiscovery}
                className={cn(BUTTON, OUTLINE, "gap-1 self-start pl-2 [&_svg]:size-[18px]")}
              >
                <ChevronLeft aria-hidden="true" />
                Back to the planning chat
              </Button>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}
