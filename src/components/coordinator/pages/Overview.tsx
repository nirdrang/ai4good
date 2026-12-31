import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { OverviewGroup } from "../port";
import { PageHeading } from "../parts";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

const DOT: Readonly<Record<OverviewGroup["key"], string>> = {
  you: "bg-orange-700",
  ngo: "bg-amber-700",
  working: "bg-blue-600",
  paused: "bg-slate-500",
  review: "bg-green-700",
  ended: "bg-slate-400",
};

export function Overview() {
  const { world, go } = useCoordinator();
  return (
    <div className="flex flex-col gap-4">
      <PageHeading>Overview</PageHeading>
      <p className="m-0 text-[13px] text-muted-foreground">
        Every thread in this project, by who it waits on.
      </p>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {world.overview.map((group) => (
          <Card
            key={group.key}
            data-testid={testIds.overviewGroup}
            data-testkey={group.key}
            className="px-3.5 py-3 shadow-none"
          >
            <h2 className="m-0 mb-1.5 flex items-center gap-2 text-sm font-bold">
              <span aria-hidden="true" className={cn("size-2 rounded-full", DOT[group.key])} />
              {group.label} · {group.items.length}
            </h2>
            {group.items.length === 0 && (
              <p className="m-0 text-xs text-slate-500">Nothing here.</p>
            )}
            {group.items.map((item) => (
              <button
                key={item.tid}
                type="button"
                data-testid={testIds.overviewOpen}
                data-testkey={item.tid}
                onClick={() => go({ view: "thread", tid: item.tid })}
                className="flex w-full cursor-pointer flex-col items-start gap-px rounded-lg px-2 py-1.5 text-left hover:bg-accent"
              >
                <span className="text-[13px] font-semibold">{item.title}</span>
                <span className="text-[11px] text-muted-foreground">{item.sub}</span>
              </button>
            ))}
          </Card>
        ))}
      </div>
    </div>
  );
}
