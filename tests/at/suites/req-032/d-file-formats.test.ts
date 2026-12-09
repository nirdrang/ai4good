import { readFileSync } from 'node:fs';
import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { fileReport, type FileRow } from '../../../../supabase/functions/_shared/discovery-files.ts';
import type { NeedsSut } from '../req-003/_contract.ts';
import { seedFileProject, uploadFile, waitForFile } from './_files.ts';
import { FILE_FORMATS, fixtureUrl, type FormatFixture } from './fixtures/file-formats.ts';

const NEED = 'Coordinate volunteers across our community kitchens.';
const noStack = (id: string) => async () => { throw new AtPending(id, 'sut-missing', 'The loop tier has no stack to read files from.'); };

type Uploaded = { fixture: FormatFixture; row: FileRow };
type Seeded = { stack: Stack; bearer: () => Promise<string>; organizationId: string; projectId: string; files: Uploaded[] };

async function seedFormatFiles(email: string, sut: NeedsSut): Promise<Seeded> {
  const stack = stackFromEnv();
  const seed = await seedFileProject(stack, sut, email, { title: 'Kitchen volunteer rota', description: NEED, brief: testOpening(NEED) });
  try {
    await seed.sql`update public.projects set funded_at = clock_timestamp() where id = ${seed.projectId}::uuid`;
    const added = [];
    for (const fixture of FILE_FORMATS) {
      const name = `rota-${crypto.randomUUID().slice(0, 8)}.${fixture.file.split('.').pop()}`;
      const bytes = new Uint8Array(readFileSync(fixtureUrl(fixture)));
      const upload = await uploadFile(stack, seed.bearer, seed.ngo.organizationId, seed.projectId, name, bytes, fixture.mediaType);
      expect(upload, `${fixture.format}: ${JSON.stringify(upload)}`).toMatchObject({ status: 200, body: { ok: true } });
      added.push({ fixture, id: String((upload.body.file as { id: string }).id) });
    }
    const files: Uploaded[] = [];
    for (const { fixture, id } of added) files.push({ fixture, row: await waitForFile(stack, seed.freshBearer, seed.projectId, id) });
    return { stack, bearer: seed.freshBearer, organizationId: seed.ngo.organizationId, projectId: seed.projectId, files };
  } finally { await seed.sql.close(); }
}

async function ask(seed: Seeded, message: string): Promise<string> {
  const answer = await functionPost(seed.stack, 'discovery-message', {
    mode: 'answer', userMessageId: crypto.randomUUID(), answers: [], expectedCharge: 'free',
    organizationId: seed.organizationId, projectId: seed.projectId, message,
  }, await seed.bearer());
  expect(answer.json.ok, `the turn "${message}" was refused: ${JSON.stringify(answer.json)}`).toBe(true);
  return seed.files.reduce((text, file) => text.replace(fileReport(file.row), ''), String(answer.json.reply));
}

const derives = (fixture: FormatFixture, text: string) =>
  new RegExp(`${fixture.kitchen}[^\\n]{0,120}\\b${fixture.volunteers}\\b|\\b${fixture.volunteers}\\b[^\\n]{0,120}${fixture.kitchen}`, 'i').test(text);

const EVERY_FORMAT = Object.fromEntries(FILE_FORMATS.map((fixture) => [fixture.format, true]));

atTest('AT-032.12', 'reads derive content from a PDF, an image and a scanned PDF', { timeoutMs: { integration: 900_000 } }, {
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const seed = await seedFormatFiles(w.email('file-formats'), sut);
    const reply = await ask(seed, 'Before your next question, list every kitchen my files mention, one line per kitchen, giving on that line the kitchen name, its shift and how many volunteers it needs.');
    const derived = Object.fromEntries(seed.files.map(({ fixture }) => [fixture.format, derives(fixture, reply)]));
    expect(derived, `reply: ${reply}`).toEqual(EVERY_FORMAT);
  },
  default: noStack('AT-032.12'),
});

