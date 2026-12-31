import { GitPullRequest } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PullRequest, Thread } from "./port";
import { testIds } from "./testids";
import { ringMark, STATE_TEXT, stepPercent, stepText } from "./view";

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
