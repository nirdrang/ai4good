import { expect } from 'vitest';
import { TEXT } from '../../../../src/components/discovery/a11y.ts';
import type { DataTier } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { testOpening } from '../../harness/discovery-topic-plan.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { eventually } from '../../harness/screen.ts';
import { discoveryScreens, type DiscoveryPage } from '../req-004/_screen.ts';
import { atTest, AtPending } from './_bind.ts';
import { seedFileProject, uploadFile } from './_files.ts';

const withDiscovery = discoveryScreens();

const STATEMENTS = [
  'Add only sample, made-up or anonymized records. Do not add real records of the people you serve.',
  'After the tool is finished, your NGO connects the real data itself, in its own environment.',
  'If a file does contain real data, your NGO is responsible for that risk. ai4good does not check files for it.',
];
const AGREE = 'I understand and agree for our NGO.';
const VERSION = 'sample-data-files-v1';
const CLIENT_IP = '203.0.113.7';
const NEED = 'Coordinate volunteers and client visits across our community clinics.';

function pdf(name: string) {
  return { name, mimeType: 'application/pdf', base64: Buffer.from(pdfFromText(`Sample rota ${name}`)).toString('base64') };
}

async function addShownFile(screen: DiscoveryPage, name: string): Promise<void> {
  await screen.files.choose(pdf(name));
  await eventually('the chooser closes after the file is stored', () => screen.chooser.visible(), (open) => !open, 30_000);
  await eventually(`${name} is in Your files`, () => screen.files.has(name), (shown) => shown, 10_000);
}

async function expectAgreementBeforeFile(screen: DiscoveryPage): Promise<void> {
  await screen.review.back();
  await screen.files.openAdd();
  const text = await screen.chooser.text();
  for (const statement of STATEMENTS) expect(text, 'the panel states each condition').toContain(statement);
  expect(text, 'the panel says who sees the files').toContain(TEXT.sampleData);
  expect(await screen.chooser.ticked(AGREE), 'the box is not ticked for the NGO').toBe(false);
  expect(await screen.chooser.chooseDisabled(), 'Choose a file is off before the NGO agrees').toBe(true);
  await screen.files.choose(pdf('too-early.pdf'));
  expect(await screen.chooser.text(), 'a file given before the agreement is ignored').toBe(text);

  await screen.chooser.tick(AGREE);
  await eventually('agreeing turns Choose a file on', () => screen.chooser.chooseDisabled(), (disabled) => !disabled);
  await screen.files.choose({ name: 'rota.csv', mimeType: 'text/csv', base64: Buffer.from('name,shift').toString('base64') });
  await eventually('a refused file keeps the panel open', () => screen.chooser.text(), (value) => value.includes(TEXT.fileSpreadsheet), 30_000);
  expect(await screen.chooser.ticked(AGREE), 'a refusal keeps the tick').toBe(true);

  await addShownFile(screen, 'shift-notes.pdf');
  expect(await screen.files.has('too-early.pdf'), 'the early file was never added').toBe(false);
  await screen.files.openAdd();
  expect(await screen.chooser.checkboxCount(), 'the agreement is not asked again').toBe(0);
  expect(await screen.chooser.text()).not.toContain(STATEMENTS[0]);
  expect(await screen.chooser.chooseDisabled()).toBe(false);
}

function briefAtTier(dataTier: DataTier) {
  const brief = testOpening(NEED);
  brief.document.dataTier = dataTier;
  return { brief, title: 'Clinic visits', description: NEED };
}