const VOLUNTEER_RULES = `Community kitchen volunteer rules, written by the kitchen coordinators.
Volunteers sign up for shifts on the paper sheet by the kitchen door. A coordinator copies the sheet into the rota each Friday.
A volunteer may work at most three shifts a week, so that everyone gets a fair turn.
A volunteer who cannot come must tell a coordinator a day before the shift.
New volunteers work their first two shifts beside an experienced volunteer.`;

type QuestionPart = { topicId?: string; text?: string; files?: { fileId: string; fileName: string }[] };

atTest('AT-032.08', 'file digests and citations in Discovery', { timeoutMs: { integration: 900_000 } }, {
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const seed = await seedFileProject(stack, sut, w.email('file-citation'), { title: 'Kitchen volunteer rota', description: NEED, brief: testOpening(NEED) });
    try {
      await seed.sql`update public.projects set funded_at = clock_timestamp() where id = ${seed.projectId}::uuid`;
      const name = `volunteer-rules-${crypto.randomUUID().slice(0, 8)}.pdf`;
      const upload = await uploadFile(stack, await seed.freshBearer(), seed.ngo.organizationId, seed.projectId, name, pdfFromText(VOLUNTEER_RULES));
      expect(upload, JSON.stringify(upload)).toMatchObject({ status: 200, body: { ok: true } });
      const row = await waitForFile(stack, seed.freshBearer, seed.projectId, String((upload.body.file as { id: string }).id));

      const briefs = await seed.sql`select document from public.brief_revisions
        where project_id = ${seed.projectId}::uuid order by revision desc limit 1` as { document: { fileFacts?: { sectionId: string; source: { fileId: string; fileName: string } }[] } }[];
      const facts = (briefs[0]?.document.fileFacts ?? []).filter((fact) => fact.source.fileId === row.id);
      expect(facts.map((fact) => fact.source.fileName), `the brief cites ${name}`).toContain(name);
      const informed = new Set(facts.map((fact) => fact.sectionId));

      const answer = await functionPost(stack, 'discovery-message', {
        mode: 'answer', userMessageId: crypto.randomUUID(), answers: [], expectedCharge: 'free',
        organizationId: seed.ngo.organizationId, projectId: seed.projectId, message: 'I added our volunteer rules. Let us settle the booking rules next.',
      }, await seed.freshBearer());
      expect(answer.json.ok, `the turn was refused: ${JSON.stringify(answer.json)}`).toBe(true);
      const turns = await seed.sql`select assistant_ui from public.discovery_turns
        where project_id = ${seed.projectId}::uuid order by seq desc limit 1` as { assistant_ui: { parts?: { type: string; data?: QuestionPart }[] } | null }[];
      const questions = (turns[0]?.assistant_ui?.parts ?? []).filter((part) => part.type === 'data-question').map((part) => part.data ?? {});
      const shown = `topics with facts from ${row.name}: ${[...informed].join(', ')}; questions: ${JSON.stringify(questions, null, 2)}`;
      const drawing = questions.filter((question) => informed.has(question.topicId ?? ''));
      expect(drawing.length, `no question is on a topic the file informs. ${shown}`).toBeGreaterThan(0);
      for (const question of drawing) {
        expect(question.files ?? [], `question ${question.topicId} does not cite ${row.name}. ${shown}`).toContainEqual({ fileId: row.id, fileName: row.name });
      }

      const removed = await functionPost(stack, 'discovery-file', { action: 'remove', organizationId: seed.ngo.organizationId, projectId: seed.projectId, fileId: row.id }, await seed.freshBearer());
      expect(removed, JSON.stringify(removed.json)).toMatchObject({ status: 200, json: { ok: true } });
      const after = await seed.sql`select document from public.brief_revisions
        where project_id = ${seed.projectId}::uuid order by revision desc limit 1` as { document: { fileFacts?: { source: { fileId: string } }[] } }[];
      expect((after[0]?.document.fileFacts ?? []).filter((fact) => fact.source.fileId === row.id), `the brief still cites the removed ${row.name}`).toEqual([]);
    } finally { await seed.sql.close(); }
  },
  default: noStack('AT-032.08'),
});
