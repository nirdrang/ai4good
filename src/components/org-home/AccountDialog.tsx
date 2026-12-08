import * as DialogPrimitive from "@radix-ui/react-dialog";
import { Button } from "@/components/ui/button";
import { Dialog, DialogOverlay, DialogPortal, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import type { Person } from "./port";
import { testIds } from "./testids";
import { ACTION, OUTLINE } from "./ui";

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

const ROW = cn(ACTION, OUTLINE, "justify-start text-left");

export function AccountDialog(props: AccountDialogProps) {
  const { form, dirty } = props;
  const warn = form !== null && dirty;
  const closeFirst = warn || form === "setup";
  return (
    <Dialog open={props.open} onOpenChange={(open) => (open ? undefined : props.onClose())}>
      <DialogPortal>
        <DialogOverlay className="bg-foreground/45" />
        <DialogPrimitive.Content
          data-testid={testIds.accountDialog}
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            if (!closeFirst) return;
            event.preventDefault();
            document.querySelector<HTMLElement>(`[data-testid="${testIds.accountClose}"]`)?.focus();
          }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className={cn(
            "fixed z-50 flex flex-col gap-3 rounded-[14px] bg-background p-[18px] text-foreground shadow-xl outline-none [overflow-wrap:anywhere]",
            props.phone ? "inset-x-3 top-[68px]" : "right-8 top-[72px] w-80",
          )}
        >
          <DialogTitle className="text-lg font-bold">Account</DialogTitle>
          <div className="flex flex-col gap-0.5 text-[15px] leading-[22px]">
            <span className="font-semibold">{props.person.name}</span>
            <span className="text-muted-foreground">{props.person.email}</span>
            <span className="text-[13px] leading-[18px] text-muted-foreground">
              Private, not shown to volunteers
            </span>
            <span className="text-muted-foreground">{props.orgName} · Admin</span>
          </div>
          {form === null && props.phone ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.navPublicList}
              onClick={props.onPublicList}
              className={ROW}
            >
              Public projects
            </Button>
          ) : null}
          {form === null ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.accountOrgProfile}
              onClick={props.onOrgProfile}
              className={ROW}
            >
              Organisation profile
            </Button>
          ) : null}
          {warn ? (
            <span
              id={testIds.accountUnsavedNote}
              data-testid={testIds.accountUnsavedNote}
              className="text-sm leading-5 text-destructive"
            >
              Signing out now discards the changes you have not saved.
            </span>
          ) : null}
          {form !== null ? (
            <span
              data-testid={testIds.accountOnProfile}
              className="text-sm leading-5 text-muted-foreground"
            >
              {form === "setup"
                ? "You are finishing the organisation profile on this page."
                : "You are editing the organisation profile on this page."}
            </span>
          ) : null}
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.accountSignOut}
            aria-describedby={warn ? testIds.accountUnsavedNote : undefined}
            onClick={props.onSignOut}
            className={ROW}
          >
            {warn ? "Discard changes and sign out" : "Sign out"}
          </Button>
          <Button
            type="button"
            data-testid={testIds.accountClose}
            onClick={props.onClose}
            className={ACTION}
          >
            {warn ? "Keep editing" : "Close"}
          </Button>
        </DialogPrimitive.Content>
      </DialogPortal>
    </Dialog>
  );
}
