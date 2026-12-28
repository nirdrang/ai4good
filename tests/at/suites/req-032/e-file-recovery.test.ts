import { spawnSync } from 'node:child_process';
import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { REPO_ROOT } from '../../harness/check.ts';
import { functionPost, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { seedFileProject, uploadFile, waitForFile } from './_files.ts';

const ROTA = `Community kitchen volunteer rota, written by the kitchen coordinators.
Volunteers sign up for shifts on the paper sheet by the kitchen door. A coordinator copies the sheet into the rota each Friday.
A volunteer may work at most three shifts a week, so that everyone gets a fair turn.`;
const SUPPLIERS = `Community kitchen supplier list, kept by the kitchen coordinators.
The bakery on Mill Street gives day-old bread every Tuesday and Thursday.
The food bank delivers dry goods on the first Monday of each month, and a coordinator signs for them.`;

type PageFile = { id: string; name: string; type: string; sizeBytes: number; addedAt: string; description: string };
type AuditRow = { kind: string; actor_account_id: string | null; actor_label: string; occurred_at: Date };

async function download(stack: Stack, bearer: string, fileId: string) {
  const asked = await fetch(`${stack.apiUrl}/functions/v1/project-file`, {
    method: 'POST',
    headers: { apikey: stack.anonKey, Authorization: `Bearer ${bearer}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ fileId }),
  });
  if (asked.status !== 200) return { status: asked.status, bytes: null };
  const { url } = (await asked.json()) as { url: string };
  const fetched = await fetch(`${stack.apiUrl}${url}`);
  return { status: fetched.status, bytes: new Uint8Array(await fetched.arrayBuffer()) };
}

atTest('AT-032.11', 'attachment listing, removal, recovery and audit', { timeoutMs: { integration: 600_000 } }, {
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const projectTitle = `Recovery rota ${crypto.randomUUID().slice(0, 8)}`;
    const seed = await seedFileProject(stack, sut, w.email('recovery-owner'));
    const { sql } = seed;
    try {
      const organizationName = `Harbour Kitchens ${crypto.randomUUID().slice(0, 8)}`;
      await sql`update public.organizations set name = ${organizationName} where id = ${seed.ngo.organizationId}::uuid`;
      await sql`update public.projects set name = ${projectTitle} where id = ${seed.projectId}::uuid`;

      const kept = { name: 'kitchen rota.pdf', pdf: pdfFromText(`${ROTA}\nReference ${crypto.randomUUID()}`) };
      const restored = { name: 'supplier list.pdf', pdf: pdfFromText(`${SUPPLIERS}\nReference ${crypto.randomUUID()}`) };
      const ids: Record<string, string> = {};
      for (const file of [kept, restored]) {
        const added = await uploadFile(stack, await seed.freshBearer(), seed.ngo.organizationId, seed.projectId, file.name, file.pdf);
        expect(added, JSON.stringify(added)).toMatchObject({ status: 200, body: { ok: true } });
        ids[file.name] = String((added.body.file as { id: string }).id);
        await waitForFile(stack, seed.freshBearer, seed.projectId, ids[file.name]);
      }

      const page = async () => {
        const answer = await functionPost(stack, 'project-page', { organizationId: seed.ngo.organizationId, projectId: seed.projectId }, await seed.freshBearer());
        expect(answer.status, JSON.stringify(answer.json)).toBe(200);
        const view = answer.json.page as { project: { ngo: { name: string } }; files: PageFile[] };
        return { uploader: view.project.ngo.name, files: view.files };
      };
      const trail = async (fileId: string) => await sql`select event_kind::text as kind, actor_account_id, actor_label, occurred_at
        from public.audit_events where detail->>'fileId' = ${fileId} order by occurred_at, id` as AuditRow[];

      const listed = await page();
      expect(listed.uploader, 'the page names the NGO that added the files').toBe(organizationName);
      expect(listed.files.map((file) => file.name).sort()).toEqual([kept.name, restored.name].sort());
      for (const file of listed.files) {
        expect(file.type, `${file.name} shows its type`).toBe('PDF');
        expect(file.description.trim(), `${file.name} shows a description`).not.toBe('');
        const [row] = await sql`select created_at from public.discovery_files where id = ${file.id}::uuid` as { created_at: Date }[];
        const audit = await trail(file.id);
        expect(audit.map((event) => event.kind), `${file.name} carries one upload record`).toEqual(['project_file_added']);
        expect(audit[0].actor_account_id, `${file.name} names the NGO as the actor of its upload`).toBe(seed.ngo.accountId);
        expect(audit[0].occurred_at.getTime(), `${file.name} records the upload instant`).toBe(row.created_at.getTime());
      }
      const original = listed.files.find((file) => file.id === ids[restored.name])!;

      const removed = await functionPost(stack, 'discovery-file',
        { action: 'remove', organizationId: seed.ngo.organizationId, projectId: seed.projectId, fileId: original.id }, await seed.freshBearer());
      expect(removed.status, JSON.stringify(removed.json)).toBe(200);
      expect((await page()).files.map((file) => file.name), 'the removed file leaves the listing').toEqual([kept.name]);
      const [removal] = await sql`select removed_at from public.discovery_files where id = ${original.id}::uuid` as { removed_at: Date }[];
      const afterRemoval = await trail(original.id);
      expect(afterRemoval.map((event) => event.kind)).toEqual(['project_file_added', 'project_file_removed']);
      expect(afterRemoval[1].actor_account_id, 'the removal names the NGO as its actor').toBe(seed.ngo.accountId);
      expect(afterRemoval[1].occurred_at.getTime(), 'the removal records its instant').toBe(removal.removed_at.getTime());
      expect((await download(stack, await seed.freshBearer(), original.id)).status, 'a removed file cannot be downloaded').toBe(404);

      const operator = (fileName: string) => spawnSync('bun', ['scripts/pilot-admin.ts', 'restore-file', organizationName, projectTitle, fileName], {
        cwd: REPO_ROOT, encoding: 'utf8', timeout: 60_000,
        env: {
          ...process.env,
          SUPABASE_URL: stack.apiUrl, SUPABASE_ANON_KEY: stack.anonKey, SUPABASE_SERVICE_ROLE_KEY: stack.serviceRoleKey,
          SUPABASE_DB_URL: stack.dbUrl, PILOT_ADMIN_EMAIL: w.email('recovery-admin'), PILOT_ADMIN_PASSWORD: 'correct horse battery staple',
        },
      });
      const run = operator(restored.name);
      expect(run.status, `the operator restore failed: ${run.stderr}`).toBe(0);
      expect(run.stdout).toMatch(/project_file_added[\s\S]*project_file_removed[\s\S]*project_file_restored/);

      const relisted = await page();
      expect(relisted.files.find((file) => file.id === original.id), 'the restored file is listed with its original metadata').toEqual(original);
      expect(relisted.files).toHaveLength(2);
      const fetched = await download(stack, await seed.freshBearer(), original.id);
      expect(fetched.status, 'the restored file downloads').toBe(200);
      expect(fetched.bytes, 'the download returns the original sentinel content').toEqual(restored.pdf);

      const history = await trail(original.id);
      expect(history.map((event) => event.kind), 'the deletion history survives the recovery').toEqual(['project_file_added', 'project_file_removed', 'project_file_restored']);
      expect(history[2].actor_label, 'the recovery names the platform admin').toMatch(/^platform_admin:/);

      expect(operator(kept.name).status, 'the operator cannot restore a file that was never removed').not.toBe(0);
      const adminId = history[2].actor_account_id!;
      await expect(sql`select public.restore_project_file(${adminId}::uuid, ${original.id}::uuid)`, 'a second restore is refused').rejects.toThrow(/not removed/);
      await expect(sql`select public.restore_project_file(${seed.ngo.accountId}::uuid, ${original.id}::uuid)`, 'an NGO account cannot restore').rejects.toThrow(/platform admin/);
      expect((await trail(original.id)).length, 'refused restores write no record').toBe(3);
    } finally { await sql.close(); }
  },
  default: async () => { throw new AtPending('AT-032.11', 'sut-missing', 'The loop tier has no stack to list, remove or restore files on.'); },
});
