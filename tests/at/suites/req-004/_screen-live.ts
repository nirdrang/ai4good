import { authPost, functionPost, stackFromEnv } from '../../harness/live-stack.ts';
import { seedFileProject } from '../req-032/_files.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { snapshotOf, type BriefVersion } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { persistedParts, replyTail, type ScreenUsage } from '../../../../supabase/functions/_shared/discovery-reply.ts';
import { GIVEN, SAMPLE_ACCOUNT, SAMPLE_PROJECT, type ScreenScenario } from '../../../../design/astra/src/givens.ts';
import type { DiscoverySut } from './_contract.ts';
import { dailyGrantFor, discoveryTier } from '../../../../supabase/functions/_shared/discovery-allowance.ts';
import type { DiscoveryState } from '../../../../src/lib/discovery-stream.ts';

export async function seedDiscoveryScreen(sut: DiscoverySut, email: string, scenario: ScreenScenario, admin: { email: string; vetted: boolean }, storedOpening = false) {
  const stack = stackFromEnv();
  const given = GIVEN['finish-open'];
  const first = scenario.startsWith('first-reply') || scenario.startsWith('three-files');
  const confirmed = scenario.startsWith('confirmed');
  const finish = scenario.startsWith('finish') || confirmed;
  const version: BriefVersion = testOpening(finish ? given.need : 'We coordinate 45 volunteers across three kitchens. Scheduling takes four hours each week.');
  const doc = version.document;
  doc.topics.measure!.importance = 'suggested';
  doc.topics.rules!.importance = finish ? 'needed' : 'suggested';
  doc.topics.info!.importance = finish ? 'needed' : 'later';
  doc.topics.rules!.why = given.open[0].why;
  doc.dependsOn.measure = ['priority'];
  if (finish && !confirmed) {
    const measure = doc.topics.measure!;
    const suggested = given.open.find((item) => item.title === measure.title)!.suggested;
    measure.suggestion = suggested;
    measure.definition.options[0] = { ...measure.definition.options[0]!, label: suggested, answer: suggested };
  }
  const storedQuestion = (id: string, askedInRound: number) => {
    const topic = doc.topics[id]!;
    return { topicId: id, text: topic.definition.text, reason: topic.why, options: topic.definition.options,
      suggestedId: topic.definition.suggestedId, importance: topic.importance, recommendation: topic.definition.recommendation,
      uncertaintyHelp: topic.definition.uncertaintyHelp, askedInRound };
  };
  if (!first) {
    version.revision = finish ? 6 : 4;
    for (const [id, round] of [['priority', 2], ['booking', 3], ...(finish ? [['owner', 4], ['info', 5]] as const : [])] as const) {
      const topic = doc.topics[id]!;
      topic.state = { kind: 'agreed', answer: topic.suggestion!, source: { kind: 'chat', round }, answerMessageId: `seed-${id}` };
    }
    doc.topics.measure!.state = { kind: 'not-sure', questionId: 'measure', help: doc.topics.measure!.definition.uncertaintyHelp };
    for (const id of ['priority', 'booking', 'measure', 'owner', 'info', 'rules']) {
      if (!finish && id === 'rules') continue;
      doc.questions[id] = storedQuestion(id, id === 'priority' ? 1 : id === 'booking' ? 2 : id === 'measure' ? 3 : 4);
      if (!doc.questionOrder.includes(id)) doc.questionOrder.push(id);
    }
  }
  if (storedOpening) {
    const { definition } = doc.topics.priority!;
    definition.options = [...definition.options, { ...definition.options[0]!, id: 'easier-shift-swaps', label: 'Easier shift swaps', answer: 'Easier shift swaps' }];
    for (const id of ['priority', 'booking']) {
      doc.questions[id] = storedQuestion(id, 1);
      doc.questionOrder.push(id);
    }
  }
  if (finish) {
    doc.usersToday = { text: given.users, source: { kind: 'intake' } };
    const tier = scenario === 'finish-tier-0' ? 0 : scenario.endsWith('2') ? 2 : 1;
    doc.dataTier = { tier, kinds: [(['none', 'ordinary-pii', 'special-category'] as const)[tier]], reason: 'Volunteer contact information.', responsibility: 'ngo' };
    doc.fit = { verdict: 'fits', reason: 'The need fits a small volunteer scheduling tool.' };
    doc.causeLabels = ['food security'];
    if (confirmed) {
      const data = scenario === 'confirmed-tier-2' ? GIVEN['confirmed-tier-2'] : GIVEN['confirmed-tier-1'];
      doc.successMeasure = { text: data.success, source: { kind: 'chat', round: data.successRound } };
      doc.topics.measure!.state = { kind: 'agreed', answer: data.success, source: { kind: 'chat', round: 4 }, answerMessageId: null };
      doc.topics.owner!.state = { kind: 'agreed', answer: data.agreed[2].answer, source: { kind: 'chat', round: 5 }, answerMessageId: null };
      doc.causeLabels = [...data.labels];
      for (const [index, id] of ['info', 'rules'].entries()) {
        doc.topics[id]!.why = data.open[index]!.why;
        doc.topics[id]!.suggestion = null;
        doc.topics[id]!.importance = data.open[index]!.importance;
        doc.questions[id]!.importance = data.open[index]!.importance;
        doc.questions[id]!.reason = data.open[index]!.why;
      }
    }
  }
  const seed = await seedFileProject(stack, sut, email, { brief: first && !storedOpening ? null : version, title: 'Volunteer scheduling',
    description: doc.need.text });
  const scope = { organizationId: seed.ngo.organizationId, projectId: seed.projectId };
  try {
    await seed.sql`update auth.users set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || ${JSON.stringify({ full_name: SAMPLE_ACCOUNT.name })}::text::jsonb
      where id = ${seed.ngo.accountId}::uuid`;
    await seed.sql`update public.organizations set name = ${SAMPLE_PROJECT.organizationName} where id = ${scope.organizationId}::uuid`;
    const named = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: 'correct horse battery staple' });
    if (typeof named.json.access_token !== 'string') throw new Error('The screen seed could not sign in with the account name.');
    const vet = async () => sut.vetOrganizationAsAdmin(await sut.provisionPlatformAdmin(admin.email), scope.organizationId);
    if (admin.vetted) await vet();
    if (scenario === 'three-files-funded') await sut.setProjectFundingAsOperator(seed.projectId, { fundedAt: new Date().toISOString(), fuelMicros: 0 });
    if (finish || scenario.includes('three-files')) {
      const files = finish ? (confirmed ? GIVEN['confirmed-tier-2'].files : given.files) : GIVEN['first-reply-three-files'].files.map((name) => ({ name, facts: ['Volunteer scheduling source material.'] }));
      for (const file of files) {
        const id = crypto.randomUUID();
        await seed.sql`insert into public.discovery_files(id, project_id, name, media_type, size_bytes, content_hash, status, facts_count,
          total_parts, completed_parts, created_by, digest) values (${id}::uuid, ${seed.projectId}::uuid, ${file.name}, 'application/pdf', 100,
          ${id.replaceAll('-', '').repeat(2)}, 'read', ${file.facts.length}, 1, 1, ${seed.ngo.accountId}::uuid, ${JSON.stringify({ facts: file.facts.map((text) => ({ sectionId: 'need', text })), questions: [] })}::text::jsonb)`;
      }
    }
    if (!first || storedOpening) {
      const usage = { inputTokens: 100, outputTokens: 20 };
      const turns = [
        { message: 'From your intake', reply: 'Discovery has started.', usage },
        ...(first ? [] : [
          { message: 'Less coordination time', reply: 'Main priority saved.', usage },
          { message: 'Volunteers book themselves', reply: 'Booking answer saved.', usage },
          { message: "I'm not sure", reply: 'You can ask the people who schedule shifts how long last week took.', usage },
        ]),
        ...(finish ? [{ message: 'Name and phone only', reply: 'Information answer saved.', usage }] : []),
      ];
      await sut.seedTurnsAsOperator(seed.projectId, turns);
      const grant = dailyGrantFor(discoveryTier(admin.vetted));
      await sut.writeSpendRowAsOperator({ organizationId: scope.organizationId, utcDay: new Date().toISOString().slice(0, 10), spent: scenario === 'daily-empty' ? grant : first ? 0 : 7, granted: grant });
      await seed.sql.begin(async (tx) => {
        await tx`alter table public.discovery_turns disable trigger discovery_turns_immutable`;
        await tx`update public.discovery_turns set user_message_id = case seq when 2 then 'seed-priority' when 3 then 'seed-booking' else 'seed-' || seq end,
          base_revision = ${version.revision} where project_id = ${seed.projectId}::uuid`;
        if (!confirmed) {
          const asked = snapshotOf(version).questions.filter((question) => doc.topics[question.topicId]?.state.kind !== 'agreed');
          const tail = replyTail({ filed: [], charge: { kind: 'free' }, questions: asked, ready: null, brief: snapshotOf(version), usage: null as unknown as ScreenUsage });
          await tx`update public.discovery_turns set assistant_ui = ${JSON.stringify({ id: `seed-reply-${turns.length}`, role: 'assistant', parts: persistedParts(turns.at(-1)!.reply, tail) })}::text::jsonb
            where project_id = ${seed.projectId}::uuid and seq = (select max(seq) from public.discovery_turns where project_id = ${seed.projectId}::uuid)`;
        }
        await tx`alter table public.discovery_turns enable trigger discovery_turns_immutable`;
      });
    }
    if (confirmed) {
      const answer = await functionPost(stack, 'discovery-brief', { ...scope, action: 'finish', revision: version.revision,
        acks: { reviewed: true, openGaps: true, data: true } }, seed.bearer);
      if (answer.json.ok !== true) throw new Error(`seeding confirmation: ${answer.status} ${JSON.stringify(answer.json)}`);
    }
    const cutoff = (await sut.turnRows(seed.projectId)).length;
    let bearer = seed.bearer;
    async function post(name: string, body: Record<string, unknown>) {
      const claims = JSON.parse(Buffer.from(bearer.split('.')[1]!, 'base64url').toString('utf8')) as { exp: number };
      if (claims.exp * 1000 < Date.now() + 10_000) {
        const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: 'correct horse battery staple' });
        if (typeof login.json.access_token !== 'string') throw new Error('The screen evidence reader could not renew its session.');
        bearer = login.json.access_token;
      }
      return functionPost(stack, name, body, bearer);
    }
    async function read(): Promise<DiscoveryState> {
      const answer = await post('discovery-conversation', { projectId: seed.projectId });
      if (answer.json.state === undefined) throw new Error('The running discovery-conversation edge runtime has no screen state. It must load the updated files before the real route can run.');
      return answer.json.state as DiscoveryState;
    }
    async function modelCalls(): Promise<string[]> {
      const turns = await seed.sql`select 'chat-turn' as kind, opened_at as at from public.discovery_turns
        where project_id = ${seed.projectId}::uuid and seq > ${cutoff} and status = 'settled'` as { kind: string; at: Date }[];
      const parts = await seed.sql`select 'file-read' as kind, f.created_at as at from public.discovery_file_parts p
        join public.discovery_files f on f.id = p.file_id where f.project_id = ${seed.projectId}::uuid order by f.created_at, p.part_index` as { kind: string; at: Date }[];
      return [...turns, ...parts].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime()).map((row) => row.kind);
    }
    return { ...seed, authSession: named.json, email, scope, vet, read, post, modelCalls, snapshot: snapshotOf(version) };
  } catch (error) { await seed.sql.close(); throw error; }
}
