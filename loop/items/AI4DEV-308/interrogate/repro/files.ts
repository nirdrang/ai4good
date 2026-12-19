import { randomUUID } from "node:crypto";
import { stackFromLocalStatus } from "../../../../../tests/at/harness/local-stack.ts";
import { sqlClient } from "../../../../../tests/at/harness/live-stack.ts";
import { createLiveAdapter } from "../../../../../tests/at/suites/req-003/_live.ts";
import { seedCast, seedProject } from "../../../../../tests/at/suites/req-010/_page-seed.ts";

const root = new URL("../../../../../", import.meta.url).pathname;
const stack = stackFromLocalStatus(root);
const adapter = await createLiveAdapter({ stack });
const sql = sqlClient(stack);
const idOf = (seeded: unknown) =>
  typeof seeded === "string" ? seeded : (seeded as { projectId: string }).projectId;
const files = async (id: string) =>
  Number((await sql`select count(*)::int as n from public.discovery_files where project_id = ${id}::uuid`)[0].n);
try {
  const run = randomUUID().slice(0, 8);
  const cast = await seedCast(stack, adapter.sut.needs, (label) => `r308f-${label}-${run}@example.test`);
  const first = idOf(await seedProject(stack, cast, { who: "ngo-admin", stage: "prd", waiting: true }));
  console.log(`first seeded project files: ${await files(first)}`);
  const second = idOf(await seedProject(stack, cast, { who: "ngo-admin", stage: "design", waiting: false }));
  console.log(`second seeded project files: ${await files(second)}`);
  console.log(`first seeded project files now: ${await files(first)}`);
} finally {
  await sql.close();
  await adapter.teardown();
}
