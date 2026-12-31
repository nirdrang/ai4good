import { useLayoutEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import type { TestId } from "./testids";
import { FOCUS, LOCKED, SECONDARY_BUTTON } from "./ui";

export function RecoverButton(props: {
  testId: TestId;
  locked?: boolean;
  onPress: () => void;
  returnFocus?: () => void;
  children: string;
}) {
  const button = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(props.returnFocus);
  returnFocus.current = props.returnFocus;
  useLayoutEffect(() => {
    const shown = button.current;
    return () => {
      if (shown === document.activeElement) queueMicrotask(() => returnFocus.current?.());
    };
  }, []);
  return (
    <button
      ref={button}
      type="button"
      data-testid={props.testId}
      aria-disabled={props.locked ?? false}
      onClick={props.onPress}
      className={cn(SECONDARY_BUTTON, "text-foreground", FOCUS, LOCKED)}
    >
      <span className="text-[15px] font-semibold">{props.children}</span>
    </button>
  );
}
