import type { Tone } from "./model";

export { ACTION, CARD, FOCUS, OUTLINE } from "../org-home/ui";

export const TONE: Readonly<Record<Tone, string>> = {
  you: "bg-actor-ngo-soft text-actor-ngo",
  now: "bg-actor-dev-soft text-actor-dev",
  done: "bg-funds-ok/10 text-funds-ok",
  wait: "bg-muted text-foreground/80",
};

export const CHIP = "rounded-full px-2.5 text-xs font-semibold leading-5";

export const SECTION_TITLE = "text-lg font-bold leading-6";

export const SMALL = "text-[13px] leading-[18px] text-muted-foreground";
