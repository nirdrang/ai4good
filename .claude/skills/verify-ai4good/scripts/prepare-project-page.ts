import { randomUUID } from 'node:crypto';
import { stackFromLocalStatus } from '../../../../tests/at/harness/local-stack.ts';
import { createLiveAdapter } from '../../../../tests/at/suites/req-003/_live.ts';
import { seedCast, seedProject } from '../../../../tests/at/suites/req-010/_page-seed.ts';
import { repoRoot } from './prepare-chat-page.ts';

const STAGES = ['looking', 'prd', 'design'] as const;
const stage = STAGES.find((item) => item === process.argv[2]);
if (stage === undefined) {
  console.error(`usage: bun prepare-project-page.ts <${STAGES.join('|')}>`);
  process.exit(2);
}

const stack = stackFromLocalStatus(repoRoot);
const adapter = await createLiveAdapter({ stack });
try {
  const run = randomUUID().slice(0, 8);
  const cast = await seedCast(stack, adapter.sut.needs, (label) => `${label}-${run}@example.test`);
  const { projectId, fileIds } = await seedProject(stack, cast, { who: 'ngo-admin', stage, waiting: true });
  console.log(JSON.stringify({
    path: `/projects/${cast.organizationId}/${projectId}`,
    fileIds: [...fileIds.values()],
    signIn: Object.fromEntries(
      (['ngo-admin', 'volunteer', 'other-ngo-admin', 'platform-admin'] as const).map((who) => [who, cast[who].email]),
    ),
    password: 'the PASSWORD constant in tests/at/suites/req-010/_page-seed.ts',
  }, null, 2));
} finally {
  await adapter.teardown();
}
