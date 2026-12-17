import type { DiscoveryUsage } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SCREEN, TEXT } from "./a11y";
import type { UsageLine as Line } from "./model";
import { UsageCard } from "./UsageCard";

const FULL_SCREEN =
  "left-0 top-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none [&>button:last-child]:hidden";

function lineText(line: Line, reset: string): string {
  switch (line.kind) {
    case "free":
      return line.charged ? TEXT.usageLine.free(line.left, line.grant) : TEXT.usageLine.freeNoCharge(line.left, line.grant);
    case "free-none":
      return TEXT.usageLine.freeNone(reset);
    case "fuel-wait":
      return TEXT.usageLine.fuelWait(reset);
    case "fuel":
      return line.charged ? TEXT.usageLine.fuel(line.fuelLeft) : TEXT.usageLine.fuelFree(line.fuelLeft);
  }
}

function toneClass(line: Line): string {
  if (line.kind !== "fuel" || line.tone === "green") return "text-foreground";
  return line.tone === "red" ? "text-usage-stop" : "text-usage-warn";
}

function fillClass(line: Line): string {
  if (line.kind !== "fuel" || line.tone === "green") return "bg-usage-ok";
  return line.tone === "red" ? "bg-usage-stop" : "bg-usage-warn";
}

export function UsageLine({
  line,
  reset,
  onOpen,
  onUseFuel,
}: {
  line: Line;
  reset: string;
  onOpen(): void;
  onUseFuel(): void;
}) {
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 text-sm leading-[18px]">
      <span data-testid="usage-line" className={`min-w-0 ${toneClass(line)}`}>
        {lineText(line, reset)}
      </span>
      {line.kind === "fuel" ? (
        <span
          role="img"
          aria-label={TEXT.fuelBar(line.fuelLeft)}
          data-testid="fuel-bar"
          className="ml-auto block h-2 w-14 shrink-0 overflow-hidden rounded-full bg-muted"
        >
          <span className={`block h-full ${fillClass(line)}`} style={{ width: `${Math.round(line.fill * 1000) / 10}%` }} />
        </span>
      ) : null}
      {line.kind === "fuel-wait" ? (
        <Button
          type="button"
          variant="link"
          className="h-auto min-h-11 shrink-0 px-1 text-sm font-semibold text-foreground underline transition-none"
          onClick={onUseFuel}
        >
          {TEXT.usageLine.useFuel}
        </Button>
      ) : null}
      <Button
        type="button"
        variant="link"
        data-testid="open-limits"
        className="h-auto min-h-11 shrink-0 px-1 text-sm font-semibold text-foreground underline transition-none"
        onClick={onOpen}
      >
        {TEXT.replyLimits}
      </Button>
    </div>
  );
}

export function FuelNotice({
  grant,
  fuel,
  onWait,
  onGo,
}: {
  grant: number;
  fuel: string;
  onWait(): void;
  onGo(): void;
}) {
  return (
    <section role={SCREEN.fuelSwitch.role} aria-label={SCREEN.fuelSwitch.name} className="min-w-0 shrink-0">
      <Card>
        <CardContent className="flex flex-col gap-2 p-3">
          <p className="m-0 text-base font-semibold">{TEXT.fuelSwitch.title(grant)}</p>
          <p className="m-0 text-sm">{TEXT.fuelSwitch.body(fuel)}</p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-auto min-h-11" onClick={onWait}>
              {TEXT.fuelSwitch.wait}
            </Button>
            <Button type="button" className="h-auto min-h-11" onClick={onGo}>
              {TEXT.fuelSwitch.go}
            </Button>
          </div>
        </CardContent>
      </Card>
    </section>
  );
}

export function AccountLimits({ left, onOpen }: { left: number; onOpen(): void }) {
  return (
    <Button
      type="button"
      variant="outline"
      data-testid="account-limits"
      className="h-auto min-h-11 whitespace-normal"
      onClick={onOpen}
    >
      {TEXT.accountLimits(left)}
    </Button>
  );
}

function LimitsBody({ usage, onBuyFuel }: { usage: DiscoveryUsage; onBuyFuel?: () => void }) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <p className="m-0 text-xl font-semibold">{TEXT.limitsHeadline(usage.dailyLeft)}</p>
      <UsageCard usage={usage} onBuyFuel={onBuyFuel} />
      {TEXT.limitsRules.map((rule) => (
        <p key={rule} className="m-0 text-sm text-muted-foreground">
          {rule}
        </p>
      ))}
    </div>
  );
}

export function LimitsSide({
  usage,
  back,
  onBuyFuel,
  onClose,
}: {
  usage: DiscoveryUsage;
  back: string;
  onBuyFuel?: () => void;
  onClose(): void;
}) {
  return (
    <section
      role={SCREEN.limits.role}
      aria-label={SCREEN.limits.name}
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{TEXT.replyLimits}</h2>
        <Button type="button" variant="outline" data-testid="limits-back" className="h-auto min-h-11" onClick={onClose}>
          {back}
        </Button>
      </div>
      <LimitsBody usage={usage} onBuyFuel={onBuyFuel} />
    </section>
  );
}

export function LimitsDialog({
  usage,
  back,
  onBuyFuel,
  onClose,
}: {
  usage: DiscoveryUsage;
  back: string;
  onBuyFuel?: () => void;
  onClose(): void;
}) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent
        aria-describedby={undefined}
        className={FULL_SCREEN}
        onCloseAutoFocus={(event) => event.preventDefault()}
      >
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
          <Button type="button" variant="outline" data-testid="limits-back" className="h-auto min-h-11" onClick={onClose}>
            {back}
          </Button>
          <DialogTitle className="text-base">{SCREEN.limitsFull.name}</DialogTitle>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-4">
          <LimitsBody usage={usage} onBuyFuel={onBuyFuel} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
