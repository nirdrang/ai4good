import * as DialogPrimitive from "@radix-ui/react-dialog";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Viewer } from "./port";
import { testIds } from "./testids";
import { BUTTON, OUTLINE } from "./ui";

export function AccountDialog({
  viewer,
  open,
  disabled,
  onOpenChange,
  onSignOut,
}: {
  viewer: Viewer;
  open: boolean;
  disabled: boolean;
  onOpenChange: (open: boolean) => void;
  onSignOut: () => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.accountButton}
          disabled={disabled}
          className={cn(BUTTON, OUTLINE, "shrink-0 gap-1.5 px-3 text-sm [&_svg]:size-[18px]")}
        >
          <UserRound aria-hidden="true" />
          Account
        </Button>
      </DialogTrigger>
      <DialogPortal>
        <DialogOverlay className="bg-foreground/30" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="fixed top-16 right-3 z-50 flex w-[280px] max-w-[calc(100vw-24px)] flex-col gap-2.5 rounded-[14px] border border-border bg-background p-3.5 text-foreground shadow-lg outline-none"
        >
          <DialogTitle className="sr-only">Account</DialogTitle>
          <div className="flex flex-col gap-0.5">
            <span className="text-[15px] font-semibold wrap-anywhere">{viewer.name}</span>
            <span className="text-sm text-muted-foreground wrap-anywhere">{viewer.email}</span>
            <span className="text-sm text-muted-foreground">{viewer.orgName} · Admin</span>
          </div>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.signOut}
            onClick={onSignOut}
            className={cn(BUTTON, OUTLINE)}
          >
            Sign out
          </Button>
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.accountClose}
              className={cn(BUTTON, OUTLINE, "font-normal")}
            >
              Close
            </Button>
          </DialogClose>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
