import type { ReactNode } from "react";
import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NgoSettings } from "./NgoSettings";

export type AccountViewer = { name: string; email: string; orgName: string };

const BUTTON =
  "h-auto min-h-11 whitespace-normal rounded-[10px] px-4 py-2 text-[15px] font-semibold";
const OUTLINE = "border-muted-foreground bg-background shadow-none";

export function AccountDialog({
  viewer,
  open,
  disabled,
  onOpenChange,
  onSignOut,
  onOrgProfile,
  trigger,
  children,
}: {
  viewer: AccountViewer;
  open: boolean;
  disabled: boolean;
  onOpenChange: (open: boolean) => void;
  onSignOut: () => void;
  onOrgProfile: () => void;
  trigger?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <NgoSettings
      open={open}
      onOpenChange={onOpenChange}
      name={viewer.name}
      email={viewer.email}
      organisation={viewer.orgName}
      signOutTestId="sign-out"
      onOrgProfile={onOrgProfile}
      onSignOut={onSignOut}
      trigger={
        trigger ?? (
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
        )
      }
    >
      {children}
    </NgoSettings>
  );
}
