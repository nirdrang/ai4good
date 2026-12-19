export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-actor-dev focus-visible:ring-offset-2";

const BASE = `rounded-[10px] font-semibold shadow-none disabled:opacity-60 ${FOCUS}`;

export const PRIMARY = `${BASE} h-12 px-[18px] text-base bg-funds-ok text-actor-on hover:bg-funds-ok/90`;

export const SECONDARY = `${BASE} h-12 px-[18px] text-base border border-muted-foreground bg-background text-foreground hover:bg-muted`;

export const DANGER = `${BASE} h-12 px-[18px] text-base font-bold bg-funds-stop text-actor-on hover:bg-funds-stop/90`;

export const LINK = `min-h-11 self-start px-1 text-[15px] font-semibold text-funds-ok underline hover:bg-transparent ${FOCUS} rounded-[4px] disabled:opacity-60`;

export const CARD = "rounded-xl border border-border bg-card text-card-foreground";

export const ERROR = "text-[15px] font-semibold leading-[22px] text-destructive";

export const ANSWER_NOT_SAVED = "Your answer was not saved. Check the invitation and try again.";

export const HEADING_FOCUS =
  "outline-none focus-visible:rounded-[4px] focus-visible:ring-2 focus-visible:ring-actor-dev/50 focus-visible:ring-offset-4";
