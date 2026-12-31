import { MockLanguageModelV4 } from 'ai/test';
import { expect } from 'vitest';
import { evolveBrief, snapshotOf, type BriefDocument, type BriefVersion } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { runCompletionCheck, type StartedCheck } from '../../../../supabase/functions/_shared/prd/check.ts';
import { prdRelayDeps, runPrdTurn } from '../../../../supabase/functions/_shared/prd/relay.ts';
import type { SettleDatabase } from '../../../../supabase/functions/_shared/write-routes.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { functionPost, stackFromEnv } from '../../harness/live-stack.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { creditProject } from '../../harness/prd-credit.ts';
import { openWithoutGithub } from '../../harness/prd-git.ts';
import { eventually } from '../../harness/screen.ts';
import { TEXT } from '../../../../src/components/discovery/a11y.ts';
import type { DiscoveryState } from '../../../../src/lib/discovery-stream.ts';
import { GIVEN } from '../../../../design/astra/src/givens.ts';
import { uploadFile, waitForFile } from '../req-032/_files.ts';
import { bearer, PASSWORD } from '../req-007/_match.ts';
import { hintRpc } from '../req-036/_tools.ts';
import { atTest } from './_bind.ts';
import type { DiscoverySut } from './_contract.ts';
import { AWAITED, awaiting } from './_pending.ts';
import { discoveryScreens, type DiscoveryPage } from './_screen.ts';
import { seedDiscoveryScreen } from './_screen-live.ts';

const withDiscovery = discoveryScreens();
const PDF_TEXT = 'The kitchen has 45 volunteers. Last month 38 volunteers booked a shift. Coordinators schedule Sunday shifts by phone.';

type Seed = Awaited<ReturnType<typeof seedDiscoveryScreen>>;
type World = { email(name: string): string };

const edit = (seed: Seed, state: DiscoveryState, text: string, sectionId = 'need') =>
  seed.post('discovery-brief', { ...seed.scope, action: 'edit', sectionId, text, baseRevision: state.brief.revision });
const finish = (seed: Seed, state: DiscoveryState) =>
  seed.post('discovery-brief', { ...seed.scope, action: 'finish', revision: state.brief.revision, acks: { reviewed: true, openGaps: true, data: true } });
const chat = (seed: Seed, state: DiscoveryState, message: string) =>
  seed.post('discovery-message', { ...seed.scope, mode: 'answer', userMessageId: crypto.randomUUID(), answers: [], message, expectedCharge: state.usage.nextReply });
const removeFile = (seed: Seed, fileId: string) => seed.post('discovery-file', { ...seed.scope, action: 'remove', fileId });
const addFile = async (seed: Seed, name: string) =>
  uploadFile(stackFromEnv(), await seed.freshBearer(), seed.scope.organizationId, seed.projectId, name, pdfFromText(`${name}. ${PDF_TEXT}`));

async function agreeKeyTopics(seed: Seed): Promise<DiscoveryState> {
  for (let round = 0; round < 6; round += 1) {
    const state = await seed.read();
    const open = state.brief.topics.find((topic) => topic.key && (topic.state.kind !== 'agreed' || topic.needsReview === true));
    if (!open) return state;
    const answer = open.state.kind === 'agreed' ? open.state.answer : 'Our operations lead decides this.';
    const answered = await edit(seed, state, answer, open.id);
    expect(answered.json, `the answer for ${open.title} is saved`).toMatchObject({ ok: true });
  }
  throw new Error('the key topics did not settle');
}

