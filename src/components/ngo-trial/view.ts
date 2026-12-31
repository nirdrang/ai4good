import type { BuildStage, Part, PartId, TrialReport, TrialWorld } from "./port";

export const SOMETHING_ELSE = "Something else";

export const OPEN_KINDS: readonly TrialReport["state"]["kind"][] = ["sent", "beingFixed", "fixed"];

export const isOpen = (report: TrialReport): boolean => OPEN_KINDS.includes(report.state.kind);

export function partName(world: TrialWorld, part: PartId | null): string {
  if (part === null) return SOMETHING_ELSE;
  return world.parts.find((p) => p.id === part)?.name ?? SOMETHING_ELSE;
}

export function reportOrder(world: TrialWorld): readonly TrialReport[] {
  const trial = world.stage === "ngo_trial";
  const rank = (report: TrialReport) =>
    trial && (report.state.kind === "fixed" || report.state.kind === "worksNow") ? 0 : 1;
  return world.reports
    .map((report, index) => ({ report, index }))
    .sort((a, b) => rank(a.report) - rank(b.report) || a.index - b.index)
    .map(({ report }) => report);
}

export type Tone = "muted" | "working" | "good" | "done" | "warn";

export function reportStatus(world: TrialWorld, report: TrialReport): { text: string; tone: Tone } {
  const volunteer = world.volunteer;
  switch (report.state.kind) {
    case "sent":
      return { text: `Sent to ${volunteer} · not looked at yet`, tone: "muted" };
    case "beingFixed":
      return { text: `${volunteer} is fixing it`, tone: "working" };
    case "fixed":
      return world.stage === "ngo_trial"
        ? { text: "Fixed · please try it again", tone: "good" }
        : { text: `Fixed · check it when ${volunteer} sends the app back`, tone: "good" };
    case "worksNow":
      return { text: "Fixed · you said it works now", tone: "done" };
    case "stillNotWorking":
      return {
        text: "Fixed, but you said it still does not work · see your newer report",
        tone: "warn",
      };
    case "notChanged":
      return { text: `${volunteer} did not change the app`, tone: "warn" };
  }
}

export const fixesReady = (world: TrialWorld): readonly TrialReport[] =>
  world.stage === "ngo_trial" ? reportOrder(world).filter((r) => r.state.kind === "fixed") : [];

export const fixReadyLabel = (count: number): string =>
  count === 1 ? "1 fix is ready to try again" : `${count} fixes are ready to try again`;

export function openReportsLine(world: TrialWorld): string | null {
  const open = world.reports.filter(isOpen);
  if (open.length === 0) return null;
  const names = open.map((r) => partName(world, r.part)).join(", ");
  return open.length === 1
    ? `1 report is still open: ${names}. Saying it works does not close it.`
    : `${open.length} reports are still open: ${names}. Saying it works does not close them.`;
}

const sentBackPart = (world: TrialWorld): PartId | null =>
  world.stage === "building" && world.sentBack ? world.sentBack.part : null;

export function partProgress(world: TrialWorld, part: Part): string {
  const volunteer = world.volunteer;
  const trial = world.stage === "ngo_trial";
  if (!part.built) return "being built";
  if (sentBackPart(world) === part.id) return `back with ${volunteer} to fix`;
  const open = world.reports.find((r) => r.part === part.id && isOpen(r));
  switch (open?.state.kind) {
    case "sent":
      return "built · you reported a problem";
    case "beingFixed":
      return `built · ${volunteer} is fixing a problem`;
    case "fixed":
      return trial
        ? "built · fixed, try it again"
        : `built · fixed, check it when ${volunteer} sends the app back`;
    default:
      return world.reports.some((r) => r.part === part.id && r.state.kind === "worksNow")
        ? "built · you said it works now"
        : trial
          ? "built · ready to try"
          : "built";
  }
}

export const builtCount = (world: TrialWorld): number =>
  world.parts.filter((p) => p.built && p.id !== sentBackPart(world)).length;

export type StageStep = {
  readonly id: BuildStage;
  readonly name: string;
  readonly now: boolean;
  readonly done: boolean;
};

const STAGES: readonly BuildStage[] = ["building", "ngo_trial", "online", "complete"];

export function stageSteps(world: TrialWorld): readonly StageStep[] {
  const volunteer = world.volunteer;
  const back = world.stage === "building" && world.sentBack !== null;
  const names: Record<BuildStage, string> = {
    building: back ? `Back with ${volunteer} to fix` : `${volunteer} builds a version to try`,
    ngo_trial: "You try it",
    online: "Online for your team",
    complete: "Complete",
  };
  const at = STAGES.indexOf(world.stage);
  return STAGES.map((id, index) => ({ id, name: names[id], now: index === at, done: index < at }));
}

export function sentBackLine(world: TrialWorld): string | null {
  if (world.stage !== "building" || !world.sentBack) return null;
  const { part, note } = world.sentBack;
  const named = part === null ? undefined : world.parts.find((p) => p.id === part);
  return named
    ? `${named.name} went back to ${world.volunteer} to fix, so it is not counted as built. Nothing you made is lost.`
    : `You sent the app back to ${world.volunteer}: “${note}”`;
}
