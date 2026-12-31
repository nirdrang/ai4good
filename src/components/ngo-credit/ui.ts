const RING = "focus-visible:outline-none! focus-visible:ring-[3px] focus-visible:ring-actor-dev";

export const FOCUS = `${RING} focus-visible:ring-offset-2`;

export const FOCUS_INSET = `${RING} focus-visible:ring-inset`;

export const LOCKED = "aria-disabled:cursor-not-allowed aria-disabled:opacity-55";

export const TEXT = "m-0! text-sm leading-5 text-muted-foreground";

export const SECONDARY_BUTTON =
  "min-h-11 rounded-[10px] border border-muted-foreground bg-background px-4";

export const LINK_BUTTON = `min-h-12 w-full rounded-xl border border-muted-foreground bg-background px-3.5 py-2.5 text-left ${FOCUS}`;
