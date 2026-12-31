import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { isWaiting, type CreditBook } from "./credit-book";
import { RecoverButton } from "./RecoverButton";
import { testIds } from "./testids";

export function LoadFailed({ book }: { book: CreditBook }) {
  return (
    <Failed text="Your credit did not load." className="px-1">
      <RecoverButton testId={testIds.loadRetry} onPress={book.open}>
        Try again
      </RecoverButton>
    </Failed>
  );
}

export function UpdateFailed({
  book,
  className,
  returnFocus,
}: {
  book: CreditBook;
  className?: string;
  returnFocus?: () => void;
}) {
  if (book.load.kind !== "ready" || book.load.update === "done") return null;
  const retrying = book.load.update === "retrying";
  return (
    <Failed text="Your credit did not update. The amounts below may be old." className={className}>
      <RecoverButton
        testId={testIds.loadRetry}
        locked={retrying || isWaiting(book.current)}
        onPress={book.open}
        returnFocus={returnFocus}
      >
        {retrying ? "Trying again…" : "Try again"}
      </RecoverButton>
    </Failed>
  );
}

function Failed(props: { text: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("flex flex-col items-start gap-2", props.className)}>
      <p data-testid={testIds.loadFailed} role="alert" className="m-0! text-[15px]">
        {props.text}
      </p>
      {props.children}
    </div>
  );
}
