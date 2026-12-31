import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ReactNode, Ref } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Dialog,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const FOCUS =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring focus-visible:ring-inset";
const ROW = "flex min-h-[52px] w-full items-center gap-3 px-4 py-2.5 text-left text-[15px]";

function initials(name: string): string {
  const letters = name
    .split(/\s+/)
    .filter((word) => /^\p{L}/u.test(word))
    .map((word) => String.fromCodePoint(word.codePointAt(0)!).toUpperCase());
  return letters.slice(0, 2).join("") || "?";
}

export type InnerPage = {
  title: string;
  titleRef: Ref<HTMLHeadingElement>;
  closeTestId: string;
  content: ReactNode;
};

export function SettingsPage(props: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  container?: HTMLElement | null;
  testId?: string;
  closeTestId: string;
  closeLabel?: string;
  initialFocus?: string;
  name: string;
  detail: string;
  page?: InnerPage | null;
  children: ReactNode;
}) {
  const page = props.page ?? null;
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {props.trigger ? <DialogTrigger asChild>{props.trigger}</DialogTrigger> : null}
      <DialogPortal container={props.container}>
        <DialogOverlay className="bg-background" />
        <DialogPrimitive.Content
          data-testid={props.testId}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            if (!props.initialFocus) return;
            event.preventDefault();
            document.querySelector<HTMLElement>(`[data-testid="${props.initialFocus}"]`)?.focus();
          }}
          onCloseAutoFocus={(event) => {
            if (!props.trigger) event.preventDefault();
          }}
          onFocus={(event) => event.target.scrollIntoView({ block: "nearest" })}
          className="fixed inset-0 z-50 scroll-pt-16 overflow-y-auto bg-background text-foreground outline-none [overflow-wrap:anywhere]"
        >
          <div className="mx-auto flex w-full max-w-[560px] flex-col pb-8">
            <div className="sticky top-0 z-10 flex min-h-14 items-center gap-1 bg-background px-2">
              <button
                type="button"
                data-testid={page ? page.closeTestId : props.closeTestId}
                onClick={() => props.onOpenChange(false)}
                className={cn(
                  "flex min-h-11 min-w-11 items-center gap-0.5 rounded-[10px] px-2 text-[15px] font-semibold",
                  FOCUS,
                )}
              >
                <ChevronLeft aria-hidden="true" className="size-5" />
                <span className="font-semibold">
                  {page ? "Back" : (props.closeLabel ?? "Back")}
                </span>
              </button>
              <DialogTitle
                ref={page?.titleRef}
                tabIndex={page ? -1 : undefined}
                className={cn(
                  "m-0 text-lg font-bold",
                  page &&
                    "rounded-[4px] outline-none! focus-visible:ring-[3px] focus-visible:ring-actor-dev focus-visible:ring-offset-4",
                )}
              >
                {page ? page.title : "Settings"}
              </DialogTitle>
            </div>
            {page ? null : (
              <div className="flex items-center gap-3 px-4 pb-5 pt-2">
                <span
                  aria-hidden="true"
                  className="flex size-[52px] shrink-0 items-center justify-center rounded-full bg-muted text-lg font-bold"
                >
                  {initials(props.name)}
                </span>
                <span className="flex flex-col">
                  <span className="text-[17px] font-semibold">{props.name}</span>
                  <span className="text-sm text-muted-foreground">{props.detail}</span>
                </span>
              </div>
            )}
            <div className="flex flex-col gap-5 px-4">{page ? page.content : props.children}</div>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

export function SettingsGroup({
  label,
  plain,
  children,
}: {
  label?: string;
  plain?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-1.5">
      {label ? (
        <p className="m-0 px-1 text-[13px] font-semibold text-muted-foreground">{label}</p>
      ) : null}
      <div
        className={
          plain
            ? "flex flex-col gap-3 px-1 py-1"
            : "flex flex-col divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-background"
        }
      >
        {children}
      </div>
    </section>
  );
}

export function SettingsItem({
  testId,
  label,
  value,
}: {
  testId?: string;
  label: string;
  value: string;
}) {
  return (
    <div data-testid={testId} className="flex flex-col">
      <span className="text-[13px] text-muted-foreground">{label}</span>
      <span className="text-[15px]">{value}</span>
    </div>
  );
}

export function SettingsRow({
  testId,
  danger,
  describedBy,
  onClick,
  children,
}: {
  testId: string;
  danger?: boolean;
  describedBy?: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      aria-describedby={describedBy}
      onClick={onClick}
      className={cn(ROW, FOCUS, "hover:bg-muted/60")}
    >
      <span className={cn("flex-1", danger && "font-semibold text-destructive")}>{children}</span>
      {danger ? null : (
        <ChevronRight aria-hidden="true" className="size-[18px] text-muted-foreground" />
      )}
    </button>
  );
}
