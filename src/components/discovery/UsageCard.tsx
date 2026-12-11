import type { DiscoveryUsage } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { SCREEN, TEXT } from "./a11y";
import { resetClock, usageView, type UsageTone } from "./model";

function toneClass(tone: UsageTone): string {
  if (tone === "red") return "bg-usage-stop";
  if (tone === "yellow") return "bg-usage-warn";
  return "bg-usage-ok";
}

const PARTS = "grid grid-cols-[34%_minmax(0,1fr)] gap-x-2";

function fillWidth(fraction: number): string {
  return `${Math.round(fraction * 1000) / 10}%`;
}

export function UsageCard({
  usage,
  onBuyFuel,
}: {
  usage: DiscoveryUsage;
  onBuyFuel?: () => void;
}) {
  const view = usageView(usage, usage.nextResetAt ? resetClock(usage.nextResetAt) : "");
  const showBuyFuel = usage.nextReply !== "free";
  return (
    <section role={SCREEN.usage.role} aria-label={SCREEN.usage.name} className="min-w-0 max-w-full shrink-0">
      <Card>
        <CardContent className="flex flex-col gap-2 p-3">
          <p className="m-0 text-sm">{view.headline}</p>
          <div role="img" aria-label={view.bar.label} className={`${PARTS} w-full`}>
            <span data-testid="bar-free" className="block h-3 overflow-hidden rounded-full bg-muted">
              <span
                data-testid="bar-free-fill"
                className={`block h-full ${toneClass(view.bar.freeTone)}`}
                style={{ width: fillWidth(view.bar.free) }}
              />
            </span>
            <span data-testid="bar-fuel" className="block h-3 overflow-hidden rounded-full bg-muted">
              <span className={`block h-full ${toneClass(view.bar.fuelTone)}`} style={{ width: fillWidth(view.bar.fuel) }} />
            </span>
          </div>
          <p className={`${PARTS} m-0 gap-y-1 text-sm`}>
            <span className="inline-flex flex-wrap gap-x-1">
              <span>{TEXT.usageValues.daily}</span>
              <span>{view.values.daily}</span>
            </span>
            <span className="inline-flex flex-wrap gap-x-1">
              <span>{TEXT.usageValues.fuel}</span>
              <span>{view.values.fuel}</span>
            </span>
          </p>
          {view.spentToday === null ? null : (
            <p data-testid="used-today" className="m-0 text-sm">
              {TEXT.usedToday(view.spentToday)}
            </p>
          )}
          <p className="m-0 text-sm text-muted-foreground">{view.footer}</p>
          {showBuyFuel ? (
            <div className="flex flex-col items-start gap-1">
              <Button type="button" variant="outline" className="h-auto min-h-11" onClick={onBuyFuel}>
                {TEXT.buyFuel}
              </Button>
              <p className="m-0 text-sm text-muted-foreground">{TEXT.buyFuelNote}</p>
            </div>
          ) : null}
        </CardContent>
      </Card>
    </section>
  );
}
