import { isAiFailure } from "../../../supabase/functions/_shared/ai-unavailable";
import { TEXT } from "./a11y";
import { AiFailed, TryAgain } from "./AiFailed";
import { Refused } from "./Refused";

const NOT_LOADED = ["request-failed", "signed-out", "turn-in-flight"];

export function LoadFailed({ kind, onRetry }: { kind: string; onRetry: () => void }) {
  if (isAiFailure(kind)) return <AiFailed failure={kind} />;
  if (NOT_LOADED.includes(kind)) return <TryAgain {...TEXT.notLoaded} onRetry={onRetry} />;
  return <Refused />;
}
