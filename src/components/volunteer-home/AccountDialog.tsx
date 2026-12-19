import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Volunteer } from "./model";
import { testIds } from "./testids";
import { FOCUS } from "./ui";

export type AccountDialogProps = {
  open: boolean;
  phone: boolean;
  volunteer: Volunteer;
  dirty: boolean;
  onClose: () => void;
  onWork: () => void;
  onProfile: () => void;
  onSignOut: () => void;
};

const ROW = cn(
  "h-11 justify-start rounded-[10px] border-border bg-background px-3 text-left text-[15px] font-semibold shadow-none",
  FOCUS,
);

export function AccountDialog(props: AccountDialogProps) {
  return (
    <Dialog open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogPortal>
        <DialogOverlay className="bg-foreground/35" />
        <DialogPrimitive.Content
          data-testid={testIds.accountDialog}
          aria-describedby={undefined}
          onCloseAutoFocus={(event) => event.preventDefault()}
          onPointerDownOutside={(event) => event.detail.originalEvent.preventDefault()}
          className={cn(
            "fixed z-50 flex flex-col gap-2.5 rounded-[14px] border border-border bg-background p-4 text-foreground shadow-xl outline-none [overflow-wrap:anywhere]",
            props.phone ? "inset-x-3 top-[68px]" : "right-8 top-[72px] w-80",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <DialogTitle className="text-[17px] font-bold">Account</DialogTitle>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.accountClose}
              aria-label="Close"
              onClick={props.onClose}
              className={cn("size-11 rounded-[10px] border-border p-0 shadow-none", FOCUS)}
            >
              <X aria-hidden="true" />
            </Button>
          </div>
          <div className="flex flex-col gap-0.5 text-sm text-foreground/80">
            <span className="font-semibold text-foreground">
              {props.volunteer.name} · volunteer
            </span>
            <span>{props.volunteer.email}</span>
            <span>GitHub: {props.volunteer.github.login}</span>
          </div>
          {props.dirty ? (
            <span
              data-testid={testIds.accountUnsavedNote}
              className="text-sm leading-5 text-funds-warn"
            >
              You have unsaved profile changes. We ask before anything discards them.
            </span>
          ) : null}
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.accountWork}
            onClick={props.onWork}
            className={ROW}
          >
            Your work
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.accountProfile}
            onClick={props.onProfile}
            className={ROW}
          >
            Your profile
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.accountSignOut}
            onClick={props.onSignOut}
            className={ROW}
          >
            Sign out
          </Button>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
