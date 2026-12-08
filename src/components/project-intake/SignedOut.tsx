import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { testIds } from "./testids";
import { HEADING, LEAD, LINK_BUTTON, MAIN, PRIMARY, type ViewProps } from "./ui";

export function SignedOut({
  state,
  actions,
  phone,
  onSignIn,
}: ViewProps & { onSignIn: () => void }) {
  return (
    <div className={MAIN}>
      <h2 tabIndex={-1} className={HEADING}>
        You are signed out
      </h2>
      <p className={LEAD}>
        {state.hasDraft
          ? "Your draft is saved. Sign in to continue it."
          : "Sign in to return to your projects."}
      </p>
      <Button
        type="button"
        data-testid={testIds.signInAgain}
        onClick={onSignIn}
        className={cn(PRIMARY, !phone && "self-start")}
      >
        Sign in
      </Button>
      <Button
        type="button"
        variant="link"
        data-testid={testIds.signedOutPublicList}
        onClick={actions.list}
        className={LINK_BUTTON}
      >
        See the public project list
      </Button>
    </div>
  );
}
