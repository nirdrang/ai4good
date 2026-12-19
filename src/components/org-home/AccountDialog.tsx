import {
  SettingsGroup,
  SettingsItem,
  SettingsPage,
  SettingsRow,
} from "@/components/account/SettingsPage";
import type { Person } from "./port";
import { testIds } from "./testids";

export type AccountDialogProps = {
  open: boolean;
  phone: boolean;
  person: Person;
  orgName: string;
  form: "setup" | "edit" | null;
  dirty: boolean;
  onClose: () => void;
  onPublicList: () => void;
  onOrgProfile: () => void;
  onSignOut: () => void;
};

export function AccountDialog(props: AccountDialogProps) {
  const { form, dirty } = props;
  const warn = form !== null && dirty;
  const closeFirst = warn || form === "setup";
  return (
    <SettingsPage
      open={props.open}
      onOpenChange={(open) => (open ? undefined : props.onClose())}
      testId={testIds.accountDialog}
      closeTestId={testIds.accountClose}
      closeLabel={warn ? "Keep editing" : "Back"}
      initialFocus={closeFirst ? testIds.accountClose : undefined}
      name={props.person.name}
      detail={`${props.orgName} · Admin`}
    >
      <SettingsGroup label="Account">
        <SettingsItem label="Email" value={props.person.email} />
        <SettingsItem label="Privacy" value="Your name and email are not shown to volunteers" />
      </SettingsGroup>
      {form === null ? (
        <SettingsGroup label="Organisation">
          <SettingsRow testId={testIds.accountOrgProfile} onClick={props.onOrgProfile}>
            Organisation profile
          </SettingsRow>
          {props.phone ? (
            <SettingsRow testId={testIds.navPublicList} onClick={props.onPublicList}>
              Public projects
            </SettingsRow>
          ) : null}
        </SettingsGroup>
      ) : (
        <p
          data-testid={testIds.accountOnProfile}
          className="m-0 px-1 text-sm leading-5 text-muted-foreground"
        >
          {form === "setup"
            ? "You are finishing the organisation profile on this page."
            : "You are editing the organisation profile on this page."}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        {warn ? (
          <p
            id={testIds.accountUnsavedNote}
            data-testid={testIds.accountUnsavedNote}
            className="m-0 px-1 text-sm leading-5 text-destructive"
          >
            Signing out now discards the changes you have not saved.
          </p>
        ) : null}
        <SettingsGroup>
          <SettingsRow
            testId={testIds.accountSignOut}
            danger
            describedBy={warn ? testIds.accountUnsavedNote : undefined}
            onClick={props.onSignOut}
          >
            {warn ? "Discard changes and sign out" : "Sign out"}
          </SettingsRow>
        </SettingsGroup>
      </div>
    </SettingsPage>
  );
}