async function writable(seed: Seed, stage: string): Promise<void> {
  const closed = await seed.read();
  expect(closed.frozen ?? null, `${stage}: nothing is frozen`).toBeNull();
  expect(closed.confirmation?.revision, `${stage}: the brief is confirmed`).toBe(closed.brief.revision);
  for (const refused of [await chat(seed, closed, 'One more thing.'), await removeFile(seed, closed.files[0]!.id)]) {
    expect(refused.json.kind, `${stage}: a confirmed brief takes no chat or file change until an edit`).toBe('finished');
  }
  expect((await addFile(seed, `${stage}-refused.pdf`)).body.kind, `${stage}: a confirmed brief takes no new file`).toBe('finished');

  const edited = await edit(seed, closed, `The kitchens need one shared rota. Stage: ${stage}.`);
  expect(edited.json, `${stage}: an edit reopens the brief`).toMatchObject({ ok: true });
  const reply = await chat(seed, await seed.read(), 'Keep the open questions open for now. Our volunteers prefer short messages.');
  expect(reply.json, `${stage}: the chat answers`).toMatchObject({ ok: true });
  const added = await addFile(seed, `${stage}.pdf`);
  expect(added.body, `${stage}: a file is added`).toMatchObject({ ok: true });
  const [row] = await seed.sql`select id from public.discovery_files where project_id = ${seed.projectId}::uuid and name = ${`${stage}.pdf`}` as { id: string }[];
  await waitForFile(stackFromEnv(), seed.freshBearer, seed.projectId, row!.id);
  expect((await removeFile(seed, row!.id)).json, `${stage}: the file is removed`).toMatchObject({ ok: true });
  expect((await finish(seed, await agreeKeyTopics(seed))).json, `${stage}: the brief is confirmed again`).toMatchObject({ ok: true });
}

