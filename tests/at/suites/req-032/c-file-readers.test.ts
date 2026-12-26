import { spawnSync } from 'node:child_process';
import { createHmac } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { AT_CONFIG } from '../../harness/atconfig.ts';
import { REPO_ROOT } from '../../harness/check.ts';
import { authPost, functionPostRaw, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import { readLocalConfig, runSupabaseCli } from '../../harness/local-stack.ts';
import { seedFileProject, uploadFile } from './_files.ts';
import { pdfFromText } from '../../harness/pdf.ts';

const PASSWORD = 'correct horse battery staple';

async function provisionReader(stack: Stack, sql: ReturnType<typeof sqlClient>, email: string, accountType: 'volunteer' | 'platform_admin') {
  const created = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, {
    method: 'POST',
    headers: { apikey: stack.serviceRoleKey, Authorization: `Bearer ${stack.serviceRoleKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: PASSWORD, email_confirm: true }),
  });
  expect(created.status, `provisioning ${email}`).toBeLessThan(400);
  const accountId = String(((await created.json()) as { id?: string }).id);
  await sql`insert into public.accounts (id, account_type) values (${accountId}::uuid, ${accountType}::public.account_type)`;
  const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: PASSWORD });
  expect(login.status, `sign-in for ${email}`).toBe(200);
  return { accountId, bearer: String(login.json.access_token) };
}

async function askForLink(stack: Stack, bearer: string | null, fileId: string) {
  const response = await fetch(`${stack.apiUrl}/functions/v1/project-file`, {
    method: 'POST',
    headers: { apikey: stack.anonKey, 'Content-Type': 'application/json', ...(bearer === null ? {} : { Authorization: `Bearer ${bearer}` }) },
    body: JSON.stringify({ fileId }),
  });
  return { status: response.status, text: await response.text() };
}

async function follow(stack: Stack, url: string) {
  const response = await fetch(`${stack.apiUrl}${url}`);
  return { status: response.status, disposition: response.headers.get('content-disposition'), bytes: new Uint8Array(await response.arrayBuffer()) };
}

function stackSecrets(stack: Stack): Record<string, string> {
  const status = runSupabaseCli({ workdir: REPO_ROOT, projectId: readLocalConfig().projectId }, ['status', '-o', 'json']);
  const parsed = JSON.parse(status.stdout.slice(status.stdout.indexOf('{'), status.stdout.lastIndexOf('}') + 1)) as Record<string, string>;
  const secrets = { 'service role key': stack.serviceRoleKey, 'secret key': parsed.SECRET_KEY, 'JWT secret': parsed.JWT_SECRET };
  for (const [what, value] of Object.entries(secrets)) expect(value, `the stack reports no ${what}`).toMatch(/.{20,}/);
  return secrets;
}

function clientBundle(): { path: string; text: string }[] {
  const outDir = mkdtempSync(join(tmpdir(), 'at-032-05-bundle-'));
  const build = spawnSync('bunx', ['vite', 'build', '--outDir', outDir, '--emptyOutDir'], { cwd: REPO_ROOT, encoding: 'utf8' });
  expect(build.status, `the client bundle did not build: ${build.stderr}`).toBe(0);
  const root = join(outDir, 'client');
  return readdirSync(root, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => {
      const path = join(entry.parentPath, entry.name);
      return { path: relative(root, path), text: readFileSync(path, 'latin1') };
    });
}

atTest('AT-032.04', 'attachment actor access matrix', { timeoutMs: { integration: 180_000 } }, {
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const seed = await seedFileProject(stack, sut, w.email('readers-owner'));
    try {
      const sentinel = `reader sentinel ${crypto.randomUUID()}`;
      const pdf = pdfFromText(sentinel);
      const added = await uploadFile(stack, seed.bearer, seed.ngo.organizationId, seed.projectId, 'rota.pdf', pdf);
      expect(added, JSON.stringify(added)).toMatchObject({ status: 200, body: { ok: true } });
      const fileId = String((added.body.file as { id: string }).id);

      const otherEmail = w.email('readers-other-ngo');
      await sut.provisionNgo(otherEmail, { emailVerified: true });
      const otherLogin = await authPost(stack, '/auth/v1/token?grant_type=password', { email: otherEmail, password: PASSWORD });
      expect(otherLogin.status).toBe(200);
      const assigned = await provisionReader(stack, seed.sql, w.email('readers-assigned'), 'volunteer');
      const unassigned = await provisionReader(stack, seed.sql, w.email('readers-unassigned'), 'volunteer');
      const admin = await provisionReader(stack, seed.sql, w.email('readers-admin'), 'platform_admin');
      await seed.sql`update public.projects set assigned_volunteer_id = ${assigned.accountId}::uuid where id = ${seed.projectId}::uuid`;

      const request = (bearer: string | null) => askForLink(stack, bearer, fileId);

      for (const [who, bearer] of [['the project NGO', seed.bearer], ['the assigned volunteer', assigned.bearer], ['the platform admin', admin.bearer]] as const) {
        const answer = await request(bearer);
        expect(answer.status, `${who} is given a link: ${answer.text}`).toBe(200);
        const { url } = JSON.parse(answer.text) as { url: string };
        expect((await follow(stack, url)).bytes, `${who} downloads the file through the link`).toEqual(pdf);
      }
      for (const [who, bearer] of [['a different NGO', String(otherLogin.json.access_token)], ['an unassigned volunteer', unassigned.bearer]] as const) {
        const refused = await request(bearer);
        expect(refused.status, `${who} is refused`).toBe(404);
        expect(refused.text, `${who} sees none of the file`).not.toContain(sentinel);
      }
      const anonymous = await functionPostRaw(stack, 'project-file', { fileId }, null);
      expect(anonymous.status, 'a request with only the public key is refused').toBe(401);
      expect((await request(null)).status, 'a request with no bearer is refused').toBe(401);

      for (const [who, accountId, bearer] of [['the project NGO', seed.ngo.accountId, seed.bearer], ['the assigned volunteer', assigned.accountId, assigned.bearer], ['the platform admin', admin.accountId, admin.bearer]] as const) {
        await seed.sql`select public.change_account_lifecycle(${accountId}::uuid, 'deactivated', ${admin.accountId}::uuid, 'AT-032.04')`;
        const refused = await request(bearer);
        expect(refused.status, `${who}, deactivated, is refused`).toBe(404);
        expect(refused.text, `${who}, deactivated, sees none of the file`).not.toContain(sentinel);
        await seed.sql`select public.change_account_lifecycle(${accountId}::uuid, 'active', ${admin.accountId}::uuid, 'AT-032.04')`;
        expect((await request(bearer)).status, `${who}, reactivated, is given a link again`).toBe(200);
      }

      await seed.sql`update public.projects set assigned_volunteer_id = null where id = ${seed.projectId}::uuid`;
      expect((await request(assigned.bearer)).status, 'a released volunteer is refused').toBe(404);
    } finally { await seed.sql.close(); }
  },
  default: async () => { throw new AtPending('AT-032.04', 'sut-missing', 'The loop tier has no stack to read files from.'); },
});

atTest('AT-032.05', 'short lived download links', { timeoutMs: { integration: 180_000 } }, {
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const secrets = stackSecrets(stack);
    const seed = await seedFileProject(stack, sut, w.email('links-owner'));
    try {
      const sentinel = `link sentinel ${crypto.randomUUID()}`;
      const pdf = pdfFromText(sentinel);
      const added = await uploadFile(stack, seed.bearer, seed.ngo.organizationId, seed.projectId, 'site survey.pdf', pdf);
      expect(added, JSON.stringify(added)).toMatchObject({ status: 200, body: { ok: true } });
      const fileId = String((added.body.file as { id: string }).id);
      const lifetimeSeconds = AT_CONFIG.authorizedLinkTtlMinutes.value * 60;

      const asked = Date.now();
      const answer = await askForLink(stack, seed.bearer, fileId);
      expect(answer.status, answer.text).toBe(200);
      const link = JSON.parse(answer.text) as { ok: boolean; url: string; expiresAt: string };
      expect(link.ok).toBe(true);
      expect(Math.abs(Date.parse(link.expiresAt) - (asked + lifetimeSeconds * 1000)), 'the link expires one link lifetime from now').toBeLessThan(10_000);
      for (const [what, value] of Object.entries(secrets)) {
        expect(answer.text.includes(value), `the link answer carries the ${what}`).toBe(false);
      }
      expect(link.url, 'the link is signed').toMatch(/^\/storage\/v1\/object\/sign\/discovery-files\/[^?]+\?token=/);

      const fresh = await follow(stack, link.url);
      expect(fresh.status, 'a fresh link with no credential downloads the file').toBe(200);
      expect(fresh.bytes, 'the fresh link returns the uploaded bytes').toEqual(pdf);
      expect(fresh.disposition, 'the download names the file').toContain(encodeURIComponent('site survey.pdf'));

      const token = new URL(link.url, stack.apiUrl).searchParams.get('token')!;
      const [header, payload] = token.split('.');
      const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { iat: number; exp: number };
      expect(claims.exp - claims.iat, 'the signed link lives the pinned lifetime').toBe(lifetimeSeconds);
      const resign = (shiftSeconds: number) => {
        const body = Buffer.from(JSON.stringify({ ...claims, iat: claims.iat - shiftSeconds, exp: claims.exp - shiftSeconds })).toString('base64url');
        const signature = createHmac('sha256', secrets['JWT secret']).update(`${header}.${body}`).digest('base64url');
        return link.url.replace(token, `${header}.${body}.${signature}`);
      };
      expect((await follow(stack, resign(0))).status, 'the controlled clock re-signs a link Storage accepts').toBe(200);
      const expired = await follow(stack, resign(lifetimeSeconds + 1));
      expect(expired.status, 'a link one second past its lifetime is refused').not.toBe(200);
      expect(new TextDecoder().decode(expired.bytes), 'an expired link returns none of the file').not.toContain(sentinel);

      const files = clientBundle();
      const forbidden = { ...secrets, 'service role key name': 'SUPABASE_SERVICE_ROLE_KEY', 'secret key name': 'SUPABASE_SECRET_KEY', 'unsigned storage path': '/storage/v1/object/discovery-files' };
      const leaks = files.flatMap((file) => Object.entries(forbidden).filter(([, value]) => file.text.includes(value)).map(([what]) => `${file.path}: ${what}`));
      expect(files.some((file) => file.path.endsWith('.js')), 'the client bundle holds no script, so the scan would prove nothing').toBe(true);
      expect(leaks, 'the client bundle holds a storage credential or an unsigned storage path').toEqual([]);
    } finally { await seed.sql.close(); }
  },
  default: async () => { throw new AtPending('AT-032.05', 'sut-missing', 'The loop tier has no stack to sign file links on.'); },
});
