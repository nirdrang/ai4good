import { edgeHandler, json, readPublicCards, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

type CardRow = {
  project_id: string; title: string; description: string; urgency: string | null; organization_name: string;
  state: 'intake' | 'open'; posted_at: string; mine: boolean;
};

Deno.serve(edgeHandler('public-projects', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('public-projects accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  const rows = await readPublicCards(caller?.id ?? null);
  if (!rows.ok) throw new Error(rows.message);
  const cards = (rows.value as CardRow[]).map((row) => ({
    id: row.project_id, title: row.title, description: row.description, urgency: row.urgency,
    orgName: row.organization_name, state: row.state, postedAt: new Date(row.posted_at).toISOString(), mine: row.mine,
  }));
  return json({ ok: true, cards }, 200);
}));