async function linkedVolunteer(seed: Seed, email: string): Promise<string> {
  const stack = stackFromEnv();
  const created = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, {
    method: 'POST', headers: { apikey: stack.serviceRoleKey, Authorization: `Bearer ${stack.serviceRoleKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  });
  const { id } = await created.json() as { id: string };
  expect(created.status, 'the volunteer account is made').toBe(200);
  await seed.sql`insert into public.accounts (id, account_type) values (${id}::uuid, 'volunteer')`;
  await seed.sql`insert into public.acknowledgments (account_id, kind, text_version, signer_name)
    values (${id}::uuid, 'platform_tos_and_promise', 'tos-1', 'Noa Barak')`;
  await seed.sql`insert into public.volunteer_profiles (account_id, github_handle, top_languages, repository_count, contribution_summary)
    values (${id}::uuid, ${`vol-${id.slice(0, 8)}`}, '{TypeScript}', 1, 'Two public activities')`;
  return id;
}

async function invite(sut: DiscoverySut, w: World, seed: Seed, tag: string) {
  const stack = stackFromEnv();
  const volunteerEmail = w.email(`${tag}-volunteer`);
  const volunteerId = await linkedVolunteer(seed, volunteerEmail);
  const adminEmail = w.email(`${tag}-admin`);
  await sut.provisionPlatformAdmin(adminEmail);
  await creditProject(stack, seed.sql, seed.projectId, 5_000_000n);
  const made = await functionPost(stack, 'match-volunteer', { projectId: seed.projectId, volunteerId, reason: 'pilot match by the founder' }, await bearer(stack, adminEmail));
  expect(made.status, JSON.stringify(made.json)).toBe(200);
  return {
    volunteerId,
    accept: async () => {
      const answered = await functionPost(stack, 'answer-match', { matchId: made.json.matchId, answer: 'accept', agreedTermsVersion: '1' }, await bearer(stack, volunteerEmail));
      expect(answered.status, JSON.stringify(answered.json)).toBe(200);
    },
    startPlan: () => seed.sql`select public.prd_open_begin(${volunteerId}::uuid, ${seed.scope.organizationId}::uuid, ${seed.projectId}::uuid)`,
    openPlan: () => openWithoutGithub(seed.sql, volunteerId, seed.scope.organizationId, seed.projectId),
  };
}

async function stored(seed: Seed): Promise<string> {
  const rows = await seed.sql`select jsonb_build_object(
    'briefs', (select jsonb_agg(to_jsonb(b) order by b.revision) from public.brief_revisions b where b.project_id = ${seed.projectId}::uuid),
    'confirmations', (select jsonb_agg(to_jsonb(c) order by c.revision) from public.discovery_confirmations c where c.project_id = ${seed.projectId}::uuid),
    'files', (select jsonb_agg(to_jsonb(f) order by f.id) from public.discovery_files f where f.project_id = ${seed.projectId}::uuid),
    'turns', (select count(*) from public.discovery_turns t where t.project_id = ${seed.projectId}::uuid))::text as stored` as { stored: string }[];
  return rows[0]!.stored;
}

async function planRevision(seed: Seed): Promise<number> {
  const rows = await seed.sql`select discovery_revision from public.prd_records where project_id = ${seed.projectId}::uuid` as { discovery_revision: string | number }[];
  return Number(rows[0]!.discovery_revision);
}

async function refusesEveryWrite(seed: Seed): Promise<void> {
  const state = await seed.read();
  const before = await stored(seed);
  const answers = {
    chat: await chat(seed, state, 'Please add one more thing.'),
    edit: await edit(seed, state, 'A later change.'),
    confirm: await finish(seed, state),
    'file removal': await removeFile(seed, state.files[0]!.id),
  };
  for (const [write, answer] of Object.entries(answers)) {
    expect([answer.status, answer.json.kind], `${write} is refused`).toEqual([409, 'discovery-frozen']);
  }
  const added = await addFile(seed, 'too-late.pdf');
  expect([added.status, added.body.kind], 'a file add is refused').toEqual([409, 'discovery-frozen']);
  expect(await stored(seed), 'no refused write changes the document').toBe(before);
  expect(await seed.read()).toEqual(state);
}

async function expectFrozen(screen: DiscoveryPage, revision: number, laterChanges: boolean): Promise<void> {
  await screen.frozen.ready();
  const notice = await screen.frozen.notice();
  expect(notice).toContain(TEXT.closed.title);
  expect(notice, 'the notice names the frozen revision').toContain(TEXT.closed.body(revision));
  expect(notice.includes(TEXT.closed.laterChanges(revision)), 'the notice says when later changes are left out').toBe(laterChanges);
  expect(await screen.document.text(), 'the document is the frozen revision').toContain(TEXT.revision(revision));
  expect(await screen.frozen.controls(), 'only the account and the plan can be opened').toEqual(['account-button', 'open-plan']);
  expect(await screen.composer.messageCount(), 'there is no message box').toBe(0);
  expect(await screen.files.addVisible(), 'there is no Add a file').toBe(false);
  const text = await screen.frozen.text();
  expect(text, 'the old messages stay readable').toContain(TEXT.closed.history);
  expect(text, 'the NGO never reads PRD').not.toMatch(/\bPRD\b/);
  const box = await screen.frozen.noticeBox();
  expect(box.x, 'the notice fits the screen').toBeGreaterThanOrEqual(0);
  expect(box.x + box.width, 'the notice fits the screen').toBeLessThanOrEqual(screen.width);
  if (screen.viewport === 'phone') expect(await screen.frozen.small(), 'every control is at least 44 px high').toEqual([]);
}

atTest(
  'AT-004.74',
  'the Discovery document freezes and the screen locks read-only when the volunteer starts PRD work, in the UI and at the API',
  { surface: 'ui', timeoutMs: { loop: 120_000, integration: 1_800_000 } },
  {
    loop: async (ctx) => {
      const given = GIVEN['plan-started'];
      for (const viewport of ['desktop', 'phone'] as const) {
        await withDiscovery(ctx, { scenario: 'plan-started', viewport }, async (screen) => {
          await expectFrozen(screen, given.revision, true);
          await screen.frozen.openPlan();
          await eventually('the button opens the detailed plan', () => screen.url(), (url) => url.includes('prd-workspace'));
        });
      }
      await withDiscovery(ctx, { scenario: 'plan-starting', viewport: 'desktop' }, async (screen) => {
        await screen.review.back();
        await eventually('the open chat takes messages', () => screen.composer.formCount(), (count) => count === 1);
        await screen.composer.fill('One more thing.');
        await screen.composer.press();
        await expectFrozen(screen, given.revision, true);
      });
      await withDiscovery(ctx, { scenario: 'plan-starting', viewport: 'phone' }, async (screen) => {
        await screen.review.ready();
        await screen.review.edit(TEXT.review.need);
        await screen.review.fill(TEXT.review.need, 'A later change.');
        await screen.review.save(TEXT.review.need);
        await expectFrozen(screen, given.revision, true);
      });
    },
    integration: async (ctx) => {
      const { w, sut } = await ctx.open();
      const seed = await seedDiscoveryScreen(sut, w.email('stages'), 'confirmed-tier-1', { email: w.email('stages-vetting'), vetted: true });
      try {
        await writable(seed, 'scoped');
        const published = await seed.post('discovery-brief', { ...seed.scope, action: 'publish', revision: (await seed.read()).brief.revision });
        expect(published.json).toMatchObject({ ok: true });
        await writable(seed, 'published');
        const match = await invite(sut, w, seed, 'stages');
        await writable(seed, 'matched');
        await match.accept();
        await writable(seed, 'in-progress');

        const { brief: confirmed, files } = await seed.read();
        expect((await edit(seed, await seed.read(), 'A newer need that was never confirmed.')).json).toMatchObject({ ok: true });
        expect((await removeFile(seed, files[0]!.id)).json).toMatchObject({ ok: true });
        const newer = await seed.read();
        expect(newer.brief.revision).toBeGreaterThan(confirmed.revision);
        expect((await addFile(seed, 'in-flight.pdf')).body).toMatchObject({ ok: true });
        const spentBefore = await sut.spendRows(seed.scope.organizationId);
        const turn = await sut.reserveTurnAsOperator({ accountId: seed.ngo.accountId, organizationId: seed.scope.organizationId,
          projectId: seed.projectId, message: 'A message still in flight.', expectedCharge: newer.usage.nextReply === 'paid' ? 'paid' : 'free' });
        if (!turn.ok) throw new Error(turn.reason);
        expect(await sut.spendRows(seed.scope.organizationId), 'the open turn holds credit').not.toEqual(spentBefore);

        await match.openPlan();
        const [file] = await seed.sql`select status, failure_reason from public.discovery_files
          where project_id = ${seed.projectId}::uuid and name = 'in-flight.pdf'` as { status: string; failure_reason: string }[];
        expect(file, 'the file read ends as failed').toEqual({ status: 'failed',
          failure_reason: 'Your volunteer started the detailed plan before this file was read, so it is not in your brief.' });
        expect((await sut.turnRows(seed.projectId)).at(-1), 'the chat turn ends as failed').toMatchObject({ status: 'failed' });
        expect(await sut.spendRows(seed.scope.organizationId), 'the held credit is released').toEqual(spentBefore);

        const frozen = await seed.read();
        expect(await planRevision(seed)).toBe(confirmed.revision);
        expect(frozen.brief, 'the frozen document is the confirmed one').toEqual(confirmed);
        expect(frozen.files, 'the frozen document keeps the files it was confirmed with').toEqual(files);
        expect(frozen.frozen).toEqual({ laterChanges: true, planReady: true });
        const home = await seed.post('my-organizations', {});
        const [organization] = home.json.organizations as { projects: { id: string }[] }[];
        expect(organization!.projects.find((row) => row.id === seed.projectId), 'the home does not ask the NGO to continue the chat')
          .toMatchObject({ stage: 'matched', match: { work: 'writing', waiting: 0 } });
        await refusesEveryWrite(seed);
        await seed.sql`select public.restore_project_file(
          (select id from public.accounts where account_type = 'platform_admin' limit 1),
          (select id from public.discovery_files where project_id = ${seed.projectId}::uuid and name = 'scoped.pdf'))`;
        expect((await seed.read()).files, 'a file restored later does not join the frozen document').toEqual(files);
      } finally {
        await seed.sql.close();
      }

      await withDiscovery(ctx, { scenario: 'confirmed-tier-1', viewport: 'desktop' }, async (screen) => {
        const backend = screen.backend!;
        const match = await invite(sut, w, backend, 'chat');
        await match.accept();
        const { revision } = (await backend.read()).brief;
        await screen.status.seeBrief();
        await screen.review.edit(TEXT.review.need);
        await screen.review.fill(TEXT.review.need, 'A change the volunteer never saw confirmed.');
        await screen.review.save(TEXT.review.need);
        await eventually('the edit reopens the brief', () => backend.read(), (state) => state.confirmation === null);
        await screen.review.back();
        await screen.reloadAndLoadState();
        await eventually('the chat takes messages again', () => screen.composer.formCount(), (count) => count === 1, 20_000);
        await screen.composer.fill('One more thing.');
        await match.openPlan();
        await screen.composer.press();
        expect(await planRevision(backend)).toBe(revision);
        await expectFrozen(screen, revision, true);
        await screen.reload();
        await expectFrozen(screen, revision, true);
      });

      await withDiscovery(ctx, { scenario: 'confirmed-tier-1', viewport: 'phone' }, async (screen) => {
        const backend = screen.backend!;
        const match = await invite(sut, w, backend, 'edit');
        await match.accept();
        await screen.status.seeBrief();
        await screen.review.edit(TEXT.review.need);
        await screen.review.fill(TEXT.review.need, 'A change after the plan started.');
        await match.startPlan();
        await screen.review.save(TEXT.review.need);
        await screen.frozen.ready();
        expect(await screen.frozen.notice(), 'the notice says the plan is being set up').toContain(TEXT.closed.planPending);
        expect(await screen.frozen.controls(), 'the plan cannot be opened yet').toEqual(['account-button']);
        await match.openPlan();
        await screen.reload();
        await expectFrozen(screen, await planRevision(backend), false);
      });
    },
    drill: awaiting(AWAITED.discoverySurface),
  },
);

const PRD_MODEL = 'gpt-6-luna';
const MODEL_USAGE = {
  inputTokens: { total: 11, noCache: 11, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 7, text: 7, reasoning: 0 },
};

function promptText({ prompt }: MockLanguageModelV4['doStreamCalls'][number]): string {
  return prompt.flatMap((message) => typeof message.content === 'string'
    ? [message.content]
    : message.content.flatMap((part) => part.type === 'text' ? [part.text] : [])).join('\n');
}

async function whatTheModelsReceive(
  rpc: SettleDatabase,
  projectId: string,
  reserveChat: () => Promise<string>,
  reserveCheck: () => Promise<StartedCheck>,
): Promise<Record<'PRD chat' | 'completion check', string>> {
  const writer = new MockLanguageModelV4({
    doStream: async () => ({
      stream: new ReadableStream({
        start(controller) {
          controller.enqueue({ type: 'stream-start', warnings: [] });
          controller.enqueue({ type: 'text-start', id: 'text' });
          controller.enqueue({ type: 'text-delta', id: 'text', delta: 'I read the document.' });
          controller.enqueue({ type: 'text-end', id: 'text' });
          controller.enqueue({ type: 'finish', usage: MODEL_USAGE, finishReason: { unified: 'stop', raw: undefined } });
          controller.close();
        },
      }),
    }),
  });
  const scorer = new MockLanguageModelV4({
    doGenerate: async () => ({
      content: [{ type: 'text', text: JSON.stringify({ score: 90, coverageText: 'Covered.', gaps: [] }) }],
      finishReason: { unified: 'stop', raw: undefined },
      usage: MODEL_USAGE,
      warnings: [],
    }),
  });
  const deps = (model: MockLanguageModelV4) => prdRelayDeps({
    rpc,
    model,
    fetch: async () => { throw new Error('this test reaches no outside service'); },
    env: { PRD_MODEL_BASE_URL: 'https://model.example/v1', PRD_MODEL, PRD_MODEL_API_KEY: 'offline' },
  });

  const chatTurn = await reserveChat();
  const reply = await runPrdTurn(deps(writer), projectId, 'main', chatTurn, { emit: () => {}, closed: () => false });
  expect(reply.failure, 'the PRD chat answers').toBeNull();
  expect(writer.doStreamCalls, 'the PRD chat asks the model once').toHaveLength(1);

  const started = await reserveCheck();
  const check = await runCompletionCheck(deps(scorer), projectId, started);
  expect(check.failure, 'the completion check is recorded').toBeNull();
  expect(scorer.doGenerateCalls, 'the completion check asks the model once').toHaveLength(1);

  return { 'PRD chat': promptText(writer.doStreamCalls[0]!), 'completion check': promptText(scorer.doGenerateCalls[0]!) };
}

const CONFIRMED = {
  need: 'Three kitchens need one shared volunteer rota.',
  usersToday: 'Coordinators keep a paper list in each kitchen.',
  successMeasure: 'No shift is left empty for a month.',
  answers: {
    priority: 'Cut the hours spent on the phone.',
    info: 'Keep a first name and a phone number.',
    owner: 'Dana in operations looks after it.',
    booking: 'Volunteers pick their own shifts.',
    measure: 'Ninety minutes of scheduling a week.',
  },
  dataHandling: 'The rota stores volunteer phone numbers.',
  constraint: 'The rota must work on a shared kitchen tablet.',
};

function confirmedBrief(): BriefVersion {
  let brief = testOpening(CONFIRMED.need);
  for (const command of [
    ...Object.entries(CONFIRMED.answers).map(([sectionId, text]) => ({ kind: 'edit' as const, sectionId, text })),
    { kind: 'ask-topic' as const, topicId: 'rules' },
  ]) {
    const next = evolveBrief(brief, command);
    if (next.kind !== 'changed') throw new Error(`the brief did not take ${JSON.stringify(command)}`);
    brief = next.brief;
  }
  return { ...brief, document: {
    ...brief.document,
    usersToday: { text: CONFIRMED.usersToday, source: { kind: 'intake' } },
    successMeasure: { text: CONFIRMED.successMeasure, source: { kind: 'intake' } },
    dataTier: { tier: 1, kinds: ['ordinary-pii'], reason: CONFIRMED.dataHandling, responsibility: 'ngo' },
    fit: { verdict: 'fits', reason: CONFIRMED.constraint },
  } };
}

function expectBrief(received: Record<'PRD chat' | 'completion check', string>, brief: DiscoveryState['brief']): void {
  const { dataTier, fit, usersToday, successMeasure } = brief;
  if (!dataTier || !fit || !usersToday || !successMeasure) throw new Error('the confirmed brief is not complete');
  const texts = { need: brief.need.text, 'users today': usersToday.text, 'success measure': successMeasure.text, constraint: fit.reason };
  const lines: Record<string, string[]> = {
    'data handling': [`tier ${dataTier.tier}`, 'ordinary-pii', dataTier.reason],
  };
  for (const { title, state } of brief.topics) {
    if (state.kind === 'agreed') lines[`answer for ${title}`] = [title, state.answer];
  }
  for (const [reader, text] of Object.entries(received)) {
    for (const [field, value] of Object.entries(texts)) expect(text, `the ${reader} receives the confirmed ${field}`).toContain(value);
    for (const [fact, parts] of Object.entries(lines)) {
      expect(text.split('\n').some((line) => parts.every((part) => line.includes(part))), `the ${reader} receives the confirmed ${fact}`).toBe(true);
    }
  }
  const open = brief.topics.filter((topic) => topic.state.kind !== 'agreed');
  expect(open.length, 'the confirmed brief keeps an open question').toBeGreaterThan(0);
  for (const { id, title } of open) {
    expect(received['PRD chat'], `the PRD chat receives the open topic ${title}`).toContain(title);
    expect(received['completion check'], `the completion check receives the open question for ${title}`)
      .toContain(brief.questions.find((question) => question.topicId === id)!.text);
  }
}

function memoryDatabase(document: BriefDocument, chatTurn: string): SettleDatabase {
  const chatId = crypto.randomUUID();
  const answers: Record<string, unknown> = {
    prd_turn_open: { chatId, turn: {
      id: chatTurn, kind: 'reply', state: 'admitted', ageSeconds: 1, parts: [{ type: 'text', text: 'Start the plan.' }],
      modelRequests: 0, reservationMicros: 50_000, spentMicros: 0, messageId: null, question: null, sections: [], brief: document,
    } },
    prd_check_source: {
      state: 'admitted', recorded: null, chatId, revision: 1, threshold: 85, thresholdText: '85', discovery: document,
      sections: [{ key: 'booking', title: 'Who books shifts', document: { statements: [], decisions: [] } }],
    },
    prd_turn_claim: true,
    prd_turn_settings_record: {},
    prd_grant_issue: crypto.randomUUID(),
    prd_grant_tools: [],
    prd_chat_transcript: [],
    prd_turn_ingest: { providerMicros: 1, feeMicros: 0 },
    prd_append_message: {},
    prd_check_record: {},
  };
  return async (name) => {
    if (name === 'commit_prepare') return { ok: false, message: 'nothing is staged', details: 'nothing-staged' };
    if (!Object.hasOwn(answers, name)) return { ok: false, message: `unexpected ${name}` };
    return { ok: true, value: answers[name] };
  };
}

atTest(
  'AT-004.52',
  'the confirmed Discovery document is the PRD source and the scorer reference',
  { timeoutMs: { integration: 600_000 } },
  {
    loop: async ({ open }) => {
      await open();
      const chatTurn = crypto.randomUUID();
      const brief = confirmedBrief();
      const received = await whatTheModelsReceive(
        memoryDatabase(brief.document, chatTurn),
        crypto.randomUUID(),
        async () => chatTurn,
        async () => ({ turnId: crypto.randomUUID(), sectionKey: '', priorState: 'ready', priorChanged: null }),
      );
      const confirmed = snapshotOf(brief);
      expect(confirmed.topics.filter((topic) => topic.state.kind === 'agreed')).toHaveLength(Object.keys(CONFIRMED.answers).length);
      expectBrief(received, confirmed);
    },
    integration: async (ctx) => {
      const { w, sut } = await ctx.open();
      const firstNeed = 'Harbor Community Kitchen runs three kitchens with 45 volunteers.';
      const confirmedNeed = 'The coordinators need one rota that all three kitchens can read.';
      const unconfirmedNeed = 'The drivers need a delivery map for each morning.';
      const confirmedBooking = 'Shift leads fill each shift by name.';
      const unconfirmedBooking = 'A lottery fills each shift.';
      const seed = await seedDiscoveryScreen(sut, w.email('source'), 'confirmed-tier-1', { email: w.email('source-vetting'), vetted: true });
      try {
        const first = await seed.read();
        expect(first.confirmation?.revision, 'the first brief is confirmed').toBe(first.brief.revision);
        expect(first.brief.need.text, 'the first confirmed need').toContain(firstNeed);

        const firstBooking = first.brief.topics.find((topic) => topic.id === 'booking')!.state;
        if (firstBooking.kind !== 'agreed') throw new Error('the first brief has no booking answer');

        expect((await edit(seed, first, confirmedNeed)).json, 'the need changes').toMatchObject({ ok: true });
        expect((await edit(seed, await seed.read(), confirmedBooking, 'booking')).json, 'the booking answer changes').toMatchObject({ ok: true });
        expect((await finish(seed, await agreeKeyTopics(seed))).json, 'the brief is confirmed again').toMatchObject({ ok: true });
        const second = await seed.read();
        expect(second.confirmation?.revision, 'the second brief is confirmed').toBe(second.brief.revision);
        expect(second.brief.revision).toBeGreaterThan(first.brief.revision);

        const match = await invite(sut, w, seed, 'source');
        await match.accept();
        expect((await edit(seed, await seed.read(), unconfirmedNeed)).json, 'a later need is saved').toMatchObject({ ok: true });
        expect((await edit(seed, await seed.read(), unconfirmedBooking, 'booking')).json, 'a later booking answer is saved').toMatchObject({ ok: true });
        await match.openPlan();
        expect(await planRevision(seed), 'the plan starts from the second confirmed brief').toBe(second.brief.revision);

        const rpc = hintRpc(stackFromEnv());
        const reserve = async (intent: Record<string, unknown>) => {
          const [plan] = await seed.sql`select current_revision from public.prd_records where project_id = ${seed.projectId}::uuid` as { current_revision: string | number }[];
          const requestId = crypto.randomUUID();
          const reserved = await rpc('prd_turn_reserve', {
            p_actor: match.volunteerId, p_project: seed.projectId, p_chat_key: 'main', p_request_id: requestId,
            p_base_revision: Number(plan!.current_revision), p_intent: intent, p_body_hash: requestId, p_model: PRD_MODEL,
          });
          if (!reserved.ok) throw new Error(`the ${String(intent.kind)} turn is refused: ${reserved.message}`);
          return reserved.value as { turnId: string; check?: StartedCheck };
        };
        const received = await whatTheModelsReceive(
          rpc,
          seed.projectId,
          async () => (await reserve({ kind: 'text', text: 'Start the plan.' })).turnId,
          async () => {
            const { check } = await reserve({ kind: 'close-check' });
            if (!check) throw new Error('the close did not start a completion check');
            return check;
          },
        );
        expect(second.brief.topics.find((topic) => topic.id === 'booking')?.state).toMatchObject({ kind: 'agreed', answer: confirmedBooking });
        expectBrief(received, second.brief);
        for (const [reader, text] of Object.entries(received)) {
          for (const older of [firstNeed, firstBooking.answer]) expect(text, `the ${reader} does not receive the older confirmed brief`).not.toContain(older);
          for (const later of [unconfirmedNeed, unconfirmedBooking]) expect(text, `the ${reader} does not receive the unconfirmed change`).not.toContain(later);
        }
      } finally {
        await seed.sql.close();
      }
    },
    drill: awaiting(AWAITED.prdAuthoring),
  },
);
