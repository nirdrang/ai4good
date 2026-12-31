import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { CreditBook } from "./credit-book";
import { checkingText, outcomeText, runningText, unknownText } from "./model";
import type { Credit } from "./port";
import { testIds } from "./testids";
import { FOCUS, LOCKED, SECONDARY_BUTTON } from "./ui";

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
          <CheckButton checking={checking} onCheck={book.check} returnFocus={returnFocus} />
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

function CheckButton(props: { checking: boolean; onCheck: () => void; returnFocus: () => void }) {
  const button = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(props.returnFocus);
  returnFocus.current = props.returnFocus;
  useLayoutEffect(() => {
    const shown = button.current;
    return () => {
      if (shown === document.activeElement) queueMicrotask(() => returnFocus.current());
    };
  }, []);
  return (
    <button
      ref={button}
      type="button"
      data-testid={testIds.check}
      aria-disabled={props.checking}
      onClick={props.onCheck}
      className={cn(SECONDARY_BUTTON, "text-foreground", FOCUS, LOCKED)}
    >
      <span className="text-[15px] font-semibold">Check again</span>
    </button>
  );
}
