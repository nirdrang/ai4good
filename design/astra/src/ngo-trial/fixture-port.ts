import type { TrialPort, TrialWorld } from "../../../../src/components/ngo-trial/port";
import { sampleTrial, TRIAL_STARTS, type TrialStart } from "./sample";
import { applyTrial } from "./world";

export function trialSelection(search = location.search): TrialStart | null {
  const start = new URLSearchParams(search).get("trial");
  return TRIAL_STARTS.find((s) => s === start) ?? null;
}

export function trialFixturePort(start: TrialStart): TrialPort {
  let world: TrialWorld = sampleTrial(start);
  let seq = 10;
  return {
    load: () => Promise.resolve(world),
    act: (command) => {
      seq += 1;
      world = applyTrial(world, command, seq);
      return Promise.resolve(world);
    },
  };
}
