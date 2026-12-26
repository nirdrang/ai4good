import { SQL } from 'bun';

const USAGE = 'usage: bun scripts/pilot-admin.ts "<organisation name>" <vet-evidence.json>\n'
  + '  the JSON file holds organizationName, publicReferenceUrl, contactName, contactTitle, authorityAttestation, evidenceType, note,\n'
  + '  and for evidenceType emailed_registration_documents also registrationReceivedAt, registrationDocumentCount, registrationCopiesDeleted\n'
  + '       bun scripts/pilot-admin.ts credit "<organisation name>" <dollars> "<reason>"\n'
  + '  tops up the organisation\'s donation credit from ai4good, usable only as fuel inside ai4good\n'
  + '       bun scripts/pilot-admin.ts allocate "<organisation name>" "<project title>" <dollars>\n'
  + '  moves dollars from the donation credit into the project\'s credit; a leading - moves them back\n'
  + '       bun scripts/pilot-admin.ts restore-file "<organisation name>" "<project title>" "<file name or id>"\n'
  + '  puts a removed project file back in the project\'s file list and prints the file\'s audit trail;\n'
  + '  when several removed files share the name, it lists their ids, and one of them restores that file';

function usage(): never {
  console.error(USAGE);
  process.exit(2);
}

type Command =
  | { kind: 'vet'; organizationName: string; evidencePath: string }
  | { kind: 'credit'; organizationName: string; amountMicros: bigint; reason: string }
  | { kind: 'allocate'; organizationName: string; projectTitle: string; amountMicros: bigint }
  | { kind: 'restore-file'; organizationName: string; projectTitle: string; fileName: string };

function dollarsToMicros(text: string, signed = false): bigint | null {
  const match = (signed ? /^(-?)(\d+)(?:\.(\d{1,2}))?$/ : /^()(\d+)(?:\.(\d{1,2}))?$/).exec(text);
  if (!match) return null;
  const micros = BigInt(match[2]) * 1_000_000n + BigInt((match[3] ?? '').padEnd(2, '0')) * 10_000n;
  if (micros === 0n) return null;
  return match[1] === '-' ? -micros : micros;
}

function microsToDollars(micros: bigint): string {
  const sign = micros < 0n ? '-' : '';
  const abs = micros < 0n ? -micros : micros;
  const cents = (abs % 1_000_000n).toString().padStart(6, '0').replace(/0{1,4}$/, '');
  return `${sign}$${abs / 1_000_000n}.${cents}`;
}

function parseCommand(args: string[]): Command {
  if (args[0] === 'credit' && args.length !== 2) {
    if (args.length !== 4 || !args[1].trim() || !args[3].trim()) usage();
    const amountMicros = dollarsToMicros(args[2]);
    if (amountMicros === null) {
      console.error(`the amount must be dollars above zero, like 50 or 12.50; got ${JSON.stringify(args[2])}`);
      usage();
    }
    return { kind: 'credit', organizationName: args[1], amountMicros, reason: args[3] };
  }
  if (args[0] === 'allocate' && args.length !== 2) {
    if (args.length !== 4 || !args[1].trim() || !args[2].trim()) usage();
    const amountMicros = dollarsToMicros(args[3], true);
    if (amountMicros === null) {
      console.error(`the amount must be dollars other than zero, like 5, 12.50 or -2; got ${JSON.stringify(args[3])}`);
      usage();
    }
    return { kind: 'allocate', organizationName: args[1], projectTitle: args[2], amountMicros };
  }
  if (args[0] === 'restore-file' && args.length !== 2) {
    if (args.length !== 4 || !args[1].trim() || !args[2].trim() || !args[3].trim()) usage();
    return { kind: 'restore-file', organizationName: args[1], projectTitle: args[2], fileName: args[3] };
  }
  if (args.length !== 2 || !args[0].trim() || !args[1].trim()) usage();
  return { kind: 'vet', organizationName: args[0], evidencePath: args[1] };
}

const command = parseCommand(process.argv.slice(2));

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`set ${name}`);
  return value;
}

const url = env('SUPABASE_URL').replace(/\/+$/, '');
const anonKey = env('SUPABASE_ANON_KEY');
const serviceKey = env('SUPABASE_SERVICE_ROLE_KEY');
const dbUrl = env('SUPABASE_DB_URL');
const email = env('PILOT_ADMIN_EMAIL');
const password = env('PILOT_ADMIN_PASSWORD');

