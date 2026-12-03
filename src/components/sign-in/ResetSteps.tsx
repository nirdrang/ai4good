import { Button } from "@/components/ui/button";
import { emailProblem, passwordProblem, SAME_PASSWORD } from "./model";
import {
  Failure,
  FieldLabel,
  Heading,
  Intro,
  Lead,
  PasswordField,
  TextField,
  inlineLink,
  outlineButton,
  primaryButton,
} from "./parts";
import type { StepProps } from "./step-props";

export function ForgotStep({ draft, dispatch, act }: StepProps) {
  return (
    <form
      data-testid="forgot-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        act.requestReset();
      }}
      className="flex flex-col gap-5"
    >
      <Intro>
        <Heading>Reset your password</Heading>
        <Lead>
          Enter the email you signed up with. We will send you a link to choose a new password.
        </Lead>
      </Intro>
      <TextField
        id="forgot-email"
        testId="forgot-email"
        label="Email"
        type="email"
        autoComplete="email"
        value={draft.email}
        onChange={(value) => dispatch({ type: "edit", field: "email", value })}
        error={draft.tried ? emailProblem(draft.email) : null}
      />
      <Failure message={draft.failure} />
      <Button
        type="submit"
        data-testid="forgot-submit"
        disabled={draft.busy !== null}
        className={primaryButton}
      >
        {draft.busy === "submit" ? "Sending…" : "Send reset link"}
      </Button>
      <p className="text-center text-[15px]">
        Remembered it?{" "}
        <Button
          type="button"
          variant="link"
          data-testid="forgot-to-sign-in"
          onClick={act.toSignIn}
          className={`${inlineLink} min-h-11`}
        >
          Back to sign in
        </Button>
      </p>
    </form>
  );
}

export function ForgotSentStep({ draft, act }: StepProps) {
  return (
    <section data-testid="reset-sent" className="flex flex-col gap-5">
      <div className="flex flex-col gap-2">
        <Heading>Check your email</Heading>
        <p className="text-base leading-6">
          If an account uses <strong className="wrap-anywhere">{draft.resetSentTo}</strong>, we sent
          it a link to reset the password. The link works once.
        </p>
      </div>
      <Failure message={draft.failure} />
      <Button
        type="button"
        variant="outline"
        data-testid="reset-resend"
        disabled={draft.resetResent || draft.busy !== null}
        onClick={act.resendReset}
        className={outlineButton}
      >
        {draft.busy === "resend"
          ? "Sending…"
          : draft.resetResent
            ? "Sent again"
            : "Send another reset link"}
      </Button>
      {draft.resetResent ? (
        <p role="status" className="text-sm text-green-800">
          We sent another link. It can take a minute to arrive; check your spam folder too.
        </p>
      ) : null}
      <Button
        type="button"
        variant="outline"
        data-testid="reset-sent-to-sign-in"
        onClick={act.toSignIn}
        className={outlineButton}
      >
        Back to sign in
      </Button>
    </section>
  );
}

export function ResetStep({ draft, dispatch, act, session }: StepProps) {
  if (session.kind !== "recovering") return null;
  return (
    <form
      data-testid="new-password-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        act.saveNewPassword();
      }}
      className="flex flex-col gap-5"
    >
      <Intro>
        <Heading>Choose a new password</Heading>
        <Lead>For {session.email}. Your old password stops working once you save.</Lead>
      </Intro>
      <PasswordField
        id="new-password"
        testId="new-password"
        label={<FieldLabel htmlFor="new-password">New password</FieldLabel>}
        autoComplete="new-password"
        value={draft.password}
        onChange={(value) => dispatch({ type: "edit", field: "password", value })}
        shown={draft.showPassword}
        onToggle={() => dispatch({ type: "toggle-password" })}
        error={
          (draft.tried ? passwordProblem(draft.password) : null) ??
          (draft.password === draft.refusedPassword ? SAME_PASSWORD : null)
        }
        help="At least 8 characters."
      />
      <Failure message={draft.failure} />
      <Button
        type="submit"
        data-testid="new-password-submit"
        disabled={draft.busy !== null}
        className={primaryButton}
      >
        {draft.busy === "submit" ? "Saving…" : "Save new password"}
      </Button>
    </form>
  );
}
