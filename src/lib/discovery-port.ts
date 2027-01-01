import { DefaultChatTransport } from "ai";
import type { DiscoveryPort, Result, ServerChange } from "../components/discovery/port";
import type { DiscoveryFile, DiscoveryRefusal, DiscoveryState, DiscoveryUIMessage } from "./discovery-stream";
import { SAMPLE_DATA_AGREEMENT } from "../../supabase/functions/_shared/acknowledgment-copy.ts";
import { AI_UNAVAILABLE } from "../../supabase/functions/_shared/ai-unavailable.ts";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

const LOAD_TIMEOUT_MS = 30_000;
const FILE_MAX_BYTES = 10 * 1024 * 1024;

const STREAM_END = "data: [DONE]\n\n";

function parsed(text: string): unknown {
  try { return JSON.parse(text); } catch { return null; }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function openingRuns(read: Record<string, unknown>): boolean {
  const turns = record(read.conversation) && Array.isArray(read.conversation.turns) ? read.conversation.turns : [];
  return turns.some((turn) => record(turn) && turn.billing === "opening" && turn.status === "open");
}

export function discoveryRefusal(value: unknown): DiscoveryRefusal {
  if (record(value) && typeof value.kind !== "string" && typeof value.reason === "string") {
    try {
      const nested: unknown = JSON.parse(value.reason);
      if (record(nested) && typeof nested.kind === "string" && typeof nested.reason === "string") return discoveryRefusal(nested);
    } catch {}
  }
  if (record(value) && typeof value.reason === "string") {
    return { kind: typeof value.kind === "string" ? value.kind : "refused", reason: value.reason };
  }
  return { kind: "request-failed", reason: typeof value === "string" && value ? value : "The planning chat did not respond as expected." };
}

export function parseDiscoveryResponse<T>(text: string, field: string, accepts: (value: unknown) => value is T): Result<T> {
  let body: unknown;
  try { body = JSON.parse(text); } catch { return { ok: false, refusal: discoveryRefusal(text) }; }
  if (!record(body) || body.ok !== true) return { ok: false, refusal: discoveryRefusal(body) };
  if (!accepts(body[field])) return { ok: false, refusal: discoveryRefusal(null) };
  return { ok: true, value: body[field] };
}

function readAnswer(status: number, text: string): Result<DiscoveryState> {
  const result = parseDiscoveryResponse(text, "state", isDiscoveryState);
  if (result.ok || result.refusal.kind !== "refused" || status === 400 || status === 404) return result;
  return { ok: false, refusal: { ...result.refusal, kind: "request-failed" } };
}

export function isDiscoveryState(value: unknown): value is DiscoveryState {
  return record(value) && record(value.project) && typeof value.project.title === "string"
    && typeof value.project.organizationName === "string" && typeof value.project.funded === "boolean"
    && record(value.brief) && typeof value.brief.revision === "number" && Array.isArray(value.brief.topics)
    && Array.isArray(value.brief.questions) && Array.isArray(value.transcript) && Array.isArray(value.files)
    && typeof value.sampleDataAgreementNeeded === "boolean"
    && record(value.usage) && typeof value.usage.dailyLeft === "number"
    && ["free", "paid", "unavailable"].includes(String(value.usage.nextReply))
    && (value.confirmation === null || (record(value.confirmation) && typeof value.confirmation.revision === "number"))
    && (value.frozen == null || (record(value.frozen) && typeof value.frozen.laterChanges === "boolean" && typeof value.frozen.planReady === "boolean"));
}

export function filesReading(files: readonly DiscoveryFile[]): boolean {
  return files.some((file) => file.status.kind === "reading");
}

export function discoveryPort(scope: { organizationId: string; projectId: string }): DiscoveryPort {
  const url = (name: string) => `${supabaseUrl().replace(/\/$/, "")}/functions/v1/${name}`;
  const listeners = new Set<(change: ServerChange) => void>();
  let state: DiscoveryState | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let loading: Promise<Result<DiscoveryState>> | null = null;

  async function headers(): Promise<Record<string, string>> {
    const { data } = await getSupabase().auth.getSession();
    if (!data.session) throw new Error(JSON.stringify({ kind: "signed-out", reason: "Sign in to open the planning chat." }));
    return { Authorization: `Bearer ${data.session.access_token}`, apikey: supabasePublishableKey() };
  }

  async function request(name: string, body: Record<string, unknown> | FormData, signal?: AbortSignal): Promise<Response> {
    const expired = signal && new Promise<never>((_, reject) => { signal.addEventListener("abort", () => reject(signal.reason), { once: true }); });
    const auth = await (expired ? Promise.race([headers(), expired]) : headers());
    return fetch(url(name), { method: "POST", signal, headers: body instanceof FormData ? auth : { ...auth, "Content-Type": "application/json" },
      body: body instanceof FormData ? body : JSON.stringify({ ...body, ...scope }) });
  }

  function announce(next: DiscoveryState) {
    for (const listener of listeners) listener(next);
  }

  function schedule() {
    clearTimeout(timer);
    timer = undefined;
    if (listeners.size > 0 && state && filesReading(state.files)) {
      timer = setTimeout(() => { void refresh(); }, 1_000);
    }
  }

  async function load(): Promise<Result<DiscoveryState>> {
    if (loading) return loading;
    loading = (async (): Promise<Result<DiscoveryState>> => {
      let response = await request("discovery-conversation", {}, AbortSignal.timeout(LOAD_TIMEOUT_MS));
      let text = await response.text();
      const body = parsed(text);
      let ask = response.ok && record(body) && body.ok === true && body.brief === null;
      while (ask) {
        ask = false;
        const opening = await request("discovery-message", { mode: "opening", message: "", answers: [], expectedCharge: "free", userMessageId: `opening-${scope.projectId}` });
        const output = await opening.text();
        const refusal = parsed(output);
        const closedElsewhere = opening.status === 409 && record(refusal) && refusal.kind === "turn-not-open";
        if (!opening.ok && !closedElsewhere) return readAnswer(opening.status, output);
        if (output.includes('"type":"error"')) return { ok: false, refusal: discoveryRefusal("The opening reply did not finish. Reload to try again.") } as Result<DiscoveryState>;
        response = await request("discovery-conversation", {}, AbortSignal.timeout(LOAD_TIMEOUT_MS));
        text = await response.text();
        const read = parsed(text);
        if (closedElsewhere && record(read) && read.brief === null) {
          ask = openingRuns(read);
          if (!ask) return { ok: false, refusal: AI_UNAVAILABLE };
        }
      }
      const result = readAnswer(response.status, text);
      if (result.ok) state = result.value;
      if (result.ok && result.value.frozen) announce(result.value);
      schedule();
      return result;
    })().catch((error: unknown): Result<DiscoveryState> => ({ ok: false, refusal: errorRefusal(error) }));
    try { return await loading; } finally { loading = null; }
  }

  async function refresh() {
    const result = await load();
    if (result.ok) announce(result.value);
    schedule();
  }

  async function write<T>(name: string, body: Record<string, unknown> | FormData, field: string): Promise<Result<T>> {
    try {
      const response = await request(name, body);
      const result = parseDiscoveryResponse<T>(await response.text(), field, (value): value is T => record(value));
      await refresh();
      return result;
    } catch (error) { return { ok: false, refusal: errorRefusal(error) }; }
  }

  return {
    load,
    chat: new DefaultChatTransport<DiscoveryUIMessage>({
      api: url("discovery-message"), headers: async () => ({ ...await headers(), Accept: "text/event-stream" }),
      prepareSendMessagesRequest: ({ body, messages }) => ({ body: { ...body, ...scope, userMessageId: messages.at(-1)?.id } }),
      fetch: async (input, init) => {
        const response = await fetch(input, init);
        if (!response.ok) {
          void refresh();
          const result = parseDiscoveryResponse(await response.text(), "state", isDiscoveryState);
          if (!result.ok) throw new Error(JSON.stringify(response.status >= 500 && result.refusal.kind === "refused" ? { ...result.refusal, kind: "request-failed" } : result.refusal));
        }
        if (!response.body) return response;
        const decoder = new TextDecoder();
        let end = "";
        const body = response.body.pipeThrough(new TransformStream<Uint8Array, Uint8Array>({
          transform(chunk, controller) {
            end = (end + decoder.decode(chunk, { stream: true })).slice(-STREAM_END.length);
            controller.enqueue(chunk);
          },
          flush(controller) {
            void refresh();
            if (end !== STREAM_END) controller.error(new TypeError("The reply ended early."));
          },
        }));
        return new Response(body, { status: response.status, headers: response.headers });
      },
    }),
    async addFile(file, { agreed }) {
      if (file.size > FILE_MAX_BYTES) return { ok: false, refusal: { kind: "file-too-large", reason: "Choose a file of 10 MB or less." } };
      const form = new FormData();
      form.set("organizationId", scope.organizationId);
      form.set("projectId", scope.projectId);
      form.set("file", file);
      form.set("fileName", encodeURIComponent(file.name));
      if (agreed) form.set("agreementVersion", SAMPLE_DATA_AGREEMENT.version);
      return write("discovery-file", form, "file");
    },
    removeFile: (fileId) => write("discovery-file", { action: "remove", fileId }, "file"),
    subscribe(listener) {
      listeners.add(listener);
      schedule();
      return () => { listeners.delete(listener); schedule(); };
    },
    saveBriefEdit: (input) => write("discovery-brief", { action: "edit", ...input }, "brief"),
    acceptSuggestion: (input) => write("discovery-brief", { action: "accept", ...input }, "brief"),
    undoSuggestion: (input) => write("discovery-brief", { action: "undo", ...input }, "brief"),
    askTopic: (input) => write("discovery-brief", { action: "ask", ...input }, "brief"),
    removeCauseLabel: (input) => write("discovery-brief", { action: "remove-label", ...input }, "brief"),
    finish: (input) => write("discovery-brief", { action: "finish", ...input }, "confirmation"),
    publish: (input) => write("discovery-brief", { action: "publish", ...input }, "published"),
  };
}

function errorRefusal(error: unknown): DiscoveryRefusal {
  const text = error instanceof Error ? error.message : String(error);
  try { return discoveryRefusal(JSON.parse(text)); } catch { return discoveryRefusal(text); }
}
