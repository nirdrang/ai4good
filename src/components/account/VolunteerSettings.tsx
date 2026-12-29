import type { ReactNode } from "react";
import { SettingsGroup, SettingsItem, SettingsPage, SettingsRow } from "./SettingsPage";

export type VolunteerSettingsProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  container?: HTMLElement | null;
  trigger?: ReactNode;
  initialFocus?: string;
  name: string;
  email: string;
  github: string | null;
  dirty?: boolean;
  onProfile: () => void;
  onSignOut: () => void;
};

export function VolunteerSettings({ dirty = false, ...props }: VolunteerSettingsProps) {
  return (
    <SettingsPage
      open={props.open}
      onOpenChange={props.onOpenChange}
      container={props.container}
      trigger={props.trigger}
      testId="account-dialog"
      closeTestId="account-close"
      initialFocus={props.initialFocus}
      name={props.name}
      detail="Volunteer developer"
    >
      <SettingsGroup label="Account" plain>
        <SettingsItem label="Email" value={props.email} />
        {props.github === null ? null : <SettingsItem label="GitHub" value={`@${props.github}`} />}
      </SettingsGroup>
      <SettingsGroup label="Profile">
        <SettingsRow testId="account-profile" onClick={props.onProfile}>
          Your profile
        </SettingsRow>
      </SettingsGroup>
      <div className="flex flex-col gap-1.5">
        {dirty ? (
          <p
            data-testid="account-unsaved-note"
            className="m-0 px-1 text-sm leading-5 text-funds-warn"
          >
            You have unsaved profile changes. Open Your profile to save them. Signing out asks
            before it discards them.
          </p>
        ) : null}
        <SettingsGroup>
          <SettingsRow testId="account-sign-out" danger onClick={props.onSignOut}>
            Sign out
          </SettingsRow>
        </SettingsGroup>
      </div>
    </SettingsPage>
  );
}
