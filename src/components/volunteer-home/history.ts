import type { Page } from "./navigation";
import type { OpenTarget } from "./port";

export type Entry =
  | { readonly at: number; readonly page: Page; readonly from?: string }
  | { readonly at: number; readonly away: OpenTarget };

const PAGES: readonly Page[] = ["home", "profile", "signed-out"];

export function readEntry(state: unknown): Entry | null {
  const entry = (state as { volunteerHome?: Partial<Record<string, unknown>> } | null)
    ?.volunteerHome;
  if (typeof entry?.at !== "number") return null;
  const page = PAGES.find((known) => known === entry.page);
  if (page)
    return typeof entry.from === "string"
      ? { at: entry.at, page, from: entry.from }
      : { at: entry.at, page };
  const away = entry.away as OpenTarget | undefined;
  return typeof away?.kind === "string" ? { at: entry.at, away } : null;
}

export function writeEntry(entry: Entry, how: "push" | "replace") {
  const state = { ...(history.state as object | null), volunteerHome: entry };
  if (how === "push") history.pushState(state, "");
  else history.replaceState(state, "");
}

export function awayTarget(state: unknown): OpenTarget | null {
  const entry = readEntry(state);
  return entry && "away" in entry ? entry.away : null;
}
