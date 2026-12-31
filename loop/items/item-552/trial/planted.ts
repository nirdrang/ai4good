import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { log } from "./agent.ts";
import { assemble, type Files } from "./assemble.ts";
import { openBrowser, openPhone } from "./phone.ts";
import { PRD_FILES } from "./prd.ts";
import { PERSONAS, personaWalk } from "./steps.ts";

const [out, tries] = [process.argv[2]!, Number(process.argv[3] ?? 5)];
const screens = join(out, "run-1/repo/screens");
const good: Files = {
  ...PRD_FILES,
  ...Object.fromEntries(
    readdirSync(screens).map((name) => [
      `screens/${name}`,
      readFileSync(join(screens, name), "utf8"),
    ]),
  ),
};
const runtime = JSON.parse(readFileSync(join(out, "runtime.json"), "utf8"));

function plant(...changes: [string, string][]): Files {
  let text = good["screens/shift-details.tsx"]!;
  for (const [from, to] of changes) {
    if (!text.includes(from)) throw new Error(`Cannot plant the fault: "${from}" is not there.`);
    text = text.replace(from, to);
  }
  return { ...good, "screens/shift-details.tsx": text };
}

const FAULTS = {
  "claim button does nothing": plant(
    ["setClaimedShiftIds([...claimedShiftIds, shift.id]);", ""],
    ["setMyShiftIds([...myShiftIds, shift.id]);", ""],
  ),
  "details show no date and no place": plant(
    ["title={shift.date}", ""],
    ['<Text el="shift-place">Community Kitchen</Text>', ""],
  ),
  "claim button says Submit": plant(["Claim this shift", "Submit"]),
};

const browser = await openBrowser();
for (let run = 1; run <= tries; run += 1) {
  for (const [fault, files] of Object.entries(FAULTS)) {
    const html = await assemble(files, runtime);
    await Promise.all(
      PERSONAS.map(async (persona) => {
        const phone = await openPhone(browser, html);
        const walk = await personaWalk(phone, persona);
        await phone.page.close();
        const row = {
          run,
          fault,
          persona: persona.id,
          ms: Math.round(walk.ms),
          usd: walk.cost.usd,
          outcome: walk.outcome,
          problems: walk.problems,
        };
        log(join(out, "planted.jsonl"), row);
        console.log(
          JSON.stringify({
            run,
            fault,
            persona: persona.id,
            did: walk.outcome?.didTheJob,
            problems: walk.problems.map((one) => one.problem.slice(0, 160)),
          }),
        );
      }),
    );
  }
}
await browser.close();
