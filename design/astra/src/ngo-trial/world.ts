import type {
  ReportId,
  ReportState,
  TrialCommand,
  TrialReport,
  TrialWorld,
} from "../../../../src/components/ngo-trial/port";

const JUST_NOW = "Just now";
const NOW = "Today 14:05";

const setState = (world: TrialWorld, id: ReportId, state: ReportState): TrialWorld => ({
  ...world,
  reports: world.reports.map((r) => (r.id === id ? { ...r, state } : r)),
});

const stateOf = (world: TrialWorld, id: ReportId) =>
  world.reports.find((r) => r.id === id)?.state.kind;

export function applyTrial(world: TrialWorld, command: TrialCommand, seq: number): TrialWorld {
  if (world.stage !== "ngo_trial") return world;
  switch (command.kind) {
    case "report": {
      if (command.text.trim() === "") return world;
      const sent: TrialReport = {
        id: "n" + seq,
        part: command.part,
        text: command.text.trim(),
        sentAt: JUST_NOW,
        keepTrying: command.keepTrying,
        about: command.about,
        state: { kind: "sent" },
      };
      const rest = world.reports.map((r) =>
        r.id === command.about ? { ...r, state: { kind: "stillNotWorking" } as const } : r,
      );
      const next = { ...world, reports: [sent, ...rest] };
      return command.keepTrying
        ? next
        : {
            ...next,
            stage: "building",
            sentBack: { part: command.part, note: sent.text, at: "just now" },
          };
    }
    case "worksSay":
      return world.works ? world : { ...world, works: { at: NOW } };
    case "worksUndo":
      return { ...world, works: null };
    case "fixWorks":
      return stateOf(world, command.report) === "fixed"
        ? setState(world, command.report, { kind: "worksNow", at: NOW })
        : world;
    case "fixWorksUndo":
      return stateOf(world, command.report) === "worksNow"
        ? setState(world, command.report, { kind: "fixed" })
        : world;
  }
}
