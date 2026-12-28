import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Intent } from "./navigation";
import { testIds } from "./testids";
import { OUTLINE, SMALL_MAIN } from "./ui";

export function DiscardDialog(props: {
  intent: Intent | null;
  phone: boolean;
  onKeep: () => void;
  onDiscard: () => void;
}) {
  return (
    <Dialog
      open={props.intent !== null}
      onOpenChange={(open) => (open ? undefined : props.onKeep())}
    >
      <DialogPortal>
        <DialogOverlay className="bg-foreground/35" />
        <DialogPrimitive.Content
          role="alertdialog"
          data-testid={testIds.profileFormDiscard}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document
              .querySelector<HTMLElement>(`[data-testid="${testIds.profileFormDiscardNo}"]`)
              ?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.detail.originalEvent.preventDefault()}
          className={cn(
            "fixed left-1/2 top-1/2 z-50 flex -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-[14px] border border-border bg-background p-5 text-foreground shadow-xl outline-none",
            props.phone ? "w-[calc(100%-24px)]" : "w-[420px]",
          )}
        >
          <DialogTitle className="text-[17px] font-bold">Discard your profile changes?</DialogTitle>
          <DialogPrimitive.Description className="text-[15px] leading-[22px] text-foreground/80">
            {props.intent === "account-sign-out"
              ? "You are signing out."
              : "You are leaving your profile."}
          </DialogPrimitive.Description>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.profileFormDiscardYes}
              onClick={props.onDiscard}
              className={OUTLINE}
            >
              {props.intent === "account-sign-out"
                ? "Discard changes and sign out"
                : "Discard changes"}
            </Button>
            <Button
              type="button"
              data-testid={testIds.profileFormDiscardNo}
              onClick={props.onKeep}
              className={SMALL_MAIN}
            >
              Keep editing
            </Button>
          </div>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
