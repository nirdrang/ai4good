import {
  SettingsGroup,
  SettingsItem,
  SettingsPage,
  SettingsRow,
} from "@/components/account/SettingsPage";
import type { Volunteer } from "./model";
import { testIds } from "./testids";

export type AccountDialogProps = {
  open: boolean;
  volunteer: Volunteer;
  dirty: boolean;
  onClose: () => void;
  onWork: () => void;
  onProfile: () => void;
  onSignOut: () => void;
};

export function AccountDialog(props: AccountDialogProps) {
  return (
    <SettingsPage
      open={props.open}
      onOpenChange={(open) => (open ? undefined : props.onClose())}
      testId={testIds.accountDialog}
      closeTestId={testIds.accountClose}
      name={props.volunteer.name}
      detail="Volunteer developer"
    >
      <SettingsGroup label="Account">
        <SettingsItem label="Email" value={props.volunteer.email} />
        <SettingsItem label="GitHub" value={props.volunteer.github.login} />
      </SettingsGroup>
      <SettingsGroup label="Volunteering">
        <SettingsRow testId={testIds.accountWork} onClick={props.onWork}>
          Your work
        </SettingsRow>
        <SettingsRow testId={testIds.accountProfile} onClick={props.onProfile}>
          Your profile
        </SettingsRow>
      </SettingsGroup>
      <div className="flex flex-col gap-1.5">
        {props.dirty ? (
          <p
            data-testid={testIds.accountUnsavedNote}
            className="m-0 px-1 text-sm leading-5 text-funds-warn"
          >
            You have unsaved profile changes. We ask before anything discards them.
          </p>
        ) : null}
        <SettingsGroup>
          <SettingsRow testId={testIds.accountSignOut} danger onClick={props.onSignOut}>
            Sign out
          </SettingsRow>
        </SettingsGroup>
      </div>
    </SettingsPage>
  );
}
