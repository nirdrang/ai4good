import { UserRound } from "lucide-react";
import { AccountDialog } from "@/components/account/AccountDialog";
import {
  SettingsGroup,
  SettingsItem,
  SettingsPage,
  SettingsRow,
} from "@/components/account/SettingsPage";
import { VolunteerSettings } from "@/components/account/VolunteerSettings";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Viewer } from "./port";
import { testIds } from "./testids";
import { BUTTON, OUTLINE } from "./ui";

export function ViewerAccount(props: {
  viewer: Viewer;
  open: boolean;
  disabled: boolean;
  onOpenChange: (open: boolean) => void;
  onSignOut: () => void;
  onOrgProfile: () => void;
  onVolunteerProfile: () => void;
}) {
  const { viewer, open, onOpenChange, onSignOut } = props;
  if (viewer.kind === "member" || viewer.kind === "other-ngo")
    return (
      <AccountDialog
        viewer={viewer}
        open={open}
        disabled={props.disabled}
        onOpenChange={onOpenChange}
        onSignOut={onSignOut}
        onOrgProfile={props.onOrgProfile}
      />
    );
  const trigger = (
    <Button
      type="button"
      variant="outline"
      data-testid={testIds.accountButton}
      className={cn(BUTTON, OUTLINE, "shrink-0 gap-1.5 px-3 text-sm [&_svg]:size-[18px]")}
    >
      <UserRound aria-hidden="true" />
      Account
    </Button>
  );
  if (viewer.kind === "volunteer")
    return (
      <VolunteerSettings
        open={open}
        onOpenChange={onOpenChange}
        trigger={trigger}
        name={viewer.name}
        email={viewer.email}
        github={viewer.github}
        onProfile={props.onVolunteerProfile}
        onSignOut={onSignOut}
      />
    );
  return (
    <SettingsPage
      open={open}
      onOpenChange={onOpenChange}
      trigger={trigger}
      testId="account-dialog"
      closeTestId={testIds.accountClose}
      name={viewer.name}
      detail="Signed in"
    >
      <SettingsGroup label="Account" plain>
        <SettingsItem label="Email" value={viewer.email} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow testId={testIds.signOut} danger onClick={onSignOut}>
          Sign out
        </SettingsRow>
      </SettingsGroup>
    </SettingsPage>
  );
}
