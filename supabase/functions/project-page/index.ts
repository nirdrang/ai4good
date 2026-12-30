import { PROJECT_NOT_PUBLIC, publicProjectAnswer } from '../_shared/public-project.ts';
import { projectPageSnapshot, type ProjectPageFacts } from '../_shared/project-page.ts';
import {
  edgeHandler,
  json,
  publicProjectReads,
  readJsonBody,
  readProjectPage,
  refusal,
  requireEnv,
  resolveCaller,
} from '../_shared/edge.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidField(body: Record<string, unknown>, name: string): string | null {
  const value = typeof body[name] === 'string' ? (body[name] as string).trim() : '';
  return UUID.test(value) ? value.toLowerCase() : null;
}

Deno.serve(edgeHandler('project-page', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('project-page accepts POST only', 405);

  const body = await readJsonBody(request);
  if (!body.ok) return refusal(body.reason, 400);
  const organizationId = uuidField(body.value, 'organizationId');
  const projectId = uuidField(body.value, 'projectId');
  if (organizationId === null || projectId === null) {
    return refusal('a project page must name its organisation and project as uuids', 400);
  }

  const answer = await publicProjectAnswer(projectId, publicProjectReads());
  if (answer.status !== 200) return json(answer.body, answer.status);

  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  const facts = await readProjectPage(caller?.id ?? null, projectId);
  if (!facts.ok) throw new Error(facts.message);
  const read = facts.value as ProjectPageFacts | null;
  if (read === null || read.organizationId !== organizationId) return json(PROJECT_NOT_PUBLIC.body, PROJECT_NOT_PUBLIC.status);

  const { ok: _ok, ...view } = answer.body;
  return json({ ok: true, ...projectPageSnapshot(view, read) }, 200);
}));
