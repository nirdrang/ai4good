import { callerFromAuthAnswer, type Caller } from './caller.ts';
import { staleBriefDetail } from './discovery-brief.ts';
import * as discoveryStream from './discovery-stream.ts';
import type { CallerReads, ReadResult } from './tenant-reads.ts';
import type { PublicProjectReads, PublicProjectSource } from './public-project.ts';
import {
  holdsUnstorableText,
  isRecord,
  parseWriteRefusalKind,
  parseWriteStanding,
  rpcRefusalStatus,
  writePipeline,
  WRITE_ROUTES,
  type SettleDatabase,
  type WriteRouteInput,
  type WriteRouteSpec,
  type WriteStanding,
} from './write-routes.ts';

import type { CoordinatorFunction } from './coordinator.ts';
import type { FileRow } from './discovery-files.ts';
import { requireEnv } from './env.ts';
import { githubApp, githubConfig, type GithubApp } from './github/app.ts';
import { readPublicGithubStats, type PublicGithubStatsResult } from './github/public-stats.ts';
import { githubRepo } from './github/repo.ts';
import type { PassResult, PendingDelivery } from './notifications.ts';
import { publishCloseTag, syncRepo } from './prd/git.ts';
import { prdRelayDeps, type PrdRelayDeps } from './prd/relay.ts';
export { requireEnv } from './env.ts';

export const CORS_HEADERS: Record<string, string> = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': 'authorization, apikey, content-type, x-client-info',
  'access-control-allow-methods': 'POST, OPTIONS',
};

export function json(body: unknown, status: number): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS_HEADERS, 'content-type': 'application/json' },
  });
}

export function empty(status: number): Response {
  return new Response(null, { status, headers: CORS_HEADERS });
}

export function refusal(reason: string, status: number): Response {
  return json({ ok: false, reason }, status);
}

export function edgeHandler(
  name: string,
  handler: (request: Request) => Promise<Response>,
): (request: Request) => Promise<Response> {
  return async (request: Request): Promise<Response> => {
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
    try {
      return await handler(request);
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      return refusal(`${name} could not complete the request: ${detail}`, 502);
    }
  };
}

export type { Caller };

export async function resolveCaller(request: Request, supabaseUrl: string, anonKey: string): Promise<Caller | null> {
  const authorization = request.headers.get('Authorization');
  if (!authorization) return null;

  const response = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: authorization, apikey: anonKey },
  });

  const text = await response.text();
  let user: unknown = null;
  try {
    user = JSON.parse(text) as unknown;
  } catch {
    // Left as `null`, which `callerFromAuthAnswer` reads as no caller. Nothing is judged here.
  }
  return callerFromAuthAnswer(response.status, user);
}

function isIpv4(value: string): boolean {
  const parts = value.split('.');
  return parts.length === 4 && parts.every((part) => /^\d{1,3}$/.test(part) && Number(part) <= 255);
}

function isIpv6(value: string): boolean {
  if (value.split('::').length > 2) return false;
  const abbreviated = value.includes('::');
  const groups = value.split(':').filter((group) => group !== '');
  if (groups.length === 0) return abbreviated;
  const last = groups[groups.length - 1];
  const trailingIpv4 = last.includes('.');
  if (trailingIpv4 && !isIpv4(last)) return false;
  const hexGroups = trailingIpv4 ? groups.slice(0, -1) : groups;
  if (!hexGroups.every((group) => /^[0-9a-fA-F]{1,4}$/.test(group))) return false;
  const count = hexGroups.length + (trailingIpv4 ? 2 : 0);
  return abbreviated ? count < 8 : count === 8;
}

export function callerIp(request: Request): string | null {
  const forwarded = request.headers.get('x-forwarded-for');
  const first = forwarded?.split(',')[0]?.trim();
  if (!first || first === '') return null;
  const candidate = first.startsWith('[') && first.endsWith(']') ? first.slice(1, -1) : first;
  return isIpv4(candidate) || isIpv6(candidate) ? candidate : null;
}

export type RpcOutcome =
  | { ok: true; value: unknown }
  | { ok: false; status: number; message: string; details: string | null; hint: string | null; code: string | null };

