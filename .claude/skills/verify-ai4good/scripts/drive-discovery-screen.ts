import { spawn, spawnSync } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareDiscovery, repoRoot } from './prepare-chat-page.ts';
import { redactValue, sqlClient } from '../../../../tests/at/harness/live-stack.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { pdfFromText } from '../../../../tests/at/harness/pdf.ts';

const outDir = resolve(repoRoot, process.argv[2] ?? `loop/verify-evidence/discovery-screen-${Date.now()}`);
mkdirSync(outDir, { recursive: true });
const evidence: unknown[] = [];
const rotaPdf = Buffer.from(pdfFromText('The kitchen has 45 volunteers. Shifts last four hours. Coordinators schedule Sunday shifts by phone. Last month 38 volunteers booked a shift.')).toString('base64');
let app: ReturnType<typeof spawn> | null = null;
try {
  const desktop = await prepareDiscovery(join(outDir, 'desktop'));
  const phone = await prepareDiscovery(join(outDir, 'phone'));
  const admin = { email: `verify-discovery-admin-${Date.now()}@example.com`, password: `Admin-${randomBytes(18).toString('base64url')}-Aa1!`,
    authorityStatement: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement };
  const created = await fetch(`${desktop.stack.apiUrl}/auth/v1/admin/users`, { method: 'POST',
    headers: { apikey: desktop.stack.serviceRoleKey, Authorization: `Bearer ${desktop.stack.serviceRoleKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email: admin.email, password: admin.password, email_confirm: true }) });
  const adminId = String(((await created.json()) as { id?: string }).id ?? '');
  if (!created.ok || !adminId) throw new Error(`The admin users API answered ${created.status}.`);
  const adminSql = sqlClient(desktop.stack);
  try {
    await adminSql`insert into public.accounts (id, account_type) values (${adminId}::uuid, 'platform_admin')`;
  } finally { await adminSql.close(); }
  evidence.push({ operator: 'Sanctioned operator bypass: a platform administrator has no product path. The auth user came from the admin users API, then one operator insert into public.accounts (account_type platform_admin) over DB_URL. It is used only to vet each organisation before Publish.',
    adminUsersStatus: created.status, adminAccountId: adminId });
  console.log('OPERATOR: platform administrator made through the admin users API and one operator insert into public.accounts');
  app = spawn('node', [join(repoRoot, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '0'], {
    cwd: repoRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, VITE_SUPABASE_URL: desktop.stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: desktop.stack.anonKey },
  });
  const baseUrl = await new Promise<string>((resolveStarted, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error('The app did not start within 60 seconds.')), 60_000);
    app!.on('error', (error) => { clearTimeout(timer); reject(error); });
    app!.on('exit', (code) => { clearTimeout(timer); reject(new Error(`App exited ${code}.`)); });
    const read = (chunk: Buffer) => {
      output += chunk.toString().replace(/\x1b\[[0-9;]*m/g, '');
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0];
      if (url) { clearTimeout(timer); resolveStarted(url); }
    };
    app!.stdout!.on('data', read);
    app!.stderr!.on('data', read);
  });
  for (const [viewport, setup] of [['desktop', desktop], ['phone', phone]] as const) {
    const run = spawnSync('node', [fileURLToPath(new URL('./drive-discovery-screen.mjs', import.meta.url))], {
      cwd: repoRoot, windowsHide: true, encoding: 'utf8', timeout: 1_500_000,
      input: JSON.stringify({ ...setup, viewport, baseUrl, outDir, rotaPdf, admin }),
    });
    const hide = (text: string) => text.replaceAll(setup.password, '[REDACTED]').replaceAll(admin.password, '[REDACTED]');
    const stdout = hide(run.stdout ?? '');
    const stderr = hide(run.stderr ?? '');
    const callsFile = join(outDir, `${viewport}-calls.json`);
    if (existsSync(callsFile)) writeFileSync(callsFile, JSON.stringify(redactValue(JSON.parse(readFileSync(callsFile, 'utf8'))), null, 2));
    evidence.push({ viewport, exit: run.status, stdout, stderr });
    console.log(stdout);
    if (run.status !== 0) throw new Error(`The ${viewport} screen drive failed: ${stderr}`);
    const sql = sqlClient(setup.stack);
    try {
      const rows = await sql`select document from public.brief_revisions where project_id = ${setup.projectId}::uuid order by revision desc limit 1` as { document: { fileFacts?: unknown[] } }[];
      if (!rows[0]?.document.fileFacts?.length) throw new Error('The file facts did not reach the stored brief.');
      console.log(`PASS ${viewport}: file facts saved in the brief`);
      const kept = await sql`select billing::text as billing, charged_credits, reserved_credits from public.discovery_turns where project_id = ${setup.projectId}::uuid and billing = 'kept-open'` as { billing: string; charged_credits: number | null; reserved_credits: number }[];
      if (kept.length !== 1 || kept[0].charged_credits !== 0 || kept[0].reserved_credits !== 0) throw new Error(`Expected one kept-open turn with no credit, found ${JSON.stringify(kept)}.`);
      console.log(`PASS ${viewport}: one turn billed kept-open with no credit reserved or charged`);
      const publication = await sql`select published_by::text as published_by from public.discovery_publications where project_id = ${setup.projectId}::uuid` as { published_by: string }[];
      const vetting = await sql`select vetted from public.org_vetting where org_id = ${setup.organizationId}::uuid` as { vetted: boolean }[];
      if (publication.length !== 1 || vetting[0]?.vetted !== true) throw new Error('The publication or vetting row is missing.');
      console.log(`PASS ${viewport}: publication row and vetting row stored`);
      evidence.push({ viewport, rows: { keptOpenTurns: kept, publication, vetting } });
    } finally { await sql.close(); }
  }
} catch (error) {
  evidence.push({ error: error instanceof Error ? error.message : String(error) });
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  app?.kill();
  writeFileSync(join(outDir, 'transcript.json'), JSON.stringify(redactValue(evidence), null, 2));
}
