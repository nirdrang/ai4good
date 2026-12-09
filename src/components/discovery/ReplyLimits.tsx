import type { DiscoveryUsage } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { SCREEN, TEXT } from "./a11y";
import type { UsageLine as Line } from "./model";
import { UsageCard } from "./UsageCard";

const FULL_SCREEN =
  "left-0 top-0 flex h-dvh max-h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none [&>button:last-child]:hidden";

function lineText(line: Line, reset: string): string {
  switch (line.kind) {
    case "none":
      return "";
    case "free-low":
      return TEXT.usageLine.freeLow(line.left);
    case "free-none":
      return TEXT.usageLine.freeNone(reset);
    case "paid":
      return line.charged ? TEXT.usageLine.paid(line.fuelLeft) : TEXT.usageLine.paidFree(line.fuelLeft);
  }
}

function toneClass(line: Line): string {
  if (line.kind !== "paid" || line.tone === "green") return "text-foreground";
  return line.tone === "red" ? "text-usage-stop" : "text-usage-warn";
}

export function UsageLine({ line, reset, onOpen }: { line: Line; reset: string; onOpen(): void }) {
  if (line.kind === "none") return null;
  return (
    <div className="flex min-w-0 items-center justify-between gap-2 text-sm leading-[18px]">
      <span data-testid="usage-line" className={`min-w-0 ${toneClass(line)}`}>
        {lineText(line, reset)}
      </span>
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
