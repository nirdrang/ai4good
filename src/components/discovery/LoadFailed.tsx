import { isAiFailure } from "../../../supabase/functions/_shared/ai-unavailable";
import { TEXT } from "./a11y";
import { AiFailed, TryAgain } from "./AiFailed";
import { Refused } from "./Refused";

const NO_ACCESS = ["refused", "not-a-member", "not-an-admin", "no-such-organisation", "no-such-project"];

export function LoadFailed({ kind, onRetry }: { kind: string; onRetry: () => void }) {
  if (isAiFailure(kind)) return <AiFailed failure={kind} />;
  if (NO_ACCESS.includes(kind)) return <Refused />;
  return <TryAgain {...TEXT.notLoaded} onRetry={onRetry} />;
}
