export const AI_UNAVAILABLE = {
  kind: 'ai-unavailable',
  reason: "Your answer was not sent, because the AI isn't available right now. It is still here, and it cost nothing. Try again later.",
} as const;

export const AI_ANSWER_UNUSABLE = {
  kind: 'ai-answer-unusable',
  reason: "Your answer was not sent, because something went wrong with the AI's reply. It is still here, and it cost nothing. Send it again now. If it happens again, try later.",
} as const;

export type AiFailure = typeof AI_UNAVAILABLE.kind | typeof AI_ANSWER_UNUSABLE.kind;

export function isAiFailure(kind: string): kind is AiFailure {
  return kind === AI_UNAVAILABLE.kind || kind === AI_ANSWER_UNUSABLE.kind;
}
