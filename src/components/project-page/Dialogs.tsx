import * as DialogPrimitive from "@radix-ui/react-dialog";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import {
  SettingsGroup,
  SettingsItem,
  SettingsPage,
  SettingsRow,
} from "@/components/account/SettingsPage";
import { NgoSettings } from "@/components/account/NgoSettings";
import { VolunteerSettings } from "@/components/account/VolunteerSettings";
import { cn } from "@/lib/utils";
import type { ProjectPageView } from "./model";
import type { PlaceholderCopy } from "./placeholders";
import type { Person } from "./port";
import { testIds } from "./testids";
import { ACTION, OUTLINE } from "./ui";

const keepFocus = (event: Event) => event.preventDefault();
const keepFocusOnOutsidePress = (event: { detail: { originalEvent: Event } }) =>
  event.detail.originalEvent.preventDefault();

export function AccountDialog(props: {
  open: boolean;
  person: Person;
  page: ProjectPageView;
  onClose: () => void;
  onProfile: () => void;
  onSignOut: () => void;
}) {
  const onOpenChange = (open: boolean) => (open ? undefined : props.onClose());
  const account = props.person.account;
  if (account.kind === "ngo")
    return (
      <NgoSettings
        open={props.open}
        onOpenChange={onOpenChange}
        name={props.person.name}
        email={props.person.email}
        organisation={account.organisation}
        onOrgProfile={props.onProfile}
        onSignOut={props.onSignOut}
      />
    );
  if (account.kind === "volunteer")
    return (
      <VolunteerSettings
        open={props.open}
        onOpenChange={onOpenChange}
        name={props.person.name}
        email={props.person.email}
        github={
          props.page.workspaces?.role === "volunteer"
            ? (props.page.project.volunteer?.github ?? null)
            : null
        }
        onProfile={props.onProfile}
        onSignOut={props.onSignOut}
      />
    );
  return (
    <SettingsPage
      open={props.open}
      onOpenChange={onOpenChange}
      testId={testIds.accountDialog}
      closeTestId={testIds.accountClose}
      name={props.person.name}
      detail={props.person.role}
    >
      <SettingsGroup label="Account" plain>
        <SettingsItem label="Email" value={props.person.email} />
      </SettingsGroup>
      <SettingsGroup>
        <SettingsRow testId={testIds.accountSignOut} danger onClick={props.onSignOut}>
          Sign out
        </SettingsRow>
      </SettingsGroup>
    </SettingsPage>
  );
}

export function PlaceholderDialog(props: {
  copy: PlaceholderCopy | null;
  signIn: boolean;
  download: (() => Promise<void>) | null;
  onBack: () => void;
  onSignIn: () => void;
}) {
  const { copy, download } = props;
  return (
    <Dialog open={copy !== null} onOpenChange={(open) => (open ? undefined : props.onBack())}>
      <DialogPortal>
        <DialogOverlay className="bg-foreground/45" />
        <DialogPrimitive.Content
          data-testid={testIds.placeholderDialog}
          onCloseAutoFocus={keepFocus}
          onPointerDownOutside={keepFocusOnOutsidePress}
          className="fixed left-1/2 top-1/2 z-50 flex w-[calc(100%-32px)] max-w-[420px] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 rounded-[14px] bg-background p-5 text-foreground shadow-xl outline-none [overflow-wrap:anywhere]"
        >
          <DialogTitle className="text-lg font-bold leading-6">{copy?.title}</DialogTitle>
          <DialogPrimitive.Description className="text-sm leading-5 text-foreground/80">
            {copy?.text}
          </DialogPrimitive.Description>
          {download ? <DownloadButton download={download} /> : null}
          <Button
            type="button"
            variant={download ? "outline" : "default"}
            data-testid={testIds.placeholderBack}
            onClick={props.signIn ? props.onSignIn : props.onBack}
            className={download ? cn(ACTION, OUTLINE) : ACTION}
          >
            {props.signIn ? "Sign in and come back" : "Back to the project page"}
          </Button>
          {props.signIn ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.placeholderCancel}
              onClick={props.onBack}
              className={cn(ACTION, OUTLINE)}
            >
              Cancel
            </Button>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}

function DownloadButton({ download }: { download: () => Promise<void> }) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <>
      <Button
        type="button"
        data-testid={testIds.fileDownload}
        disabled={state === "busy"}
        onClick={() => {
          setState("busy");
          download().then(
            () => setState("idle"),
            () => setState("failed"),
          );
        }}
        className={ACTION}
      >
        {state === "busy" ? "Downloading the file…" : "Download the file"}
      </Button>
      {state === "failed" ? (
        <p role="alert" className="text-sm leading-5 text-destructive">
          The file could not be downloaded. Try again.
        </p>
      ) : null}
    </>
  );
}
