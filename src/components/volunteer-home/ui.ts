import type { DraftField } from "./model";

export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-actor-dev focus-visible:ring-offset-2";

export const CARD = "rounded-[14px] border border-border bg-card text-card-foreground";

export const MAIN = `h-12 rounded-[10px] bg-funds-ok px-5 text-base font-semibold text-white hover:bg-funds-ok/90 ${FOCUS}`;

export const SMALL_MAIN = `h-11 self-start rounded-[10px] bg-funds-ok px-[18px] text-[15px] font-semibold text-white hover:bg-funds-ok/90 ${FOCUS}`;

export const OUTLINE = `h-11 self-start rounded-[10px] border-muted-foreground bg-background px-4 text-[15px] font-semibold text-foreground shadow-none ${FOCUS}`;

export const LINK_BUTTON = `h-11 self-start px-0 text-sm font-normal text-foreground underline ${FOCUS}`;

export const CHIP =
  "max-w-full rounded-full border border-border bg-muted px-2.5 py-0.5 text-[13px] font-medium [overflow-wrap:anywhere]";

export const LABEL = "text-[13px] font-semibold text-muted-foreground";

export const FIELD_ID: Readonly<Record<DraftField, string>> = {
  skills: "vh-skill-input",
  hours: "vh-hours-input",
};
