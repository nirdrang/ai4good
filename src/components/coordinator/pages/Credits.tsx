import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { PageHeading } from "../parts";
import type { Credits as CreditsData } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

const LEVEL = {
  green: "bg-usage-ok",
  yellow: "bg-usage-warn",
  red: "bg-usage-stop",
} as const;

const ROW =
  "grid grid-cols-[minmax(0,7rem)_1fr_minmax(0,5.5rem)] items-center gap-3 text-[13px] md:grid-cols-[200px_1fr_130px]";

export function Credits() {
  const { world, back, run } = useCoordinator();
  const { credits } = world;
  return (
    <div className="flex max-w-[760px] flex-col gap-3.5">
      <Button
        variant="outline"
        className="self-start"
        data-testid={testIds.creditsBack}
        onClick={back}
      >
        <ArrowLeft aria-hidden="true" />
        Back
      </Button>
      <PageHeading>Project credits</PageHeading>
      <Card data-testid={testIds.creditsGauge} className="flex flex-col gap-2.5 p-4 shadow-none">
        <div
          role="meter"
          aria-label="Project credits left"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={credits.leftPercent}
          aria-valuetext={credits.label}
          className="h-[18px] overflow-hidden rounded-full bg-muted"
        >
          <div
            className={cn("h-full", LEVEL[credits.level])}
            style={{ width: credits.leftPercent + "%" }}
          />
        </div>
        <strong className="text-base">Credits: {credits.label}</strong>
        <span className="text-[13px] text-muted-foreground">{credits.sub}</span>
        <Legend credits={credits} />
      </Card>
      <Card
        data-testid={testIds.creditsUsedBy}
        className="flex flex-col gap-1 px-4 py-3.5 shadow-none"
      >
        <h2 className="m-0 mb-1 text-[15px] font-semibold">What used the credits</h2>
        {world.viewer === "ngo" && (
          <p data-testid={testIds.creditsOrder} className="m-0 mb-1 text-[13px] text-slate-700">
            Most first. A longer bar means that it used more credits.
          </p>
        )}
        {credits.rows.map((row) => {
          const cells = (
            <>
              <span>{row.title}</span>
              <span className="block h-2 overflow-hidden rounded bg-muted">
                <span className="block h-2 bg-slate-400" style={{ width: row.share }} />
              </span>
              <span className="text-muted-foreground">{row.state}</span>
            </>
          );
          const action = row.action;
          return action ? (
            <button
              key={row.title}
              type="button"
              onClick={() => run(action)}
              className={cn(
                ROW,
                "-mx-2 min-h-8 rounded-md px-2 py-1 text-left hover:bg-accent focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none",
              )}
            >
              {cells}
            </button>
          ) : (
            <div key={row.title} className={cn(ROW, "min-h-8 py-1")}>
              {cells}
            </div>
          );
        })}
      </Card>
    </div>
  );
}

function Legend({ credits }: { credits: CreditsData }) {
  const items = [
    ["green", "Green: plenty, work goes on"],
    ["yellow", "Yellow: getting low, " + credits.whoWarned + " early"],
    ["red", "Red: almost empty. At zero, work stops until more credits are added"],
  ] as const;
  return (
    <ul className="m-0 flex list-none flex-wrap gap-x-4.5 gap-y-1.5 p-0 text-xs text-slate-700">
      {items.map(([level, text]) => (
        <li key={level} className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-sm", LEVEL[level])} />
          {text}
        </li>
      ))}
    </ul>
  );
}
