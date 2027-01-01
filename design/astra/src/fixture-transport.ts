import type { ChatTransport, UIMessageChunk } from "ai";
import type { DiscoveryRequestBody, DiscoveryUIMessage } from "../../../src/lib/discovery-stream";
import { type AppliedTurn, type FixtureWorld } from "./fixture-world";
import { MODEL_CALL_PROBE, type ModelCall, type Pace } from "./givens";

function refusalError(kind: string, reason: string): Error {
  return new Error(JSON.stringify({ kind, reason }));
}

function requestOf(body: unknown): DiscoveryRequestBody {
  if (body === null || typeof body !== "object") {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  const value = body as Partial<DiscoveryRequestBody>;
  if (typeof value.organizationId !== "string" || value.organizationId.length === 0) {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  if (typeof value.projectId !== "string" || value.projectId.length === 0) {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  if (value.mode !== "answer") {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  if (value.expectedCharge !== "free" && value.expectedCharge !== "paid") {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  if (typeof value.message !== "string" || !Array.isArray(value.answers)) {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  for (const answer of value.answers) {
    if (
      answer === null ||
      typeof answer !== "object" ||
      typeof answer.questionId !== "string" ||
      typeof answer.choice !== "string" ||
      typeof answer.text !== "string" ||
      typeof answer.certain !== "boolean"
    ) {
      throw refusalError("invalid-request", "The reply needs a project.");
    }
  }
  if (
    value.aboutFileId !== undefined &&
    (typeof value.aboutFileId !== "string" || value.message.trim().length === 0 || value.answers.length > 0)
  ) {
    throw refusalError("invalid-request", "The reply needs a project.");
  }
  return {
    organizationId: value.organizationId,
    projectId: value.projectId,
    message: value.message,
    mode: value.mode,
    expectedCharge: value.expectedCharge,
    answers: value.answers,
    ...(value.aboutFileId !== undefined ? { aboutFileId: value.aboutFileId } : {}),
  };
}

export async function reportModelCall(kind: ModelCall): Promise<void> {
  const probe = (globalThis as Record<string, unknown>)[MODEL_CALL_PROBE];
  if (typeof probe === "function") await probe(kind);
}

function pause(ms: number, signal: AbortSignal | undefined): Promise<void> {
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, ms);
    signal?.addEventListener(
      "abort",
      () => {
        clearTimeout(timer);
        resolve();
      },
      { once: true },
    );
  });
}

function textPieces(reply: string, pace: Pace): string[] {
  return pace === "demo" ? reply.split(/(?<= )/) : [reply];
}

function streamTurn(
  pace: Pace,
  signal: AbortSignal | undefined,
  turn: AppliedTurn,
): ReadableStream<UIMessageChunk> {
  const pieces = textPieces(turn.reply, pace);
  const tail = turn.parts.filter((part) => part.type !== "text");
  return new ReadableStream<UIMessageChunk>({
    async start(controller) {
      const send = (chunk: UIMessageChunk) => controller.enqueue(chunk);
      send({ type: "start", messageId: turn.assistantId });
      send({ type: "text-start", id: "reply" });
      for (const piece of pieces) {
        if (signal?.aborted) {
          send({ type: "abort" });
          controller.close();
          return;
        }
        send({ type: "text-delta", id: "reply", delta: piece });
        if (pace === "demo") await pause(35, signal);
      }
      send({ type: "text-end", id: "reply" });
      for (const part of tail) {
        if (
          part.type === "data-question" ||
          part.type === "data-filed" ||
          part.type === "data-file-corrected" ||
          part.type === "data-charge" ||
          part.type === "data-ready"
        ) {
          send({ type: part.type, data: part.data });
        }
      }
      send({ type: "data-brief", data: turn.brief, transient: true });
      send({ type: "data-usage", data: turn.usage, transient: true });
      send({ type: "finish" });
      controller.close();
    },
  });
}

export type ProjectScope = Pick<DiscoveryRequestBody, "organizationId" | "projectId">;

export class FixtureChatTransport implements ChatTransport<DiscoveryUIMessage> {
  constructor(
    private readonly world: FixtureWorld,
    private readonly pace: Pace,
    private readonly scope: ProjectScope,
    private readonly cutsReply = false,
  ) {}

  async sendMessages(
    options: Parameters<ChatTransport<DiscoveryUIMessage>["sendMessages"]>[0],
  ): Promise<ReadableStream<UIMessageChunk>> {
    const request = requestOf({ ...(options.body as object | undefined), ...this.scope });
    const release = this.world.reserveHold(request);
    const ms = { test: 20, demo: 650, slow: 3000 }[this.pace];
    this.world.openTurn({ messages: options.messages, request }, ms);
    await pause(ms, options.abortSignal);
    release();
    if (options.abortSignal?.aborted) throw new DOMException("The request was stopped.", "AbortError");
    const turned = this.world.applyTurn({ messages: options.messages, request });
    if (!turned.ok) throw refusalError(turned.refusal.kind, turned.refusal.reason);
    if (this.cutsReply) throw new TypeError("network error");
    await reportModelCall("chat-turn");
    return streamTurn(this.pace, options.abortSignal, turned.value);
  }

  async reconnectToStream(): Promise<ReadableStream<UIMessageChunk> | null> {
    return null;
  }
}
