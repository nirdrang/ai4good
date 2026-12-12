function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`set ${name}`);
  return value;
}

const [projectId, volunteerId, ...reasonWords] = process.argv.slice(2);
const reason = reasonWords.join(' ');
if (!projectId || !volunteerId || !reason) {
  throw new Error('usage: bun scripts/match-volunteer.ts <projectId> <volunteerAccountId> <reason...>');
}

const url = env('SUPABASE_URL').replace(/\/+$/, '');
const anonKey = env('SUPABASE_ANON_KEY');
const email = env('FOUNDER_EMAIL');
const password = env('FOUNDER_PASSWORD');

async function post(path: string, body: unknown, bearer = anonKey) {
  const response = await fetch(`${url}${path}`, {
    method: 'POST',
    headers: { apikey: anonKey, authorization: `Bearer ${bearer}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  });
  const text = await response.text();
  let json: unknown = null;
  try { json = JSON.parse(text); } catch { json = text; }
  return { status: response.status, json: json as Record<string, unknown> };
}

const login = await post('/auth/v1/token?grant_type=password', { email, password });
if (login.status >= 400) throw new Error(`signing in answered ${login.status}: ${JSON.stringify(login.json)}`);

const match = await post('/functions/v1/match-volunteer', { projectId, volunteerId, reason }, String(login.json.access_token));
console.log(JSON.stringify(match.json, null, 2));
if (match.status >= 400) process.exit(1);
