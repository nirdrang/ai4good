import { randomBytes, randomUUID } from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareDiscovery, repoRoot } from './prepare-chat-page.ts';
import { authPost, followLink, functionPost, redactValue, sqlClient, verifyLinksFor, type Stack } from '../../../../tests/at/harness/live-stack.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { openingDocument } from '../../../../supabase/functions/_shared/discovery-brief.ts';

const outDir = resolve(repoRoot, process.argv[2] ?? `loop/verify-evidence/invitation-screen-${Date.now()}`);
mkdirSync(outDir, { recursive: true });
const steps: unknown[] = [];
const evidence: unknown[] = [{ setup: steps }];
const secrets: string[] = [];

function password(tag: string): string {
  const value = `${tag}-${randomBytes(18).toString('base64url')}-Aa1!`;
  secrets.push(value);
  return value;
}

function email(tag: string): string {
  const value = `verify-invitation-${tag}-${Date.now()}-${randomBytes(3).toString('hex')}@example.com`;
  secrets.push(value);
  return value;
}

async function bearer(stack: Stack, address: string, secret: string): Promise<string> {
  const signedIn = await authPost(stack, '/auth/v1/token?grant_type=password', { email: address, password: secret });
  const token = String(signedIn.json.access_token ?? '');
  if (!token) throw new Error(`Sign-in answered ${signedIn.status}.`);
  return token;
}

function accountIdOf(token: string): string {
  const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString()) as { sub?: unknown };
  return String(payload.sub ?? '');
}

async function post(stack: Stack, name: string, body: Record<string, unknown>, token: string) {
  const answer = await functionPost(stack, name, body, token);
  steps.push({ step: name, path: 'product', request: body, status: answer.status, response: answer.json });
  if (answer.status !== 200) throw new Error(`${name} answered ${answer.status}: ${String(answer.json.reason ?? answer.json.kind ?? '')}`);
  return answer.json;
}

function confirmedBrief(need: string) {
  const { document } = openingDocument({
    need,
    topics: [
      { id: 'priority', title: 'Main priority', why: 'A clear priority keeps the first version small.', suggestion: null, plannedQuestion: 'What should improve first?' },
      { id: 'info', title: 'Information handled', why: 'Less personal information means less risk.', suggestion: null, plannedQuestion: 'What information will the tool keep?' },
      { id: 'owner', title: 'Maintenance owner', why: 'Someone must look after the tool.', suggestion: null, plannedQuestion: 'Who will look after the tool?' },
      { id: 'swaps', title: 'Shift swaps', importance: 'suggested', required: false, why: 'Swaps cause most of the weekly calls.', suggestion: null, plannedQuestion: 'Should volunteers swap shifts themselves?' },
    ],
  });
  const agreed = (answer: string) => ({ kind: 'agreed' as const, answer, source: { kind: 'chat' as const, round: 1 }, answerMessageId: null });
  document.topics.priority!.state = agreed('Every kitchen shift has enough cooks, seen one week ahead.');
  document.topics.info!.state = agreed('Volunteer first names, phone numbers and the shifts they take.');
  document.topics.owner!.state = agreed('The volunteer coordinator looks after the rota every week.');
  document.usersToday = { text: 'Three kitchen leads and about 45 volunteers.', source: { kind: 'chat', round: 1 } };
  document.successMeasure = { text: 'Scheduling takes under one hour a week.', source: { kind: 'chat', round: 1 } };
  document.dataTier = { tier: 1, kinds: ['ordinary-pii'], reason: 'names, phone numbers', responsibility: 'ngo' };
  document.causeLabels = ['food security'];
  return document;
}

const NEED = 'We coordinate 45 volunteers across three kitchens. Scheduling takes four hours each week. We need a shared shift rota to reduce coordination time.';

