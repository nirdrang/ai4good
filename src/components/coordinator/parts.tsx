import { GitPullRequest } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Action, PullRequest, Thread, TypedCheck } from "./port";
import { useCoordinator } from "./state";
import { testIds } from "./testids";
import { outgoingFor, ringMark, STATE_TEXT, stepPercent, stepText } from "./view";

export function StepRing({ thread, size = 18 }: { thread: Thread; size?: number }) {
  const r = 7;
  const length = 2 * Math.PI * r;
  const done = (stepPercent(thread) / 100) * length;
  return (
    <span
      aria-hidden="true"
      title={stepText(thread)}
      className={cn("relative inline-grid shrink-0 place-items-center", STATE_TEXT[thread.state])}
      style={{ width: size, height: size }}
    >
      <svg viewBox="0 0 18 18" className="absolute inset-0 size-full -rotate-90">
        <circle cx="9" cy="9" r={r} fill="none" strokeWidth="3.5" className="stroke-slate-200" />
        <circle
          cx="9"
          cy="9"
          r={r}
          fill="none"
          strokeWidth="3.5"
          stroke="currentColor"
          strokeDasharray={`${done} ${length}`}
        />
      </svg>
      <span className="relative text-[8px] leading-none font-bold">{ringMark(thread)}</span>
    </span>
  );
}

export function PrChip({ pr, className }: { pr: PullRequest; className?: string }) {
  const title =
    "Pull request #" + pr.number + " · " + pr.state + (pr.checks ? " · " + pr.checks : "");
  return (
    <span
      data-testid={testIds.prChip}
      title={title}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border bg-background px-1.5 text-[11px] font-bold",
        pr.state === "merged"
          ? "border-violet-600 text-violet-600"
          : "border-green-700 text-green-700",
        className,
      )}
    >
      <GitPullRequest className="size-3" aria-hidden="true" />#{pr.number}
    </span>
  );
}

export function PageHeading({ children }: { children: React.ReactNode }) {
  return <h1 className="m-0 text-xl font-bold md:text-[22px]">{children}</h1>;
}

export function useSend(): (box: string, action: Action) => void {
  const { world, patch, run } = useCoordinator();
  return (box, action) => {
    if (action.kind === "command" && outgoingFor(world, action.command)) patch({ sendBox: box });
    else run(action);
  };
}

export function SendBox({ box, action }: { box: string; action: Action }) {
  const { world, client, patch, act } = useCoordinator();
  const command = action.kind === "command" ? action.command : null;
  const outgoing = command && outgoingFor(world, command);
  if (client.sendBox !== box || !command || !outgoing) return null;
  return (
    <div
      role="group"
      aria-label={"Before it goes to " + world.project.ngo}
      data-testid={testIds.sendBox}
      className="flex basis-full flex-col gap-1.5 rounded-[10px] border border-amber-300 bg-amber-50 px-3 py-2.5 text-left text-[13px] leading-snug whitespace-normal"
    >
      <span className="text-[11px] font-bold text-amber-800">
        This goes to {world.project.ngo} under your name
      </span>
      <span className="text-sm font-semibold">&ldquo;{outgoing.words}&rdquo;</span>
      <span>{outgoing.audience}</span>
      <span>{outgoing.when}</span>
      <span className="flex flex-wrap gap-2 pt-0.5">
        <Button
          data-testid={testIds.sendBoxSend}
          onClick={() => {
            patch({ sendBox: null });
            void act(command);
          }}
        >
          {command.type === "suggestion" ? "Accept and post it" : "Send to " + world.project.ngo}
        </Button>
        <Button
          variant="outline"
          data-testid={testIds.sendBoxCancel}
          onClick={() => patch({ sendBox: null })}
        >
          Cancel
        </Button>
      </span>
    </div>
  );
}

export function CheckStrip({ check, onAnswer }: { check: TypedCheck; onAnswer?: () => void }) {
  const { act } = useCoordinator();
  const answer = (yes: boolean, choice?: string) => {
    onAnswer?.();
    void act({ type: "check", answer: yes ? "yes" : "no", ...(choice ? { choice } : {}) });
  };
  return (
    <div
      role="status"
      data-testid={testIds.typedCheck}
      className="flex basis-full flex-col gap-2 rounded-[10px] border border-violet-300 bg-purple-50 px-3 py-2.5 text-[13px]"
    >
      <span>{check.text}</span>
      <span className="flex flex-wrap items-center gap-2">
        <Button type="button" data-testid={testIds.typedCheckYes} onClick={() => answer(true)}>
          {check.yesLabel}
        </Button>
        {check.choices.length > 0 && (
          <span className="text-muted-foreground">Or did you mean:</span>
        )}
        {check.choices.map((choice) => (
          <Button
            key={choice}
            type="button"
            size="sm"
            variant="outline"
            data-testid={testIds.typedCheckChoice}
            onClick={() => answer(true, choice)}
          >
            {choice}
          </Button>
        ))}
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.typedCheckNo}
          onClick={() => answer(false)}
        >
          No, do nothing
        </Button>
      </span>
    </div>
  );
}
