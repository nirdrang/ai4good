import { cn } from "@/lib/utils";
import { useTrial } from "./state";
import { trialIds } from "./testids";
import { builtCount, partProgress, sentBackLine, stageSteps } from "./view";

export function TrialProgress() {
  const trial = useTrial();
  if (!trial) return null;
  const { world } = trial;
  const back = sentBackLine(world);
  return (
    <div className="mb-3.5 flex flex-col gap-3">
      <ol
        data-testid={trialIds.stage}
        aria-label="Where your app is"
        className="m-0 flex list-none flex-col gap-1.5 p-0"
      >
        {stageSteps(world).map((step, index) => (
          <li
            key={step.id}
            data-testid={trialIds.stageStep}
            data-testkey={step.id}
            aria-current={step.now ? "step" : undefined}
            className={cn(
              "flex min-h-11 items-center gap-2.5 rounded-[10px] px-3 text-sm",
              step.now ? "bg-violet-50" : "bg-background",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "flex size-[22px] items-center justify-center rounded-full text-xs font-bold text-white",
                step.now ? "bg-violet-700" : step.done ? "bg-green-700" : "bg-slate-400",
              )}
            >
              {index + 1}
            </span>
            <span className={cn("grow", step.now && "font-bold")}>{step.name}</span>
            <span className="text-xs text-slate-600">
              {step.now ? "Now" : step.done ? "Done" : ""}
            </span>
          </li>
        ))}
      </ol>
      <section
        data-testid={trialIds.parts}
        className="flex flex-col gap-2 rounded-[14px] border border-green-200 bg-green-50/50 p-3.5"
      >
        <div className="flex items-baseline gap-2.5">
          <h2 className="m-0 grow text-base font-bold">Parts built</h2>
          <span className="text-2xl font-extrabold text-green-700">
            {builtCount(world)} of {world.parts.length}
          </span>
        </div>
        {world.stage === "building" && !world.tried && (
          <p data-testid={trialIds.progressPretrial} className="m-0 text-[13px] text-slate-600">
            {world.volunteer} checks the built parts before she sends the app to you to try.
          </p>
        )}
        {back && (
          <p data-testid={trialIds.progressBack} className="m-0 text-[13px] text-orange-800">
            {back}
          </p>
        )}
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-slate-700">
          {world.parts.map((part) => (
            <li key={part.id}>
              {part.name} · {partProgress(world, part)}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
