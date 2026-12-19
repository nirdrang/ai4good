import {
  SettingsGroup,
  SettingsItem,
  SettingsPage,
  SettingsRow,
} from "@/components/account/SettingsPage";
import type { Viewer } from "./model";
import { testIds } from "./testids";

export function AccountDialog(props: {
  container: HTMLElement | null;
  viewer: Viewer;
  onSignOut: () => void;
  onClose: () => void;
}) {
  return (
    <SettingsPage
      open
      onOpenChange={(open) => (open ? undefined : props.onClose())}
      container={props.container}
      testId={testIds.accountDialog}
      closeTestId={testIds.accountClose}
      initialFocus={testIds.accountClose}
      name={props.viewer.name}
      detail="Volunteer developer"
    >
      <SettingsGroup label="Account" plain>
        <SettingsItem label="Email" value={props.viewer.email} />
        <SettingsItem label="GitHub" value={`@${props.viewer.github}`} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow testId={testIds.accountSignOut} danger onClick={props.onSignOut}>
          Sign out
        </SettingsRow>
      </SettingsGroup>
    </SettingsPage>
  );
}
