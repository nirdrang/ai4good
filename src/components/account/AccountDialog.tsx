import * as DialogPrimitive from "@radix-ui/react-dialog";
import type { ReactNode } from "react";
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

export type AccountViewer = { name: string; email: string; orgName: string };

const BUTTON = "h-auto min-h-11 whitespace-normal rounded-[10px] px-4 py-2 text-[15px] font-semibold";
const OUTLINE = "border-muted-foreground bg-background shadow-none";

export function AccountDialog({
  viewer,
  open,
  disabled,
  onOpenChange,
  onSignOut,
  trigger,
  children,
}: {
  viewer: AccountViewer;
  open: boolean;
  disabled: boolean;
  onOpenChange: (open: boolean) => void;
  onSignOut: () => void;
  trigger?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        {trigger ?? (
          <Button
            type="button"
            variant="outline"
            data-testid="account-button"
            disabled={disabled}
            className={cn(BUTTON, OUTLINE, "shrink-0 gap-1.5 px-3 text-sm [&_svg]:size-[18px]")}
          >
            <UserRound aria-hidden="true" />
            Account
          </Button>
        )}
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
          {children}
          <Button
            type="button"
            variant="outline"
            data-testid="sign-out"
            onClick={onSignOut}
            className={cn(BUTTON, OUTLINE)}
          >
            Sign out
          </Button>
          <DialogClose asChild>
            <Button
              type="button"
              variant="outline"
              data-testid="account-close"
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
