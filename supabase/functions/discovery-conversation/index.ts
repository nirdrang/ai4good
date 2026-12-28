import { screenUsage } from '../_shared/discovery-reply.ts';
import { conversationAnswer } from '../_shared/discovery-turn.ts';
import { uuidField } from '../_shared/write-routes.ts';
import { callerReads, discoveryFileWorker, edgeHandler, json, readJsonBody, refusal, requireEnv, resolveCaller } from '../_shared/edge.ts';
import { screenFile } from '../_shared/discovery-files.ts';
import { needIntakeAnswer } from '../_shared/need-intake.ts';
import { TENANT_NOT_FOUND } from '../_shared/tenant-reads.ts';

const SUPABASE_URL = requireEnv('SUPABASE_URL');
const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

Deno.serve(edgeHandler('discovery-conversation', async (request: Request): Promise<Response> => {
  if (request.method !== 'POST') return refusal('discovery-conversation accepts POST only', 405);
  const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
  if (!caller) return refusal('authenticate before reading a Discovery conversation', 401);
  const body = await readJsonBody(request);
  if (!body.ok) return refusal(body.reason, 400);
  const projectId = uuidField(body.value.projectId);
  if (projectId === null) return refusal('a Discovery conversation must name the project as a uuid', 400);
  const reads = callerReads(SUPABASE_URL, ANON_KEY, request.headers.get('Authorization')!);
  const project = await reads.project(projectId);
  if (!project.ok) throw new Error('The Discovery project could not be read.');
  const source = project.rows[0];
  if (source === undefined) return json(TENANT_NOT_FOUND.body, TENANT_NOT_FOUND.status);
  const organization = await reads.organization(source.org_id);
  if (!organization.ok) throw new Error('The Discovery organisation could not be read.');
  if (organization.rows[0] === undefined) return json(TENANT_NOT_FOUND.body, TENANT_NOT_FOUND.status);
  const before = await reads.discoveryFilesOf!(projectId);
  const answer = await conversationAnswer(reads, projectId);
  if (answer.status !== 200) return json(answer.body, answer.status);
  const usage = source === undefined ? null : screenUsage(await reads.discoveryUsage(caller.id, source.org_id, projectId));
  const files = answer.body.frozen === null ? before : await reads.discoveryFilesOf!(projectId);
  if (!files.ok) throw new Error(files.detail);
  const sampleDataAgreement = await reads.sampleDataAgreementNeeded!(projectId);
  if (!sampleDataAgreement.ok) throw new Error(sampleDataAgreement.detail);
  for (const file of files.rows) {
    if (file.status === 'reading' && Date.parse(file.heartbeat) < Date.now() - 5 * 60 * 1000) {
      EdgeRuntime.waitUntil(discoveryFileWorker().startRead(file));
    }
  }
  const need = await needIntakeAnswer(reads, projectId);
  if (need.status !== 200) return json(need.body, need.status);
  const filesView = files.rows.map(screenFile);
  const intake = need.body.need.description?.trim();
  const transcript: unknown[] = intake ? [{ id: 'intake', role: 'user', parts: [{ type: 'text', text: `From your request\n\n${intake}` }] }] : [];
  const lines = [...answer.body.lines];
  for (const turn of answer.body.conversation.turns) {
    while (lines.length > 0 && Number(lines[0].id.replace('you-', '')) <= turn.baseRevision) transcript.push(lines.shift());
    if (turn.status !== 'settled') continue;
    if (turn.billing !== 'opening') transcript.push({ id: turn.userMessageId, role: 'user', parts: [{ type: 'text', text: turn.userMessage }] });
    if (turn.assistantUI !== null) transcript.push(turn.assistantUI);
    else if (turn.assistantMessage) transcript.push({ id: `${turn.id}:assistant`, role: 'assistant', parts: [{ type: 'text', text: turn.assistantMessage }] });
  }
  transcript.push(...lines);
  return json({ ...answer.body, ...(usage === null ? {} : { usage }), files: filesView,
    state: { project: { title: source.name, organizationName: organization.rows[0].name, funded: source.funded_at != null },
      transcript, brief: answer.body.brief, files: filesView, sampleDataAgreementNeeded: sampleDataAgreement.value, usage, confirmation: answer.body.confirmation, frozen: answer.body.frozen,
      published: answer.body.published !== null, ...(answer.body.published === null ? {} : { publishedBrief: answer.body.published }) } }, answer.status);
}));
