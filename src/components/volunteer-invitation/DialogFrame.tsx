import { useRef, type ReactNode } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { cn } from "@/lib/utils";
import { testIds, type TestId } from "./testids";

export type DialogFrameProps = {
  testId: TestId;
  described: boolean;
  phone: boolean;
  container: HTMLElement | null;
  locked: boolean;
  initialFocus: TestId | null;
  onClose: () => void;
  children: ReactNode;
};

export function DialogFrame(props: DialogFrameProps) {
  const content = useRef<HTMLDivElement>(null);
  const hold = (event: Event) => {
    if (props.locked) event.preventDefault();
  };
  return (
    <DialogPrimitive.Root
      open
      onOpenChange={(open) => {
        if (!open && !props.locked) props.onClose();
      }}
    >
      <DialogPrimitive.Portal container={props.container}>
        <DialogPrimitive.Overlay
          data-testid={testIds.dialogBackdrop}
          className="fixed inset-0 z-50 bg-foreground/50"
        />
        <DialogPrimitive.Content
          ref={content}
          data-testid={props.testId}
          {...(props.described ? {} : { "aria-describedby": undefined })}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            const first = props.initialFocus
              ? content.current?.querySelector<HTMLElement>(`[data-testid="${props.initialFocus}"]`)
              : null;
            (first ?? content.current)?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onEscapeKeyDown={hold}
          onInteractOutside={hold}
          className={cn(
            "fixed z-50 box-border flex flex-col gap-3 overflow-y-auto bg-background text-foreground shadow-xl outline-none [overflow-wrap:anywhere]",
            props.phone
              ? "inset-x-0 bottom-0 max-h-[calc(100dvh-44px)] rounded-t-2xl px-4 pb-[18px] pt-5"
              : "left-1/2 top-1/2 max-h-[min(820px,calc(100dvh-48px))] w-[600px] max-w-[calc(100vw-48px)] -translate-x-1/2 -translate-y-1/2 rounded-2xl p-6",
          )}
        >
          {props.children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