atTest('AT-032.06', 'sample data disclosure and tier two acknowledgment', { surface: 'ui', timeoutMs: { loop: 180_000, integration: 600_000 } }, {
  loop: async (ctx) => {
    for (const viewport of ['desktop', 'phone'] as const) {
      await withDiscovery(ctx, { scenario: 'finish-tier-2', viewport }, expectAgreementBeforeFile);
      await withDiscovery(ctx, { scenario: 'finish-open', viewport }, async (screen) => {
        await screen.review.back();
        await screen.files.openAdd();
        const text = await screen.chooser.text();
        expect(text, 'Tier 1 shows the sample-data line').toContain(TEXT.sampleData);
        expect(text).not.toContain(STATEMENTS[0]);
        expect(await screen.chooser.checkboxCount(), 'Tier 1 has no agreement').toBe(0);
        await addShownFile(screen, 'shift-notes.pdf');
      });
    }
  },
  integration: async (ctx) => {
    const { w, sut } = await ctx.open();
    const stack = stackFromEnv();
    const seed = await seedFileProject(stack, sut, w.email('tier-2-files'),
      briefAtTier({ tier: 2, kinds: ['health'], reason: 'Client health records.', responsibility: 'ngo' }));
    try {
      const upload = (name: string, version?: string) => uploadFile(stack, seed.bearer, seed.ngo.organizationId, seed.projectId, name,
        pdfFromText(`Sample ${name}`), 'application/pdf', version === undefined ? undefined : { version, ip: CLIENT_IP });
      const stored = async () => ({
        files: (await seed.sql`select name from public.discovery_files where project_id = ${seed.projectId}::uuid order by created_at` as { name: string }[]).map((row) => row.name),
        objects: (await seed.sql`select name from storage.objects where bucket_id = 'discovery-files' and name like ${`${seed.projectId}/%`}` as unknown[]).length,
        agreements: (await seed.sql`select id from public.acknowledgments where project_id = ${seed.projectId}::uuid` as unknown[]).length,
      });

      for (const version of [undefined, 'sample-data-files-v0']) {
        expect(await upload('visits.pdf', version), `version ${version}`).toMatchObject({ status: 409, body: { ok: false, kind: 'sample-data-agreement-needed' } });
        expect(await stored(), 'a refused upload stores nothing').toEqual({ files: [], objects: 0, agreements: 0 });
      }

      const before = Date.now();
      const agreed = await upload('visits.pdf', VERSION);
      expect(agreed, JSON.stringify(agreed)).toMatchObject({ status: 200, body: { ok: true, file: { name: 'visits.pdf' } } });
      expect(await stored()).toEqual({ files: ['visits.pdf'], objects: 1, agreements: 1 });
      const [record] = await seed.sql`select a.account_id, a.kind, a.text_version, host(a.ip) as ip, a.acknowledged_at,
          a.signer_name, a.signer_title, a.authority_attestation,
          p.signer_name as signup_name, p.signer_title as signup_title, p.authority_attestation as signup_attestation
        from public.acknowledgments a
        join public.acknowledgments p on p.account_id = a.account_id and p.kind = 'platform_tos_and_promise'
        where a.project_id = ${seed.projectId}::uuid` as Record<string, string>[];
      expect(record).toMatchObject({ account_id: seed.ngo.accountId, kind: 'sample_data_files', text_version: VERSION, ip: CLIENT_IP });
      expect(record!.signer_name).toMatch(/\S/);
      expect([record!.signer_name, record!.signer_title, record!.authority_attestation])
        .toEqual([record!.signup_name, record!.signup_title, record!.signup_attestation]);
      expect(Math.abs(new Date(record!.acknowledged_at!).getTime() - before), 'the record holds the time of the upload').toBeLessThan(60_000);

      const second = await upload('intake.pdf');
      expect(second, JSON.stringify(second)).toMatchObject({ status: 200, body: { ok: true } });
      expect(await stored()).toEqual({ files: ['visits.pdf', 'intake.pdf'], objects: 2, agreements: 1 });
    } finally { await seed.sql.close(); }

    const ordinary = await seedFileProject(stack, sut, w.email('tier-1-files'),
      briefAtTier({ tier: 1, kinds: ['ordinary-pii'], reason: 'Volunteer names.', responsibility: 'ngo' }));
    try {
      const added = await uploadFile(stack, ordinary.bearer, ordinary.ngo.organizationId, ordinary.projectId, 'rota.pdf', pdfFromText('Sample rota'));
      expect(added, JSON.stringify(added)).toMatchObject({ status: 200, body: { ok: true } });
      expect(await ordinary.sql`select id from public.acknowledgments where project_id = ${ordinary.projectId}::uuid` as unknown[]).toHaveLength(0);
    } finally { await ordinary.sql.close(); }

    await withDiscovery(ctx, { scenario: 'finish-tier-2', viewport: 'desktop' }, expectAgreementBeforeFile);
  },
  default: async () => { throw new AtPending('AT-032.06', 'sut-missing', 'The drill stack has not been configured.'); },
});
