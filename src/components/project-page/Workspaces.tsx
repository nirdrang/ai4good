import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Destination, WorkspaceEntry } from "./model";
import { testIds } from "./testids";
import { ACTION, CARD, CHIP, OUTLINE, SMALL, TONE } from "./ui";

const IDS = {
  prd: { box: testIds.wsPrd, state: testIds.wsPrdState, line: testIds.wsPrdLine },
  design: { box: testIds.wsDesign, state: testIds.wsDesignState, line: testIds.wsDesignLine },
} as const;

function Entry(props: {
  entry: WorkspaceEntry;
  lockedTried: boolean;
  onOpen: (to: Destination, returnTo: string) => void;
  onLocked: () => void;
}) {
  const { entry } = props;
  const ids = IDS[entry.key];
  const lineId = `pp-${entry.key}-line`;
  const { action } = entry;
  return (
    <div
      data-testid={ids.box}
      className="flex flex-col gap-2 rounded-[10px] border border-border bg-muted/40 p-3"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h3 className="text-base font-bold leading-[22px]">{entry.title}</h3>
        <span data-testid={ids.state} className={cn(CHIP, TONE[entry.tone])}>
          {entry.stateWord}
        </span>
      </div>
      <p id={lineId} data-testid={ids.line} className="text-sm leading-5 text-foreground/85">
        {entry.line}
      </p>
      {action.kind === "open" ? (
        <Button
          type="button"
          variant={action.primary ? "default" : "outline"}
          data-testid={action.testId}
          onClick={() => props.onOpen(action.opens, action.testId)}
          className={cn(
            ACTION,
            "h-auto min-h-11 self-start whitespace-normal py-2 text-sm",
            action.primary ? null : OUTLINE,
          )}
        >
          {action.label}
        </Button>
      ) : null}
      {action.kind === "locked" ? (
        <>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.designWorkspaceOpen}
            aria-describedby={lineId}
            onClick={props.onLocked}
            className={cn(
              ACTION,
              "self-start cursor-not-allowed border-dashed border-muted-foreground/60 bg-muted text-sm text-muted-foreground shadow-none hover:bg-muted",
            )}
          >
            {action.label}
          </Button>
          {props.lockedTried ? (
            <p
              role="status"
              ref={(note) => note?.scrollIntoView({ block: "nearest" })}
              data-testid={testIds.wsDesignLockedNote}
              className="text-[13px] leading-[18px] text-actor-ngo"
            >
              {action.reason}
            </p>
          ) : null}
        </>
      ) : null}
    </div>
  );
}

export function WorkspacesPanel(props: {
  entries: readonly WorkspaceEntry[];
  privateNote: string;
  phone: boolean;
  lockedTried: boolean;
  onOpen: (to: Destination, returnTo: string) => void;
  onLocked: () => void;
}) {
  return (
    <section
      aria-labelledby="pp-ws"
      data-testid={testIds.workspaces}
      className={cn(
        CARD,
        "flex min-w-0 flex-col gap-3 border-2 border-actor-dev",
        props.phone ? "p-4" : "p-5",
      )}
    >
      <div className="flex flex-col gap-1">
        <h2 id="pp-ws" className="text-lg font-bold leading-6">
          Your workspaces
        </h2>
        <p data-testid={testIds.workspacesPrivateNote} className={SMALL}>
          {props.privateNote}
        </p>
      </div>
      {props.entries.map((entry) => (
        <Entry
          key={entry.key}
          entry={entry}
          lockedTried={props.lockedTried}
          onOpen={props.onOpen}
          onLocked={props.onLocked}
        />
      ))}
    </section>
  );
}