async function callDatabaseFunction(name: string, args: Record<string, unknown>): Promise<RpcOutcome> {
  const supabaseUrl = requireEnv('SUPABASE_URL');
  const serviceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY');
  const response = await fetch(`${supabaseUrl}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
    body: JSON.stringify(args),
  });

  const text = await response.text();
  if (!response.ok) {
    let message = text;
    let details: string | null = null;
    let hint: string | null = null;
    let code: string | null = null;
    try {
      const body = JSON.parse(text) as { message?: unknown; details?: unknown; hint?: unknown; code?: unknown };
      if (typeof body.message === 'string') message = body.message;
      if (typeof body.details === 'string') details = body.details;
      if (typeof body.hint === 'string') hint = body.hint;
      if (typeof body.code === 'string') code = body.code;
    } catch {
      // A non-JSON body from PostgREST means something other than a raised exception went wrong;
      // the raw text is then the most informative thing available.
    }
    return { ok: false, status: response.status, message, details, hint, code };
  }

  return { ok: true, value: text === '' ? null : (JSON.parse(text) as unknown) };
}

export function prdServiceRpc(): SettleDatabase {
  return async (name, args) => {
    const outcome = await callDatabaseFunction(name, args);
    if (!outcome.ok) {
      return {
        ok: false,
        message: outcome.message,
        details: outcome.details,
        hint: outcome.hint,
        code: outcome.code,
      };
    }
    return { ok: true, value: outcome.value };
  };
}

export function prdRelay(): PrdRelayDeps {
  return prdRelayDeps({
    rpc: prdServiceRpc(),
    fetch,
    env: {
      PRD_MODEL_BASE_URL: Deno.env.get('PRD_MODEL_BASE_URL'),
      PRD_MODEL: Deno.env.get('PRD_MODEL'),
      PRD_MODEL_API_KEY: Deno.env.get('PRD_MODEL_API_KEY'),
      PRD_GITHUB_ORG: Deno.env.get('PRD_GITHUB_ORG'),
      GITHUB_APP_ID: Deno.env.get('GITHUB_APP_ID'),
      GITHUB_APP_PRIVATE_KEY: Deno.env.get('GITHUB_APP_PRIVATE_KEY'),
    },
  });
}

/** The PRD tables are closed to the browser, so the snapshot read is this service-role call. */
export function readPrdSnapshot(
  actorId: string,
  projectId: string,
  sinceSequence: number | null,
): Promise<RpcOutcome> {
  return callDatabaseFunction('prd_snapshot', {
    p_actor: actorId,
    p_project: projectId,
    p_since_sequence: sinceSequence,
  });
}

export function readScreens(actorId: string, projectId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('screens_read', { p_actor: actorId, p_project: projectId });
}

export function readScreenPreview(actorId: string, projectId: string, screenId: string, revision: number | null): Promise<RpcOutcome> {
  return callDatabaseFunction('screen_preview', { p_actor: actorId, p_project: projectId, p_screen: screenId, p_number: revision });
}

export function readIntakeHome(accountId: string, organizationId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('intake_home', { p_account_id: accountId, p_organization_id: organizationId });
}

export function readMyOrganizations(accountId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('my_organizations', { p_account_id: accountId });
}

export function readNgoCredit(accountId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('ngo_credit', { p_account_id: accountId });
}

export function readVolunteerProfile(accountId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('volunteer_profile', { p_account_id: accountId });
}

export function readVolunteerHome(accountId: string, timeZone: string | null): Promise<RpcOutcome> {
  return callDatabaseFunction('volunteer_home', { p_account_id: accountId, p_time_zone: timeZone });
}

export function markPrdAnswersRead(accountId: string, projectId: string, questionIds: readonly string[]): Promise<RpcOutcome> {
  return callDatabaseFunction('mark_prd_answers_read', { p_account_id: accountId, p_project_id: projectId, p_question_ids: questionIds });
}

export function readMatchLog(accountId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('match_log', { p_account_id: accountId });
}

export function readVolunteerInvitation(accountId: string, matchId: string, timeZone: string | null): Promise<RpcOutcome> {
  return callDatabaseFunction('volunteer_invitation', { p_account_id: accountId, p_match_id: matchId, p_time_zone: timeZone });
}

export function readAccountStatus(accountId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('account_status', { p_account_id: accountId });
}

export function readProjectPage(accountId: string | null, projectId: string): Promise<RpcOutcome> {
  return callDatabaseFunction('project_page', { p_account_id: accountId, p_project_id: projectId });
}

export function moveBuildStage(accountId: string, projectId: string, to: string, note: string | null): Promise<RpcOutcome> {
  return callDatabaseFunction('move_build_stage', { p_project: projectId, p_to: to, p_account_id: accountId, p_note: note });
}

export function readPublicCards(accountId: string | null): Promise<RpcOutcome> {
  return callDatabaseFunction('public_project_cards', { p_account_id: accountId });
}

const PROJECT_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The repository id is GitHub's. The bound project, if any, is a service-role lookup. */
export async function prdProjectForRepo(repoId: number): Promise<string | null> {
  const outcome = await callDatabaseFunction('prd_project_for_repo', { p_repo_id: repoId });
  if (!outcome.ok) throw new Error(outcome.message);
  if (typeof outcome.value !== 'string' || !PROJECT_UUID.test(outcome.value)) return null;
  return outcome.value;
}

/** Reads the bound repository and folds it into the record. A failure is the caller's to log. */
export async function syncPrdFromGithub(
  projectId: string,
): Promise<{ ok: true } | { ok: false; reason: string; status: number }> {
  const configured = githubConfig({
    PRD_GITHUB_ORG: Deno.env.get('PRD_GITHUB_ORG'),
    GITHUB_APP_ID: Deno.env.get('GITHUB_APP_ID'),
    GITHUB_APP_PRIVATE_KEY: Deno.env.get('GITHUB_APP_PRIVATE_KEY'),
  });
  if (!configured.ok) return { ok: false, reason: configured.reason, status: 503 };
  const synced = await syncRepo(projectId, {
    github: githubRepo(configured.config, fetch),
    rpc: callDatabaseFunction,
  });
  if (!synced.ok) return { ok: false, reason: synced.reason, status: 502 };
  return { ok: true };
}

export async function publishPrdCloseTag(projectId: string): Promise<void> {
  const configured = githubConfig({
    PRD_GITHUB_ORG: Deno.env.get('PRD_GITHUB_ORG'),
    GITHUB_APP_ID: Deno.env.get('GITHUB_APP_ID'),
    GITHUB_APP_PRIVATE_KEY: Deno.env.get('GITHUB_APP_PRIVATE_KEY'),
  });
  if (!configured.ok) {
    console.error(`prd close tag: ${configured.reason}`);
    return;
  }
  const published = await publishCloseTag(projectId, {
    github: githubRepo(configured.config, fetch),
    rpc: callDatabaseFunction,
  });
  if (!published.ok) console.error(`prd close tag: ${published.reason}`);
}

let statsApp: GithubApp | null | undefined;

function githubStatsApp(): GithubApp | null {
  if (statsApp !== undefined) return statsApp;
  const configured = githubConfig({
    PRD_GITHUB_ORG: Deno.env.get('PRD_GITHUB_ORG'),
    GITHUB_APP_ID: Deno.env.get('GITHUB_APP_ID'),
    GITHUB_APP_PRIVATE_KEY: Deno.env.get('GITHUB_APP_PRIVATE_KEY'),
  });
  statsApp = configured.ok ? githubApp(configured.config) : null;
  return statsApp;
}

export async function readLinkedGithubStats(userId: string): Promise<PublicGithubStatsResult> {
  const apiBase = Deno.env.get('GITHUB_API_URL')?.trim();
  if (apiBase) return readPublicGithubStats({ userId, fetch, token: null, apiBase });
  const app = githubStatsApp();
  const minted = app ? await app.installationToken(fetch) : null;
  const token = minted?.ok ? minted.token : null;
  return readPublicGithubStats({ userId, fetch, token, apiBase: 'https://api.github.com' });
}

function settledRefusal(value: unknown): string | null {
  if (!isRecord(value) || value.ok !== false || typeof value.kind !== 'string' || typeof value.reason !== 'string') return null;
  return JSON.stringify({ kind: value.kind, reason: value.reason });
}

export function discoveryFileWorker() {
  const key = requireEnv('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY');
  const headers = { apikey: key, authorization: `Bearer ${key}` };
  const objectUrl = (projectId: string, fileId: string) => `${requireEnv('SUPABASE_URL')}/storage/v1/object/discovery-files/${projectId}/${fileId}`;
  return {
    commit: async (fileId: string, action: string, payload: Record<string, unknown>) => {
      const result = await callDatabaseFunction('discovery_file_read', { p_file_id: fileId, p_action: action, p_payload: payload });
      if (!result.ok) throw new Error(result.message);
      return result.value;
    },
    download: (projectId: string, fileId: string) => fetch(objectUrl(projectId, fileId), { headers }),
    upload: (projectId: string, fileId: string, file: File) => fetch(objectUrl(projectId, fileId), {
      method: 'POST', headers: { ...headers, 'content-type': file.type }, body: file,
    }),
    removeUpload: (projectId: string, fileId: string) => fetch(objectUrl(projectId, fileId), { method: 'DELETE', headers }),
    sign: async (projectId: string, fileId: string, expiresInSeconds: number): Promise<string> => {
      const response = await fetch(`${requireEnv('SUPABASE_URL')}/storage/v1/object/sign/discovery-files/${projectId}/${fileId}`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ expiresIn: expiresInSeconds }),
      });
      if (!response.ok) throw new Error(`signing the stored file answered ${response.status}`);
      const { signedURL } = await response.json() as { signedURL: string };
      return `/storage/v1${signedURL}`;
    },
    startRead: (row: FileRow) => fetch(`${requireEnv('SUPABASE_URL')}/functions/v1/discovery-file-read`, {
      method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify(row),
    }).then((response) => response.body?.cancel()),
    admits: (request: Request) => request.headers.get('authorization') === headers.authorization,
  };
}

export function serviceWorker() {
  const key = requireEnv('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY');
  const authorization = `Bearer ${key}`;
  return {
    headers: { apikey: key, authorization },
    admits: (request: Request) => request.headers.get('authorization') === authorization,
  };
}

export function coordinatorWorker() {
  const { headers, admits } = serviceWorker();
  return {
    call: (name: CoordinatorFunction, args: Record<string, unknown>) => callDatabaseFunction(name, args),
    kick: (projectId: string) => fetch(`${requireEnv('SUPABASE_URL')}/functions/v1/coordinator-turn`, {
      method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ projectId }),
    }).then((response) => response.body?.cancel()),
    admits,
  };
}

export function notificationWorker() {
  const call = async (name: 'claim_notification_deliveries' | 'apply_delivery_results', args: Record<string, unknown>) => {
    const outcome = await callDatabaseFunction(name, args);
    if (!outcome.ok) throw new Error(`${name} answered ${outcome.status}: ${outcome.message}`);
    return outcome.value;
  };
  return {
    admits: serviceWorker().admits,
    pending: async () => await call('claim_notification_deliveries', {}) as PendingDelivery[],
    applyPassResults: async (results: PassResult[], processEpoch: string) => {
      await call('apply_delivery_results', { p_results: results, p_epoch: processEpoch });
    },
  };
}

export function rpcRefusal(outcome: Extract<RpcOutcome, { ok: false }>): Response {
  const status = rpcRefusalStatus(outcome);
  const kind = status === 409 ? parseWriteRefusalKind(outcome.details) : 'refused';
  const stale = kind === 'stale-revision' ? staleBriefDetail(outcome.hint) : null;
  return json({ ok: false, kind, reason: outcome.message, ...(stale ?? {}) }, status);
}

async function loadWriteStanding(
  accountId: string,
  organizationId: string | null,
  subjectAccountId: string | null,
): Promise<WriteStanding> {
  const outcome = await callDatabaseFunction('write_standing', {
    p_account_id: accountId,
    p_org_id: organizationId,
    p_subject_account_id: subjectAccountId,
  });
  if (!outcome.ok) return { kind: 'unreadable', detail: `write_standing answered ${outcome.status}: ${outcome.message}` };
  return parseWriteStanding(outcome.value);
}

const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function writeRoute<Args extends Record<string, unknown>, Input extends WriteRouteInput = WriteRouteInput>(
  spec: WriteRouteSpec<Args, Input>,
): (request: Request) => Promise<Response> {
  if (!(spec.name in WRITE_ROUTES)) throw new Error(`${spec.name} is not a row of WRITE_ROUTES, so it cannot be served`);
  const route = WRITE_ROUTES[spec.name];
  if (route.surface.kind !== 'edge') throw new Error(`${spec.name} is a stand-in row of WRITE_ROUTES and has no deployed function`);
  const rpc = route.surface.rpc;
  const SUPABASE_URL = requireEnv('SUPABASE_URL');
  const ANON_KEY = requireEnv('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEY');

  return edgeHandler(spec.name, async (request: Request): Promise<Response> => {
    if (request.method !== 'POST') return refusal(`${spec.name} accepts POST only`, 405);

    const caller = await resolveCaller(request, SUPABASE_URL, ANON_KEY);
    if (!caller) return refusal(`authenticate before calling ${spec.name}`, 401);

    const body = spec.readBody ? await spec.readBody(request) : await readJsonBody(request);
    if (!body.ok) return json({ ok: false, kind: 'kind' in body ? body.kind : 'invalid-request', reason: body.reason }, 'status' in body ? body.status ?? 400 : 400);
    if (holdsUnstorableText(body.value)) return json({ ok: false, kind: 'invalid-request', reason: 'the request text contains a NUL character or a broken character, which cannot be stored' }, 400);

    const target = spec.target ? spec.target(body.value) : null;
    const subject = spec.subject ? spec.subject(body.value) : null;
    const from = spec.from ? spec.from(body.value) : null;
    for (const [what, value] of [['organisation', target], ['account', subject], ['from', from]] as const) {
      if (value !== null && !UUID_SHAPE.test(value)) {
        return json({ ok: false, kind: 'invalid-request', reason: `the ${what} id ${JSON.stringify(value)} is not a well-formed id` }, 400);
      }
    }

    const standing = await loadWriteStanding(caller.id, target, subject);
    let decision = writePipeline(spec, { caller, standing, body: body.value, target, subject, ip: callerIp(request) });
    if (decision.ok && spec.prepare) {
      decision = await spec.prepare(
        caller,
        decision.args,
        callerReads(SUPABASE_URL, ANON_KEY, request.headers.get('Authorization')!),
        discoveryStream.wantsEventStream(request.headers.get('Accept')),
      );
    }
    if (!decision.ok) {
      return json({ ok: false, kind: decision.kind, reason: decision.reason }, decision.status);
    }

    let outcome = await callDatabaseFunction(rpc, decision.args);
    if (!outcome.ok) {
      await spec.commitRefused?.(decision.args);
      return rpcRefusal(outcome);
    }

    if (spec.settle?.uiStream && discoveryStream.wantsEventStream(request.headers.get('Accept'))) {
      const settle = spec.settle;
      const uiStream = settle.uiStream!;
      const reserved = outcome.value;
      const args = decision.args;
      let cancelled = false;
      let work: Promise<void> = Promise.resolve();
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          const encoder = new TextEncoder();
          const emit = (chunk: unknown) => {
            if (cancelled) return;
            controller.enqueue(encoder.encode(`data: ${JSON.stringify(chunk)}\n\n`));
          };
          work = (async () => {
            try {
              const acted = await uiStream(reserved, args, emit, () => cancelled);
              if (acted.failure !== null && !cancelled) emit({ type: 'error', errorText: acted.failure });
            } catch (error) {
              if (!cancelled) emit({ type: 'error', errorText: error instanceof Error ? error.message : String(error) });
            } finally {
              if (!cancelled) {
                controller.enqueue(encoder.encode('data: [DONE]\n\n'));
                controller.close();
              }
            }
          })();
        },
        cancel() {
          cancelled = true;
          EdgeRuntime.waitUntil(work);
        },
      });
      return new Response(body, { headers: { ...CORS_HEADERS, ...discoveryStream.DISCOVERY_STREAM_HEADERS } });
    }

    if (spec.settle?.stream && discoveryStream.wantsEventStream(request.headers.get('Accept'))) {
      const settle = spec.settle;
      const streamAct = settle.stream!;
      const reserved = outcome.value;
      const args = decision.args;
      const head = settle.streamHead?.(reserved, args) ?? null;
      const abort = new AbortController();
      let cancelled = false;
      let work: Promise<void>;
      const body = new ReadableStream<Uint8Array>({
        start(controller) {
          const encoder = new TextEncoder();
          const emit = (line: string) => { if (!cancelled) controller.enqueue(encoder.encode(line)); };
          work = (async () => {
            const messageId = head?.messageId ?? crypto.randomUUID();
            const textId = head?.textId ?? messageId;
            emit(discoveryStream.start(messageId));
            emit(discoveryStream.textStart(textId));
            try {
              if (head?.replay) {
                if (head.replay.text.length > 0) emit(discoveryStream.textDelta(textId, head.replay.text));
                emit(discoveryStream.textEnd(textId));
                for (const part of head.replay.parts) emit(discoveryStream.dataPart(part));
              } else {
                if (head?.prefix) emit(discoveryStream.textDelta(textId, head.prefix));
                const acted = await streamAct(reserved, args, (delta) => emit(discoveryStream.textDelta(textId, delta)), abort.signal);
                if (acted.suffix) emit(discoveryStream.textDelta(textId, acted.suffix));
                emit(discoveryStream.textEnd(textId));
                if (acted.failure !== null) emit(discoveryStream.error(acted.failure));
                if (!acted.skipSettle && acted.args !== null) {
                  const settled = await callDatabaseFunction(settle.rpc, acted.args);
                  if (!settled.ok) emit(discoveryStream.error(settled.message));
                  else {
                    const refused = settledRefusal(settled.value);
                    if (refused !== null) emit(discoveryStream.error(refused));
                    else if (acted.failure === null && acted.tail) {
                      for (const part of acted.tail) emit(discoveryStream.dataPart(part));
                    } else if (acted.failure === null) emit(discoveryStream.dataTurn({ ok: true, ...(spec.render ? spec.render(settled.value) : {}) }));
                  }
                } else if (acted.failure === null) emit(discoveryStream.error('the provider outcome is uncertain'));
              }
            } catch (error) {
              emit(discoveryStream.error(error instanceof Error ? error.message : String(error)));
            } finally {
              emit(discoveryStream.finish());
              emit(discoveryStream.done());
              if (!cancelled) controller.close();
            }
          })();
        },
        cancel() {
          cancelled = true;
          abort.abort();
          EdgeRuntime.waitUntil(work);
        },
      });
      return new Response(body, { headers: { ...CORS_HEADERS, ...discoveryStream.DISCOVERY_STREAM_HEADERS } });
    }
    if (spec.settle) {
      const acted = await spec.settle.act(outcome.value, decision.args, callDatabaseFunction);
      if (acted.skipSettle) {
        const reserved = isRecord(outcome.value) ? { ...outcome.value, allowance: outcome.value.allowance ?? null } : {};
        return json({ ok: true, ...(spec.render ? spec.render(reserved) : {}) }, 200);
      }
      if (acted.args === null) return refusal(acted.failure ?? 'the provider outcome is uncertain', acted.status ?? 502);
      outcome = await callDatabaseFunction(spec.settle.rpc, acted.args);
      if (!outcome.ok) return rpcRefusal(outcome);
      if (acted.failure !== null) return refusal(acted.failure, acted.status ?? 502);
    }
    return json({ ok: true, ...(spec.render ? spec.render(outcome.value) : {}) }, 200);
  });
}

async function restJson<Row>(url: string, init: RequestInit): Promise<ReadResult<Row>> {
  const response = await fetch(url, init);
  const text = await response.text();
  if (!response.ok) {
    console.error(`restJson ${response.status} ${url}: ${text}`);
    return { ok: false, detail: text };
  }
  try {
    const parsed: unknown = JSON.parse(text);
    if (!Array.isArray(parsed)) return { ok: false, detail: text };
    return { ok: true, rows: parsed as Row[] };
  } catch {
    return { ok: false, detail: text };
  }
}

export function callerReads(supabaseUrl: string, anonKey: string, authorization: string): CallerReads {
  const headers = { apikey: anonKey, Authorization: authorization, Accept: 'application/json' };
  const base = `${supabaseUrl.replace(/\/$/, '')}/rest/v1`;
  return {
    discoveryFilesOf: async (projectId) => {
      const response = await fetch(`${base}/rpc/viewer_discovery_files`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ p_project_id: projectId }),
      });
      const text = await response.text();
      if (!response.ok) return { ok: false, detail: text };
      try { return { ok: true, rows: JSON.parse(text) }; }
      catch { return { ok: false, detail: text }; }
    },
    sampleDataAgreementNeeded: async (projectId) => {
      const response = await fetch(`${base}/rpc/viewer_sample_data_agreement_needed`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ p_project_id: projectId }),
      });
      const text = await response.text();
      if (!response.ok || (text !== 'true' && text !== 'false')) return { ok: false, detail: text };
      return { ok: true, value: text === 'true' };
    },
    projectFile: async (fileId) => {
      const response = await fetch(`${base}/rpc/viewer_project_file`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ p_file_id: fileId }),
      });
      const text = await response.text();
      if (!response.ok) return { ok: false, detail: text };
      try { return { ok: true, value: JSON.parse(text) }; }
      catch { return { ok: false, detail: text }; }
    },
    discoveryTurnsOf: (projectId) =>
      restJson(`${base}/discovery_turns?project_id=eq.${encodeURIComponent(projectId)}&order=seq`, { headers }),
    discoveryScopesOf: (projectId) =>
      restJson(`${base}/discovery_scopes?project_id=eq.${encodeURIComponent(projectId)}&order=version`, { headers }),
    discoveryBriefOf: async (projectId) => {
      const response = await fetch(`${base}/rpc/viewer_discovery_brief`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ p_project_id: projectId }),
      });
      const text = await response.text();
      if (!response.ok) return { ok: false, detail: text };
      try { return { ok: true, value: JSON.parse(text) }; }
      catch { return { ok: false, detail: text }; }
    },
    discoveryAllowance: async (organizationId) => {
      const response = await fetch(`${base}/rpc/viewer_discovery_allowance`, {
        method: 'POST', headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify({ p_organization_id: organizationId }),
      });
      const text = await response.text();
      if (!response.ok) return { ok: false, detail: text };
      try { return { ok: true, value: JSON.parse(text) }; }
      catch { return { ok: false, detail: text }; }
    },
    need: (projectId) =>
      restJson(
        `${base}/need_intakes?project_id=eq.${encodeURIComponent(projectId)}&select=project_id,description,urgency,stage,cause_labels,tier2_classified_at,submitted_at,updated_at`,
        { headers },
      ),
    organization: (organizationId) =>
      restJson(
        `${base}/organizations?id=eq.${encodeURIComponent(organizationId)}&select=id,name,mission,country,website,logo`,
        { headers },
      ),
    seatsOf: (organizationId) =>
      restJson(
        `${base}/org_memberships?org_id=eq.${encodeURIComponent(organizationId)}&select=account_id,role`,
        { headers },
      ),
    projectsOf: (organizationId) =>
      restJson(
        `${base}/projects?org_id=eq.${encodeURIComponent(organizationId)}&select=id,name,assigned_volunteer_id,discovery_declines(cause,reason,reshaping,declined_at)`,
        { headers },
      ),
    project: (projectId) =>
      restJson(
        `${base}/projects?id=eq.${encodeURIComponent(projectId)}&select=id,name,org_id,assigned_volunteer_id,funded_at`,
        { headers },
      ),
    discoveryUsage: async (accountId: string, organizationId: string, projectId: string): Promise<unknown> => {
      const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? Deno.env.get('SUPABASE_SECRET_KEY');
      if (!serviceKey) return null;
      try {
        const response = await fetch(`${base}/rpc/discovery_usage`, {
          method: 'POST',
          headers: {
            apikey: serviceKey,
            Authorization: `Bearer ${serviceKey}`,
            'content-type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            p_account_id: accountId,
            p_organization_id: organizationId,
            p_project_id: projectId,
          }),
        });
        if (!response.ok) return null;
        return JSON.parse(await response.text()) as unknown;
      } catch {
        return null;
      }
    },
  };
}

export function publicProjectReads(): PublicProjectReads {
  const supabaseUrl = requireEnv('SUPABASE_URL');
  const serviceRoleKey = requireEnv('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEY');
  const url = `${supabaseUrl.replace(/\/$/, '')}/rest/v1/rpc/read_public_project`;
  const headers = {
    'content-type': 'application/json',
    apikey: serviceRoleKey,
    Authorization: `Bearer ${serviceRoleKey}`,
  };
  return {
    source: (projectId) =>
      restJson<PublicProjectSource>(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({ p_project_id: projectId }),
      }),
  };
}

export async function readJsonBody(request: Request): Promise<{ ok: true; value: Record<string, unknown> } | { ok: false; reason: string }> {
  let text: string;
  try {
    text = await request.text();
  } catch {
    return { ok: false, reason: 'the request body could not be read' };
  }
  if (text.trim() === '') return { ok: true, value: {} };
  try {
    const parsed = JSON.parse(text) as unknown;
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
      return { ok: false, reason: 'the request body must be a JSON object' };
    }
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch {
    return { ok: false, reason: 'the request body is not valid JSON' };
  }
}
