import type { ReactNode } from "react";
import { CreditGroups } from "./CreditGroups";
import { useCredit } from "./credit-source";
import { SettingsGroup, SettingsItem, SettingsPage, SettingsRow } from "./SettingsPage";

export type NgoSettingsProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  name: string;
  email: string;
  organisation: string;
  form?: "setup" | "edit" | null;
  dirty?: boolean;
  signOutTestId?: string;
  onOrgProfile: () => void;
  onSignOut: () => void;
  children?: ReactNode;
};

export function NgoSettings({ form = null, dirty = false, ...props }: NgoSettingsProps) {
  const credit = useCredit(props.open);
  const warn = form !== null && dirty;
  return (
    <SettingsPage
      open={props.open}
      onOpenChange={props.onOpenChange}
      trigger={props.trigger}
      testId="account-dialog"
      closeTestId="account-close"
      closeLabel={warn ? "Keep editing" : "Back"}
      initialFocus={warn || form === "setup" ? "account-close" : undefined}
      name={props.name}
      detail={`${props.organisation} · Admin`}
    >
      <SettingsGroup label="Account" plain>
        <SettingsItem label="Email" value={props.email} />
        <SettingsItem label="Privacy" value="Your name and email are not shown to volunteers" />
      </SettingsGroup>
      {form === null ? (
        <SettingsGroup label="Organisation">
          <SettingsRow testId="account-org-profile" onClick={props.onOrgProfile}>
            Organisation profile
          </SettingsRow>
        </SettingsGroup>
      ) : (
        <p
          data-testid="account-on-profile"
          className="m-0 px-1 text-sm leading-5 text-muted-foreground"
        >
          {`Your organisation profile is open on this page. ${warn ? "Keep editing" : "Back"} returns you to it.`}
        </p>
      )}
      {credit ? <CreditGroups credit={credit} /> : null}
      {props.children ? <SettingsGroup label="This project">{props.children}</SettingsGroup> : null}
      <div className="flex flex-col gap-1.5">
        {warn ? (
          <p
            id="account-unsaved-note"
            data-testid="account-unsaved-note"
            className="m-0 px-1 text-sm leading-5 text-destructive"
          >
            Signing out now discards the changes you have not saved.
          </p>
        ) : null}
        <SettingsGroup>
          <SettingsRow
            testId={props.signOutTestId ?? "account-sign-out"}
            danger
            describedBy={warn ? "account-unsaved-note" : undefined}
            onClick={props.onSignOut}
          >
            {warn ? "Discard changes and sign out" : "Sign out"}
          </SettingsRow>
        </SettingsGroup>
      </div>
    </SettingsPage>
  );
}
