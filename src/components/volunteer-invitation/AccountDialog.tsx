import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { DialogFrame } from "./DialogFrame";
import type { Viewer } from "./model";
import { testIds } from "./testids";
import { FOCUS } from "./ui";

export function AccountDialog(props: {
  phone: boolean;
  container: HTMLElement | null;
  viewer: Viewer;
  onSignOut: () => void;
  onClose: () => void;
}) {
  const row = cn("h-11 rounded-[10px] px-3.5 text-[15px] font-semibold shadow-none", FOCUS);
  return (
    <DialogFrame
      testId={testIds.accountDialog}
      described={false}
      phone={props.phone}
      container={props.container}
      locked={false}
      initialFocus={testIds.accountClose}
      onClose={props.onClose}
    >
      <DialogTitle className="text-lg font-bold tracking-normal">Account</DialogTitle>
      <div className="flex flex-col gap-0.5 text-[15px] leading-[22px]">
        <span className="font-semibold">{props.viewer.name}</span>
        <span className="text-muted-foreground">{props.viewer.email}</span>
        <span className="text-muted-foreground">
          Volunteer developer · GitHub @{props.viewer.github}
        </span>
      </div>
      <Button
        type="button"
        variant="outline"
        data-testid={testIds.accountSignOut}
        onClick={props.onSignOut}
        className={cn(row, "justify-start border-muted-foreground bg-background")}
      >
        Sign out
      </Button>
      <Button
        type="button"
        data-testid={testIds.accountClose}
        onClick={props.onClose}
        className={cn(row, "bg-foreground text-background hover:bg-foreground/90")}
      >
        Close
      </Button>
    </DialogFrame>
  );
}