let app: ReturnType<typeof spawn> | null = null;
try {
  const discovery = await prepareDiscovery(join(outDir, 'setup'));
  const stack = discovery.stack;
  secrets.push(discovery.email, discovery.password);
  steps.push({ step: 'NGO signup, confirmation, completion, first project start and submit', path: 'product',
    organizationId: discovery.organizationId, projectId: discovery.projectId });

  await post(stack, 'set-organization-profile', { organizationId: discovery.organizationId, name: 'Northside Community Kitchen',
    mission: 'We cook and deliver hot meals to older neighbours who live alone.', country: 'United Kingdom' },
  await bearer(stack, discovery.email, discovery.password));

  const projects = [discovery.projectId];
  for (const title of ['Food parcel tracker', 'Kitchen stock list']) {
    const token = await bearer(stack, discovery.email, discovery.password);
    const started = await post(stack, 'project-need', { organizationId: discovery.organizationId, action: 'start', title, description: NEED, urgency: 'soon' }, token);
    const projectId = String((started.need as Record<string, unknown>).projectId);
    await post(stack, 'project-need', { organizationId: discovery.organizationId, projectId, action: 'submit' }, token);
    projects.push(projectId);
  }

  const volunteerEmail = email('volunteer');
  const volunteerPassword = password('Volunteer');
  const signup = await authPost(stack, '/auth/v1/signup', { email: volunteerEmail, password: volunteerPassword });
  if (signup.status !== 200) throw new Error(`Volunteer signup answered ${signup.status}`);
  const link = (await verifyLinksFor(stack, volunteerEmail, 'signup'))[0];
  if (!link) throw new Error('No volunteer confirmation mail.');
  const confirmed = await followLink(link);
  if (confirmed.status < 300 || confirmed.status >= 400) throw new Error('Volunteer confirmation did not redirect.');
  const volunteerId = accountIdOf(await bearer(stack, volunteerEmail, volunteerPassword));
  steps.push({ step: 'volunteer email signup and confirmation', path: 'product', volunteerId });

  const githubHandle = `vol-${volunteerId.replace(/-/g, '').slice(0, 20)}`;
  const adminEmail = email('admin');
  const adminPassword = password('Admin');
  const created = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, { method: 'POST',
    headers: { apikey: stack.serviceRoleKey, Authorization: `Bearer ${stack.serviceRoleKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword, email_confirm: true }) });
  const adminId = String(((await created.json()) as { id?: unknown }).id ?? '');
  if (!adminId) throw new Error(`The admin users API answered ${created.status}.`);
  steps.push({ step: 'platform admin auth user', path: 'operator', why: 'Admin users API; a platform administrator has no product path.' });

  const ngoId = accountIdOf(await bearer(stack, discovery.email, discovery.password));
  const sql = sqlClient(stack);
  try {
    await sql`insert into auth.identities (id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
      values (${randomUUID()}::uuid, ${githubHandle}, ${volunteerId}::uuid,
        ${JSON.stringify({ sub: githubHandle, user_name: githubHandle, provider_id: githubHandle })}::text::jsonb, 'github', now(), now(), now())`;
    steps.push({ step: 'insert auth.identities (github)', path: 'operator', githubHandle,
      why: 'A linked GitHub identity has no product path: the OAuth consent step is a human browser step. The insert matches the acceptance helper (req-003 provisionVolunteer).' });
    await sql`insert into public.accounts (id, account_type) values (${adminId}::uuid, 'platform_admin')`;
    steps.push({ step: 'insert accounts platform_admin', path: 'operator', why: 'complete-signup refuses the platform administrator type by design.' });
    for (const [index, projectId] of projects.entries()) {
      await sql`insert into public.brief_revisions (project_id, revision, document, created_by)
        values (${projectId}::uuid, 1, ${JSON.stringify(confirmedBrief(NEED))}::text::jsonb, ${ngoId}::uuid)`;
      await sql`insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
        values (${projectId}::uuid, 1, ${ngoId}::uuid, 'Discovery verifier', clock_timestamp(), '[]'::jsonb)`;
      const contract = {
        summary: NEED, userStories: [], suggestedStack: ['TypeScript', 'React', 'Supabase'],
        complexity: { tier: 'small', rationale: 'One list of shifts.', startSmallAdvice: 'Start with sign-up.' },
        riskFlags: [], dataSensitivity: { tier: 'tier1', rationale: 'Volunteer names and phone numbers.' },
        maintainabilityFit: { verdict: 'fit', rationale: 'The coordinator can run it by chat.' }, causeLabels: ['food security'],
      };
      await sql`insert into public.discovery_scopes (project_id, org_id, version, status, requested_by, elicitation, contract, markdown, cause_labels, served_model, settled_at)
        values (${projectId}::uuid, ${discovery.organizationId}::uuid, 1, 'current', ${ngoId}::uuid, '{}'::jsonb, ${JSON.stringify(contract)}::text::jsonb,
          '# Scope', '{food security}', 'verify-drive', clock_timestamp())`;
      for (const [fileIndex, [name, mediaType, size]] of ([['Current paper rota.jpg', 'image/jpeg', 1_258_291], ['Volunteer rules.pdf', 'application/pdf', 317_440]] as const).entries()) {
        await sql`insert into public.discovery_files (id, project_id, name, media_type, size_bytes, content_hash, status, created_by, created_at)
          values (gen_random_uuid(), ${projectId}::uuid, ${name}, ${mediaType}, ${size}, repeat(${String(index * 2 + fileIndex)}, 64), 'read', ${ngoId}::uuid, clock_timestamp())`;
      }
    }
    steps.push({ step: 'insert brief_revisions, discovery_confirmations, discovery_scopes, discovery_files for each project', path: 'operator', projects,
      why: 'A confirmed brief comes from the Discovery chat, which needs a provider key that supabase/functions/.env does not hold. The rows match the acceptance seed (tests/at/suites/req-007/_screen.ts).' });
  } finally {
    await sql.close();
  }

  await post(stack, 'complete-signup', { accountType: 'volunteer', acknowledgmentTextVersion: 'tos-2026-01+promise-2026-01',
    signerName: 'Sam Volunteer', signerTitle: 'Volunteer developer', authorityAttestation: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement },
  await bearer(stack, volunteerEmail, volunteerPassword));

  const matches: string[] = [];
  for (const projectId of projects) {
    const made = await post(stack, 'match-volunteer', { projectId, volunteerId, reason: 'pilot match by the founder' }, await bearer(stack, adminEmail, adminPassword));
    matches.push(String(made.matchId));
  }

  const expire = sqlClient(stack);
  try {
    await expire`update public.volunteer_matches set created_at = now() - interval '7 days 1 minute', answer_by = now() - interval '1 minute' where id = ${matches[2]!}::uuid`;
  } finally {
    await expire.close();
  }
  steps.push({ step: 'update volunteer_matches created_at to seven days and one minute ago, answer_by to one minute ago (third match)', path: 'operator', matchId: matches[2],
    why: 'The answer-by is seven days after the match; the drive cannot wait a week. The same move as the acceptance seed for the expired scenario. The invited event keeps its real time, so the expired event (dated at the answer-by) sorts before it by occurred_at.' });

  app = spawn('node', [join(repoRoot, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '0'], {
    cwd: repoRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, VITE_SUPABASE_URL: stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey },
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
  const run = spawnSync('node', [fileURLToPath(new URL('./drive-invitation-screen.mjs', import.meta.url))], {
    cwd: repoRoot, windowsHide: true, encoding: 'utf8', timeout: 900_000,
    input: JSON.stringify({ stack, baseUrl, outDir, matches, projects, volunteerId,
      volunteer: { email: volunteerEmail, password: volunteerPassword },
      ngo: { email: discovery.email, password: discovery.password } }),
  });
  const scrub = (text: string) => secrets.reduce((value, secret) => value.replaceAll(secret, '[REDACTED]'), text);
  const stdout = scrub(run.stdout);
  const stderr = scrub(run.stderr);
  evidence.push({ driveExit: run.status, stdout, stderr });
  console.log(stdout);
  if (run.status !== 0) throw new Error(`The invitation screen drive failed: ${stderr}`);
} catch (error) {
  evidence.push({ error: error instanceof Error ? error.message : String(error) });
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  app?.kill();
  const text = secrets.reduce((value, secret) => value.replaceAll(secret, '[REDACTED]'), JSON.stringify(redactValue(evidence), null, 2));
  writeFileSync(join(outDir, 'transcript.json'), text);
}