async function call(path: string, init: { method?: string; key: string; bearer?: string; body?: unknown }) {
  const response = await fetch(`${url}${path}`, {
    method: init.method ?? 'POST',
    headers: { apikey: init.key, authorization: `Bearer ${init.bearer ?? init.key}`, 'content-type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  });
  const text = await response.text();
  let json: unknown = null;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: response.status, json: json as Record<string, unknown> };
}

function expectOk(label: string, answer: { status: number; json: Record<string, unknown> }) {
  if (answer.status >= 400) throw new Error(`${label} answered ${answer.status}: ${JSON.stringify(answer.json)}`);
  return answer.json;
}

const evidence: unknown = command.kind === 'vet' ? JSON.parse(await Bun.file(command.evidencePath).text()) : null;
if (command.kind === 'vet' && (typeof evidence !== 'object' || evidence === null || Array.isArray(evidence))) {
  throw new Error(`${command.evidencePath} must hold a JSON object`);
}

const sql = new SQL(dbUrl);
try {
  const created = await call('/auth/v1/admin/users', { key: serviceKey, body: { email, password, email_confirm: true } });
  if (created.status !== 422) expectOk('creating the admin user', created);

  const login = expectOk('signing in', await call('/auth/v1/token?grant_type=password', { key: anonKey, body: { email, password } }));
  const bearer = String(login.access_token);
  const accountId = String((login.user as { id: string }).id);

  await sql`insert into public.accounts (id, account_type) values (${accountId}::uuid, 'platform_admin') on conflict (id) do nothing`;
  const [account] = await sql`select account_type::text as account_type from public.accounts where id = ${accountId}::uuid`;
  if (account.account_type !== 'platform_admin') {
    throw new Error(`account ${accountId} (${email}) is a ${account.account_type} account, not platform_admin; refusing to retype it`);
  }

  const organizationName = command.organizationName;
  const organizations = await sql`select id from public.organizations where name = ${organizationName}`;
  if (organizations.length === 0) throw new Error(`no organisation is named ${JSON.stringify(organizationName)}`);
  if (organizations.length > 1) {
    const ids = organizations.map((row: { id: string }) => row.id).join(', ');
    throw new Error(`${organizations.length} organisations are named ${JSON.stringify(organizationName)}: ${ids}`);
  }
  const organizationId = String(organizations[0].id);

  console.log(`admin: ${email} (account ${accountId})`);
  console.log(`organisation: ${organizationId}`);

  async function projectIdOf(projectTitle: string): Promise<string> {
    const projects = await sql`select id from public.projects where org_id = ${organizationId}::uuid and name = ${projectTitle} and deleted_at is null`;
    if (projects.length === 0) throw new Error(`no project of this organisation is titled ${JSON.stringify(projectTitle)}`);
    if (projects.length > 1) {
      const ids = projects.map((row: { id: string }) => row.id).join(', ');
      throw new Error(`${projects.length} projects of this organisation are titled ${JSON.stringify(projectTitle)}: ${ids}`);
    }
    const projectId = String(projects[0].id);
    console.log(`project: ${projectId}`);
    return projectId;
  }

  if (command.kind === 'credit') {
    const [row] = await sql`select public.grant_platform_credit(
      ${accountId}::uuid, ${organizationId}::uuid, ${command.amountMicros.toString()}::bigint, ${command.reason}
    ) as result`;
    const result = (typeof row.result === 'string' ? JSON.parse(row.result) : row.result) as Record<string, unknown>;
    console.log(`credit entry: ${result.entry_id}`);
    console.log(`credit granted: ${microsToDollars(command.amountMicros)}`);
    console.log(`donation credit now: ${microsToDollars(BigInt(String(result.donation_credit_micros)))}`);
  } else if (command.kind === 'allocate') {
    const projectId = await projectIdOf(command.projectTitle);
    const [row] = await sql`select public.allocate_project_credit(
      ${accountId}::uuid, ${projectId}::uuid, ${command.amountMicros.toString()}::bigint
    ) as result`;
    const result = (typeof row.result === 'string' ? JSON.parse(row.result) : row.result) as Record<string, unknown>;
    console.log(`allocation entry: ${result.entry_id}`);
    console.log(`moved: ${microsToDollars(command.amountMicros)}`);
    console.log(`project credit now: ${microsToDollars(BigInt(String(result.project_credit_micros)))}`);
    console.log(`donation credit now: ${microsToDollars(BigInt(String(result.donation_credit_micros)))}`);
  } else if (command.kind === 'restore-file') {
    const projectId = await projectIdOf(command.projectTitle);
    const byId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(command.fileName);
    const files = byId
      ? await sql`select id from public.discovery_files
        where project_id = ${projectId}::uuid and id = ${command.fileName}::uuid and removed_at is not null`
      : await sql`select id from public.discovery_files
        where project_id = ${projectId}::uuid and name = ${command.fileName} and removed_at is not null`;
    if (files.length === 0) throw new Error(`no removed file of this project is named ${JSON.stringify(command.fileName)}`);
    if (files.length > 1) {
      const ids = files.map((row: { id: string }) => row.id).join(', ');
      throw new Error(`${files.length} removed files of this project are named ${JSON.stringify(command.fileName)}: ${ids}`);
    }
    const fileId = String(files[0].id);
    console.log(`file: ${fileId}`);
    await sql`select public.restore_project_file(${accountId}::uuid, ${fileId}::uuid)`;
    console.log('restored');
    const trail = await sql`select event_kind::text as kind, actor_label, occurred_at from public.audit_events
      where detail->>'fileId' = ${fileId} and event_kind::text like 'project_file_%' order by occurred_at, id`;
    console.log('audit trail:');
    for (const event of trail as { kind: string; actor_label: string; occurred_at: Date }[]) {
      console.log(`  ${event.occurred_at.toISOString()} ${event.kind} by ${event.actor_label}`);
    }
  } else {
    const [standing] = await sql`select vetted from public.org_vetting where org_id = ${organizationId}::uuid`;
    if (standing?.vetted === true) {
      console.log('already vetted: no new vet written');
    } else {
      const vetting = await call('/functions/v1/set-organization-vetting', {
        key: anonKey,
        bearer,
        body: { ...(evidence as Record<string, unknown>), organizationId, action: 'vet' },
      });
      if (vetting.status >= 400) {
        const reason = typeof vetting.json?.reason === 'string' ? vetting.json.reason : JSON.stringify(vetting.json);
        throw new Error(`vetting answered ${vetting.status}: ${reason}`);
      }
      if (vetting.json.vetted !== true) throw new Error(`vetting answered without vetting: ${JSON.stringify(vetting.json)}`);
      console.log('vetted now');
    }

    const [grant] = await sql`select public.discovery_daily_grant(true) as grant`;
    console.log(`daily grant: ${grant.grant}`);
  }
} finally {
  await sql.close();
}
