import { useEffect, useState } from "react";
import type { MailWait } from "./draft";

function sameEmail(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

export function useSecondsLeft(wait: MailWait | null, email: string | null): number {
  const [, tick] = useState(0);
  const until = wait && email !== null && sameEmail(wait.email, email) ? wait.until : 0;
  const left = Math.max(0, until - Date.now());
  useEffect(() => {
    if (left <= 0) return;
    const timer = setTimeout(() => tick((count) => count + 1), left % 1000 || 1000);
    return () => clearTimeout(timer);
  });
  return Math.ceil(left / 1000);
}
