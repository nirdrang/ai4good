import { readFileSync } from "node:fs";
import { join } from "node:path";

type Look = {
  errors: string[];
  linked: boolean;
  pointed: boolean;
  requests: string[];
  repeatedHandles: string[];
};
type Row = {
  run: number;
  step: string;
  ms: number;
  modelMs: number;
  usd: number;
  requests: number;
  finished: boolean;
  rejected?: string[];
  preview?: Look;
  assembleMs: number;
  viteMs: number;
  vitePreview: Look;
};
type Claim = {
  preview: string;
  rightShifts: boolean;
  shifts: number;
  days: string[];
  lostHandles: string[] | null;
  placesGoDown: boolean;
  marked: boolean;
};
const rows = <T>(path: string): T[] =>
  readFileSync(path, "utf8")
    .trim()
    .split("\n")
    .map((line) => JSON.parse(line));
const middle = (list: number[]) => {
  const sorted = [...list].sort((a, b) => a - b);
  const half = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[half]! : (sorted[half - 1]! + sorted[half]!) / 2;
};
const spread = (list: number[], digits: number) =>
  `${middle(list).toFixed(digits)} (${Math.min(...list).toFixed(digits)} to ${Math.max(...list).toFixed(digits)})`;

for (const out of process.argv.slice(2)) {
  const all = rows<Row>(join(out, "results.jsonl"));
  console.log(`\n### ${out.split("/").at(-1)} effort\n`);
  console.log(
    "| Step | Count | Seconds | Cents | Model requests | Share of time in the model | Not finished | Check rejections | Preview errors |",
  );
  console.log("|---|---|---|---|---|---|---|---|---|");
  for (const step of [
    "first draft",
    "revision",
    "request with a drawing",
    "request in words only",
    "persona walk",
    "persona merge",
    "persona fix drawing",
  ]) {
    const some = all.filter((row) => row.step === step);
    if (some.length === 0) continue;
    const share =
      some.reduce((sum, row) => sum + row.modelMs, 0) / some.reduce((sum, row) => sum + row.ms, 0);
    console.log(
      `| ${step} | ${some.length} | ${spread(
        some.map((row) => row.ms / 1000),
        1,
      )} | ${spread(
        some.map((row) => row.usd * 100),
        3,
      )} | ${spread(
        some.map((row) => row.requests),
        0,
      )} | ${Math.round(share * 100)}% | ${some.filter((row) => !row.finished).length} | ${some.reduce((sum, row) => sum + (row.rejected?.length ?? 0), 0)} | ${some.filter((row) => row.preview?.errors.length).length} |`,
    );
  }
  const builds = all.filter((row) => row.step === "build");
  console.log(
    `| preview, our own assembly | ${builds.length} | ${spread(
      builds.map((row) => row.assembleMs / 1000),
      3,
    )} | 0 | 0 | | 0 | | |`,
  );
  console.log(
    `| preview, Vite | ${builds.length} | ${spread(
      builds.map((row) => row.viteMs / 1000),
      1,
    )} | 0 | 0 | | 0 | | ${builds.filter((row) => row.vitePreview.errors.length).length} |`,
  );

  const runs = [...new Set(all.map((row) => row.run))];
  const total = (steps: string[]) =>
    runs.map((run) =>
      all
        .filter((row) => row.run === run && steps.includes(row.step))
        .reduce((sum, row) => sum + row.usd * 100, 0),
    );
  console.log(
    `\n- One whole persona run (three walks, merge, drawings): ${spread(total(["persona walk", "persona merge", "persona fix drawing"]), 2)} cents, ${spread(
      all.filter((row) => row.step === "persona run, start to end").map((row) => row.ms / 1000),
      0,
    )} seconds.`,
  );
  console.log(
    `- Everything in one trial run: ${spread(total([...new Set(all.map((row) => row.step))].filter((step) => !step.startsWith("persona run") && step !== "build")), 2)} cents.`,
  );
  const previews = all.flatMap((row) => row.preview ?? []);
  console.log(
    `- Previews where a tap reached the second screen: ${previews.filter((row) => row.linked).length} of ${previews.length}; pointing answered with the right handle: ${previews.filter((row) => row.pointed).length}; tried to reach the network: ${previews.filter((row) => row.requests.length).length}; repeated handles on a screen: ${previews.filter((row) => row.repeatedHandles.length).length}.`,
  );
  const claims = rows<Claim>(join(out, "claims.jsonl"));
  const firsts = claims.filter((row) => row.preview.includes("1-first-draft"));
  console.log(
    `- First drafts: places left go down after a claim in ${firsts.filter((row) => row.placesGoDown).length} of ${firsts.length}; shift then marked as yours in ${firsts.filter((row) => row.marked).length}; exactly the 14 shifts of the next two weeks in ${firsts.filter((row) => row.rightShifts).length}.`,
  );
  const changed = claims.flatMap((row) => (row.lostHandles ? [row.lostHandles] : []));
  console.log(
    `- Changes after which a handle was no longer drawn: ${changed.filter((row) => row.length).length} of ${changed.length}.`,
  );
}
