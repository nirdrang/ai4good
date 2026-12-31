import { cn } from "@/lib/utils";
import type { CreditBook } from "./credit-book";
import { checkingText, outcomeText, runningText, unknownText } from "./model";
import type { Credit } from "./port";
import { RecoverButton } from "./RecoverButton";
import { testIds } from "./testids";

const BOX = "m-0! rounded-xl border px-3.5 py-2.5 text-[15px] leading-[22px]";
const FAILED = "border-funds-stop/40 bg-funds-stop/5 font-semibold text-funds-stop";

export function MoveNotice({
  book,
  credit,
  returnFocus,
}: {
  book: CreditBook;
  credit: Credit;
  returnFocus: () => void;
}) {
  const { current } = book;
  const mayBeOld = book.load.kind === "ready" && book.load.update !== "done";
  switch (current.kind) {
    case "idle":
      return null;
    case "running":
      return (
        <p
          data-testid={testIds.moving}
          role="status"
          className={cn(BOX, "border-transparent bg-muted")}
        >
          {runningText(current.order)}
        </p>
      );
    case "unknown":
    case "checking": {
      const checking = current.kind === "checking";
      return (
        <div className={cn(BOX, FAILED, "flex flex-col items-start gap-2")}>
          <p
            key={current.kind}
            data-testid={checking ? testIds.moving : testIds.moveFailed}
            role={checking ? "status" : "alert"}
            className="m-0!"
          >
            {checking ? checkingText(current.order) : unknownText(current.order)}
          </p>
          <RecoverButton
            testId={testIds.check}
            locked={checking}
            onPress={book.check}
            returnFocus={returnFocus}
          >
            Check again
          </RecoverButton>
        </div>
      );
    }
    case "moved":
      return (
        <p
          data-testid={testIds.moved}
          role="status"
          className={cn(BOX, "border-transparent bg-funds-ok/10 font-semibold text-funds-ok")}
        >
          {outcomeText(current, credit, mayBeOld)}
        </p>
      );
    case "unchanged":
    case "changed":
      return (
        <p data-testid={testIds.moveFailed} role="alert" className={cn(BOX, FAILED)}>
          {outcomeText(current, credit, mayBeOld)}
        </p>
      );
  }
}
