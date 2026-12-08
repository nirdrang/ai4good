import { Button } from "@/components/ui/button";
import { Failure, Heading, outlineButton, quietButton, SentAgain, WaitLine } from "./parts";
import { useSecondsLeft } from "./resend-wait";
import type { StepProps } from "./step-props";

export function CheckEmailStep({ draft, act, session }: StepProps) {
  const seconds = useSecondsLeft(
    draft.waits,
    "confirm",
    session.kind === "awaiting-confirmation" ? session.email : null,
  );
  if (session.kind !== "awaiting-confirmation") return null;
  return (
    <section data-testid="check-email" className="flex flex-col gap-5">
      <div className="flex size-14 items-center justify-center rounded-2xl bg-green-100 text-green-800">
        <svg
          width="28"
          height="28"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="M3 7l9 6 9-6" />
        </svg>
      </div>
      <div className="flex flex-col gap-2">
        <Heading>Check your email</Heading>
        <p className="text-base leading-6">
          We sent a confirmation link to{" "}
          <strong data-testid="check-email-address" className="wrap-anywhere">
            {session.email}
          </strong>
          . Open it on any device to confirm your address and finish signing up.
        </p>
        <p className="text-[15px] leading-[22px] text-muted-foreground">
          {session.type === "volunteer"
            ? "Confirm your email to continue: you then link GitHub and finish signing up."
            : "Confirm your email to continue: you then set up your organisation. You cannot sign in until the email is confirmed."}
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        <Failure message={draft.failure} />
        <Button
          type="button"
          variant="outline"
          data-testid="resend-email"
          disabled={seconds > 0 || draft.busy !== null}
          onClick={act.resendConfirmation}
          className={outlineButton}
        >
          {draft.busy === "resend" ? "Sending…" : "Resend the email"}
        </Button>
        {draft.resent ? <SentAgain testId="resend-status" /> : null}
        <WaitLine testId="resend-wait" seconds={seconds} />
        <Button
          type="button"
          variant="link"
          data-testid="change-email"
          onClick={act.changeEmail}
          className={quietButton}
        >
          Use a different email
        </Button>
      </div>
    </section>
  );
}
