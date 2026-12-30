import { randomUUID } from "node:crypto";
import { writeFileSync } from "node:fs";
import { stackFromLocalStatus } from "../../../../../tests/at/harness/local-stack.ts";
import { authPost, sqlClient } from "../../../../../tests/at/harness/live-stack.ts";
import { createLiveAdapter } from "../../../../../tests/at/suites/req-003/_live.ts";
import { PASSWORD, seedCast, seedProject } from "../../../../../tests/at/suites/req-010/_page-seed.ts";

const root = new URL("../../../../../", import.meta.url).pathname;
const stack = stackFromLocalStatus(root);
const adapter = await createLiveAdapter({ stack });
const sql = sqlClient(stack);
const idOf = (seeded: unknown) =>
  typeof seeded === "string" ? seeded : (seeded as { projectId: string }).projectId;
try {
  const run = randomUUID().slice(0, 8);
  const cast = await seedCast(stack, adapter.sut.needs, (label) => `r308-${label}-${run}@example.test`);
  const prd = idOf(await seedProject(stack, cast, { who: "ngo-admin", stage: "prd", waiting: true }));
  const design = idOf(await seedProject(stack, cast, { who: "ngo-admin", stage: "design", waiting: false }));
  const quiet = idOf(await seedProject(stack, cast, { who: "ngo-admin", stage: "prd", waiting: false }));
  await sql`update public.projects set name = 'Second Closed Project' where id = ${design}::uuid`;
  const sessions: Record<string, unknown> = {};
  for (const who of ["ngo-admin", "volunteer", "unassigned-volunteer", "other-ngo-admin", "platform-admin", "no-role"] as const) {
    const login = await authPost(stack, "/auth/v1/token?grant_type=password", { email: cast[who].email, password: PASSWORD });
    if (typeof login.json.access_token !== "string") throw new Error(`login ${who}: ${login.status}`);
    sessions[who] = login.json;
  }
  const out = {
    apiUrl: stack.apiUrl,
    anonKey: stack.anonKey,
    org: cast.organizationId,
    prd,
    design,
    quiet,
    password: PASSWORD,
    accounts: Object.fromEntries(Object.entries(cast).filter(([k]) => k !== "organizationId")),
    sessions,
  };
  writeFileSync(new URL("./seed.json", import.meta.url), JSON.stringify(out, null, 2));
  console.log(`seeded org ${cast.organizationId}: prd ${prd}, design ${design}, quiet ${quiet}`);
} finally {
  await sql.close();
  await adapter.teardown();
}
