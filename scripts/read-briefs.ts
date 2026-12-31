import { briefVersionFrom, type BriefDocument, type StoredTopic } from '../supabase/functions/_shared/discovery-brief.ts';

const USAGE = 'usage: bun scripts/read-briefs.ts\n'
  + '  lists the confirmed briefs, the ones with no match first\n'
  + '       bun scripts/read-briefs.ts <projectId>\n'
  + '  shows one brief in full\n'
  + '  settings: SUPABASE_URL, SUPABASE_ANON_KEY, and FOUNDER_EMAIL and FOUNDER_PASSWORD of the platform admin account';

type BriefRow = {
  id: string;
  name: string;
  assigned_volunteer_id: string | null;
  organizations: { name: string };
  open_invitations: { id: string }[];
  latest: { revision: number }[];
  confirmed: {
    revision: number;
    document?: unknown;
    discovery_confirmations: { actor_name: string; confirmed_at: string };
  }[];
};

const [projectId, ...extra] = process.argv.slice(2);
if (extra.length > 0 || (projectId !== undefined && !/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(projectId))) {
  console.error(USAGE);
  process.exit(2);
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`set ${name}`);
  return value;
}

const url = env('SUPABASE_URL').replace(/\/+$/, '');
const anonKey = env('SUPABASE_ANON_KEY');
const email = env('FOUNDER_EMAIL');
const password = env('FOUNDER_PASSWORD');

async function call(label: string, path: string, bearer: string, body?: unknown): Promise<unknown> {
  const response = await fetch(`${url}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { apikey: anonKey, authorization: `Bearer ${bearer}`, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  if (!response.ok) throw new Error(`${label} answered ${response.status}: ${text}`);
  return JSON.parse(text);
}

function print(line = '') {
  console.log(line.replace(/\r\n?/g, '\n').replace(/[^\P{Cc}\n\t]/gu, ''));
}

function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ');
}

function when(iso: string): string {
  return new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

function topicText(topic: StoredTopic): string {
  switch (topic.state.kind) {
    case 'agreed':
      return topic.state.answer;
    case 'not-sure':
      return `The NGO is not sure yet.${topic.state.note ? ` ${topic.state.note}` : ''}`;
    case 'open':
      return `Not decided. Question: ${topic.plannedQuestion}`;
  }
}

function printBrief(document: BriefDocument) {
  const sections: [string, string][] = [['The need', document.need.text]];
  if (document.usersToday) sections.push(['Who uses it, and what they do today', document.usersToday.text]);
  if (document.successMeasure) sections.push(['How they will know it works', document.successMeasure.text]);
  for (const id of document.topicOrder) {
    const topic = document.topics[id];
    sections.push([topic.needsReview ? `${topic.title} (needs another look)` : topic.title, topicText(topic)]);
  }
  if (document.dataTier) {
    sections.push(['Personal data', `Tier ${document.dataTier.tier} (${document.dataTier.kinds.join(', ')}). ${document.dataTier.reason}`]);
  }
  if (document.fit) sections.push(['Fit', document.fit.reason]);
  if (document.causeLabels.length > 0) sections.push(['Causes', document.causeLabels.join(', ')]);
  if (document.fileFacts?.length) {
    sections.push(['From the files', document.fileFacts.map((fact) => `- ${fact.source.fileName}: ${fact.text}`).join('\n')]);
  }
  for (const [title, text] of sections) print(`\n${title}\n${text}`);
}

const login = await call(`signing in at ${url}`, '/auth/v1/token?grant_type=password', anonKey, { email, password }) as { access_token: string };
const bearer = login.access_token;
if (await call('checking the account', '/rest/v1/rpc/viewer_is_platform_admin', bearer, {}) !== true) {
  throw new Error('this account is not the platform admin, so it cannot read the briefs');
}

const query = new URLSearchParams({
  select: 'id,name,assigned_volunteer_id,organizations(name),open_invitations:volunteer_matches(id),latest:brief_revisions(revision),'
    + `confirmed:brief_revisions!inner(revision,${projectId ? 'document,' : ''}discovery_confirmations!inner(actor_name,confirmed_at))`,
  deleted_at: 'is.null',
  order: 'id',
  'open_invitations.state': 'eq.invited',
  'open_invitations.answer_by': `gt.${new Date().toISOString()}`,
  'latest.order': 'revision.desc',
  'latest.limit': '1',
  'confirmed.order': 'revision.desc',
  'confirmed.limit': '1',
});
if (projectId) query.set('id', `eq.${projectId}`);
const rows: BriefRow[] = [];
let page: BriefRow[];
do {
  query.set('offset', String(rows.length));
  page = await call('reading the briefs', `/rest/v1/projects?${query}`, bearer) as BriefRow[];
  rows.push(...page);
} while (page.length > 0);

function printHeader(row: BriefRow) {
  const [{ revision, discovery_confirmations: confirmation }] = row.confirmed;
  print(`${oneLine(row.name)} · ${oneLine(row.organizations.name)}`);
  print(`  project ${row.id}`);
  print(`  confirmed by ${oneLine(confirmation.actor_name)} on ${when(confirmation.confirmed_at)}`);
  if (row.latest[0].revision !== revision) print('  the NGO has changed the brief since then and has not confirmed the change');
}

if (projectId) {
  if (rows.length === 0) throw new Error(`project ${projectId} has no confirmed brief`);
  const [row] = rows;
  const version = briefVersionFrom(row.confirmed[0].revision, row.confirmed[0].document);
  if (version === null) throw new Error(`the brief of project ${projectId} is not in a form this script can read`);
  printHeader(row);
  printBrief(version.document);
} else {
  const confirmedAt = (row: BriefRow) => Date.parse(row.confirmed[0].discovery_confirmations.confirmed_at);
  rows.sort((a, b) => confirmedAt(a) - confirmedAt(b));
  const matched = (row: BriefRow) => row.assigned_volunteer_id !== null || row.open_invitations.length > 0;
  for (const [title, group] of [
    ['No match yet', rows.filter((row) => !matched(row))],
    ['Already matched', rows.filter(matched)],
  ] as const) {
    print(`${title}: ${group.length}\n`);
    for (const row of group) {
      printHeader(row);
      print();
    }
  }
}
