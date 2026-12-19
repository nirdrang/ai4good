import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { PlaceholderCopy } from "./placeholders";
import type { Person } from "./port";
import { testIds } from "./testids";
import { ACTION, OUTLINE } from "./ui";

const keepFocus = (event: Event) => event.preventDefault();
const keepFocusOnOutsidePress = (event: { detail: { originalEvent: Event } }) =>
  event.detail.originalEvent.preventDefault();

export function AccountDialog(props: {
  open: boolean;
  phone: boolean;
  person: Person;
  onClose: () => void;
  onSignOut: () => void;
}) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogPortal>
        <DialogOverlay className="bg-foreground/45" />
        <DialogPrimitive.Content
          data-testid={testIds.accountDialog}
          aria-describedby={undefined}
          onCloseAutoFocus={keepFocus}
          onPointerDownOutside={keepFocusOnOutsidePress}
          className={cn(
            "fixed z-50 flex flex-col gap-2.5 rounded-[14px] bg-background p-[18px] text-foreground shadow-xl outline-none [overflow-wrap:anywhere]",
            props.phone ? "inset-x-4 top-16" : "right-8 top-[72px] w-80",
          )}
        >
          <DialogTitle className="text-[17px] font-bold">{props.person.name}</DialogTitle>
          <p className="text-sm leading-5 text-foreground/80">{props.person.email}</p>
          <p className="text-sm leading-5 text-foreground/80">{props.person.role}</p>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.accountSignOut}
            onClick={props.onSignOut}
            className={cn(ACTION, OUTLINE)}
          >
            Sign out
          </Button>
          <Button
            type="button"
            data-testid={testIds.accountClose}
            onClick={props.onClose}
            className={ACTION}
          >
            Close
          </Button>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

export function PlaceholderDialog(props: {
  copy: PlaceholderCopy | null;
  signIn: boolean;
  download: (() => Promise<void>) | null;
  onBack: () => void;
  onSignIn: () => void;
}) {
  const { copy, download } = props;
  return (
    <Dialog open={copy !== null} onOpenChange={(open) => (open ? undefined : props.onBack())}>
      <DialogPortal>
        <DialogOverlay className="bg-foreground/45" />
        <DialogPrimitive.Content
          data-testid={testIds.placeholderDialog}
          onCloseAutoFocus={keepFocus}
          onPointerDownOutside={keepFocusOnOutsidePress}
          className="fixed left-1/2 top-1/2 z-50 flex w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-[14px] bg-background p-5 text-foreground shadow-xl outline-none [overflow-wrap:anywhere]"
        >
          <DialogTitle className="text-lg font-bold leading-6">{copy?.title}</DialogTitle>
          <DialogPrimitive.Description className="text-sm leading-5 text-foreground/80">
            {copy?.text}
          </DialogPrimitive.Description>
          {download ? <DownloadButton download={download} /> : null}
          <Button
            type="button"
            variant={download ? "outline" : "default"}
            data-testid={testIds.placeholderBack}
            onClick={props.signIn ? props.onSignIn : props.onBack}
            className={download ? cn(ACTION, OUTLINE) : ACTION}
          >
            {props.signIn ? "Sign in and come back" : "Back to the project page"}
          </Button>
          {props.signIn ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.placeholderCancel}
              onClick={props.onBack}
              className={cn(ACTION, OUTLINE)}
            >
              Cancel
            </Button>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

function DownloadButton({ download }: { download: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <>
      <Button
        type="button"
        data-testid={testIds.fileDownload}
        disabled={state === "busy"}
        onClick={() => {
          setState("busy");
          download().then(
            () => setState("idle"),
            () => setState("failed"),
          );
        }}
        className={ACTION}
      >
        {state === "busy" ? "Downloading the file…" : "Download the file"}
      </Button>
      {state === "failed" ? (
        <p role="alert" className="text-sm leading-5 text-destructive">
          The file could not be downloaded. Try again.
        </p>
      ) : null}
    </>
  );
}
