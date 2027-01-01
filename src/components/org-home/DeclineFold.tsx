import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { testIds } from "./testids";
import { DISCLOSURE, FOCUS } from "./ui";

export function DeclineFold(props: {
  reason: string;
  nextStep: string;
  open?: boolean;
  onToggle?: (details: HTMLDetailsElement) => void;
}) {
  return (
    <details
      data-testid={testIds.projectDecline}
      open={props.open}
      onToggle={(event) => props.onToggle?.(event.currentTarget)}
      className="group"
    >
      <summary className={cn(DISCLOSURE, FOCUS)}>
        <ChevronRight
          aria-hidden="true"
          className="size-4 transition-transform group-open:rotate-90"
        />
        Why it was declined and what to try next
      </summary>
      <div className="flex flex-col gap-1.5 pt-1 text-sm leading-5 text-foreground/80">
        <span>
          <strong>Why:</strong> {props.reason}
        </span>
        <span>
          <strong>What could fit:</strong> {props.nextStep}
        </span>
      </div>
    </details>
  );
}
