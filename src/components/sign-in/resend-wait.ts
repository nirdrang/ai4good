import { useEffect, useState } from "react";
import { waitKey, type MailKind } from "./draft";

export function useSecondsLeft(
  waits: Record<string, number>,
  kind: MailKind,
  email: string | null,
): number {
  const [, tick] = useState(0);
  const until = email === null ? 0 : (waits[waitKey(kind, email)] ?? 0);
  const left = Math.max(0, until - Date.now());
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => tick((count) => count + 1), left % 1000 || 1000);
    return () => clearTimeout(timer);
  });
  return Math.ceil(left / 1000);
}
