export const FOCUS =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-actor-dev focus-visible:ring-offset-2";

export const ACTION = `h-11 rounded-[10px] px-4 text-[15px] font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${FOCUS}`;

export const MAIN_ACTION = `h-12 rounded-[10px] px-5 text-base font-semibold aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${FOCUS}`;

export const OUTLINE = "border-muted-foreground bg-background text-foreground shadow-none";

export const DANGER = "bg-destructive text-destructive-foreground hover:bg-destructive/90";

export const CARD = "rounded-[14px] border border-border bg-card text-card-foreground";

export const HINT = "text-sm leading-5 text-muted-foreground";

export const FIELD_ERROR = "text-sm font-semibold leading-5 text-destructive";

export const LABEL = "text-[15px] font-semibold leading-snug";

export const REQUIRED = "font-normal text-muted-foreground";

export const DISCLOSURE =
  "flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden";
