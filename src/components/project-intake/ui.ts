import type { Urgency } from "./port";
import type { IntakeActions, IntakeState } from "./use-intake";

export type ViewProps = { state: IntakeState; actions: IntakeActions; phone: boolean };

export const BUTTON =
  "h-auto min-h-11 whitespace-normal rounded-[10px] px-4 py-2 text-[15px] font-semibold";
export const PRIMARY =
  "h-auto min-h-12 whitespace-normal rounded-[10px] px-5 py-2 text-base font-semibold";
export const OUTLINE = "border-muted-foreground bg-background shadow-none";
export const LINK_BUTTON =
  "h-auto min-h-11 self-start px-1 py-2 text-[15px] font-semibold text-foreground underline";
export const CHIP = "rounded-full px-2.5 py-0.5 text-[13px] font-semibold";
export const CHIP_INTAKE = `${CHIP} bg-blue-100 text-blue-900`;
export const CHIP_DECLINED = `${CHIP} bg-actor-ngo-soft text-actor-ngo`;
export const CHIP_OPEN = `${CHIP} bg-green-100 text-green-900`;
export const CARD = "flex flex-col gap-2.5 rounded-[14px] border border-border bg-card p-4";
export const MAIN = "flex min-w-0 flex-1 flex-col gap-[18px]";
export const HEADING = "m-0 text-2xl leading-[30px] font-bold outline-none";
export const LEAD = "m-0 text-[15px] leading-[22px] text-muted-foreground";
export const SMALL = "text-sm leading-5 text-muted-foreground";
export const CARD_TITLE = "text-[17px] leading-6 font-semibold wrap-anywhere";
export const ERROR = "text-sm font-semibold text-destructive";
export const WARN_BOX = "border-amber-500 bg-amber-50 text-amber-900";
export const BLOCK_BOX = "border-red-300 bg-red-50 text-red-900";

export function urgencyChipClass(urgency: Urgency | null): string {
  return urgency === "urgent"
    ? `${CHIP} bg-orange-100 text-orange-800`
    : `${CHIP} bg-secondary text-secondary-foreground`;
}

export function actionRow(phone: boolean): string {
  return phone ? "flex flex-col gap-2" : "flex flex-wrap gap-2.5";
}
