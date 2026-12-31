import { cn } from "@/lib/utils";
import { outcomeText, type Outcome } from "./model";
import type { Credit } from "./port";
import { testIds } from "./testids";

export function MoveOutcome({ outcome, credit }: { outcome: Outcome; credit: Credit }) {
  const moved = outcome.kind === "moved";
  return (
    <p
      data-testid={moved ? testIds.moved : testIds.moveFailed}
      role={moved ? "status" : "alert"}
      className={cn(
        "m-0! rounded-xl border px-3.5 py-2.5 text-[15px] font-semibold leading-[22px]",
        moved
          ? "border-transparent bg-funds-ok/10 text-funds-ok"
          : "border-funds-stop/40 bg-funds-stop/5 text-funds-stop",
      )}
    >
      {outcomeText(outcome, credit)}
    </p>
  );
}
