import { SQL } from 'bun';

const USAGE = 'usage: bun scripts/pilot-admin.ts "<organisation name>" <vet-evidence.json>\n'
  + '  the JSON file holds organizationName, publicReferenceUrl, contactName, contactTitle, authorityAttestation, evidenceType, note,\n'
  + '  and for evidenceType emailed_registration_documents also registrationReceivedAt, registrationDocumentCount, registrationCopiesDeleted';

const args = process.argv.slice(2);
if (args.length !== 2 || !args[0].trim() || !args[1].trim()) {
  console.error(USAGE);
  process.exit(2);
}
const [organizationName, evidencePath] = args;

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

const evidence: unknown = JSON.parse(await Bun.file(evidencePath).text());
if (typeof evidence !== 'object' || evidence === null || Array.isArray(evidence)) {
  throw new Error(`${evidencePath} must hold a JSON object`);
}

const sql = new SQL(dbUrl);
try {
  const created = await call('/auth/v1/admin/users', { key: serviceKey, body: { email, password, email_confirm: true } });
  let accountId: string;
  if (created.status === 422) {
    const users = await sql`select id from auth.users where email = ${email}`;
    if (users.length !== 1) throw new Error(`the auth server says ${email} exists, but auth.users holds ${users.length} rows for it`);
    accountId = String(users[0].id);
  } else {
    accountId = String(expectOk('creating the admin user', created).id);
  }

  await sql`insert into public.accounts (id, account_type) values (${accountId}::uuid, 'platform_admin') on conflict (id) do nothing`;
  const [account] = await sql`select account_type::text as account_type from public.accounts where id = ${accountId}::uuid`;
  if (account?.account_type !== 'platform_admin') {
    throw new Error(`account ${accountId} (${email}) is a ${account?.account_type ?? 'missing'} account, not platform_admin; refusing to retype it`);
  }

  const login = expectOk('signing in', await call('/auth/v1/token?grant_type=password', { key: anonKey, body: { email, password } }));
  const bearer = String(login.access_token);

  const organizations = await sql`select id from public.organizations where name = ${organizationName}`;
  if (organizations.length === 0) throw new Error(`no organisation is named ${JSON.stringify(organizationName)}`);
  if (organizations.length > 1) {
    const ids = organizations.map((row: { id: string }) => row.id).join(', ');
    throw new Error(`${organizations.length} organisations are named ${JSON.stringify(organizationName)}: ${ids}`);
  }
  const organizationId = String(organizations[0].id);

  console.log(`admin: ${email} (account ${accountId})`);
  console.log(`organisation: ${organizationId}`);

  const [standing] = await sql`select vetted from public.org_vetting where org_id = ${organizationId}::uuid`;
  if (standing?.vetted === true) {
    console.log('already vetted: no new vet written');
  } else {
    const vetting = await call('/functions/v1/set-organization-vetting', {
      key: anonKey,
      bearer,
      body: { ...evidence, organizationId, action: 'vet' },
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
} finally {
  await sql.close();
}
