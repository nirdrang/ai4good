import { Button } from "@/components/ui/button";
import type { Notice } from "./draft";
import type { Account } from "./model";
import {
  Divider,
  Failure,
  FieldLabel,
  GithubIcon,
  GoogleIcon,
  Heading,
  Intro,
  Lead,
  PasswordField,
  ProviderButton,
  Success,
  TextField,
  inlineLink,
  outlineButton,
  primaryButton,
  WaitLine,
} from "./parts";
import { useSecondsLeft } from "./resend-wait";
import type { StepProps } from "./step-props";

const METHOD: Record<Account["via"], string> = {
  email: "your email and password",
  google: "Google",
  github: "GitHub",
};

function noticeText(notice: Notice): string {
  switch (notice.kind) {
    case "signed-out":
      return "You are signed out.";
    case "finish-later":
      return `Your email is confirmed. When you are ready, sign in with ${METHOD[notice.via]} and you continue where you left off.`;
    case "password-changed":
      return "Password changed. Enter your new password below.";
  }
}

export function SignInStep({ draft, dispatch, act }: StepProps) {
  const busy = draft.busy !== null;
  const seconds = useSecondsLeft(draft.waits, "confirm", draft.email);
  const notice = draft.notice;
  const emailFirst = draft.emailFirst;
  const githubNote = (
    <p
      data-testid="signin-github-note"
      className="text-[13px] leading-[18px] text-muted-foreground"
    >
      For volunteers who have not linked GitHub yet, signing in with GitHub links it to your account
      for good.
    </p>
  );
  const providers = (
    <div className="flex flex-col gap-2.5">
      <ProviderButton
        testId="signin-google"
        icon={<GoogleIcon />}
        label={draft.busy === "google" ? "Opening Google…" : "Sign in with Google"}
        disabled={busy}
        onClick={() => act.signInWith("google")}
      />
      {emailFirst ? githubNote : null}
      <ProviderButton
        testId="signin-github"
        icon={<GithubIcon />}
        label={draft.busy === "github" ? "Opening GitHub…" : "Sign in with GitHub"}
        disabled={busy}
        onClick={() => act.signInWith("github")}
      />
      {emailFirst ? null : githubNote}
    </div>
  );
  const emailForm = (
    <>
      {draft.signInError ? (
        <div
          role="alert"
          data-testid="signin-error"
          className="flex flex-col gap-2.5 rounded-lg border border-destructive/40 bg-destructive/5 px-3.5 py-3"
        >
          <p className="text-[15px] leading-[22px] text-destructive">{draft.signInError.text}</p>
          {draft.signInError.unconfirmed ? (
            <>
              <Button
                type="button"
                variant="outline"
                data-testid="signin-resend-confirmation"
                disabled={busy || seconds > 0}
                onClick={act.resendFromSignIn}
                className={`${outlineButton} h-auto min-h-11 py-2.5 text-[15px] whitespace-normal`}
              >
                {draft.busy === "resend" ? "Sending…" : "Send the confirmation link again"}
              </Button>
              <WaitLine testId="signin-resend-wait" seconds={seconds} />
            </>
          ) : null}
        </div>
      ) : null}
      <TextField
        id="signin-email"
        testId="signin-email"
        label="Email"
        type="email"
        autoComplete="email"
        value={draft.email}
        onChange={(value) => dispatch({ type: "edit", field: "email", value })}
        error={null}
        invalid={draft.signInError?.badEmail === true}
      />
      <PasswordField
        id="signin-password"
        testId="signin-password"
        above={
          notice?.kind === "password-changed" ? (
            <Success testId="signin-notice">{noticeText(notice)}</Success>
          ) : null
        }
        label={<FieldLabel htmlFor="signin-password">Password</FieldLabel>}
        corner={
          <Button
            type="button"
            variant="link"
            data-testid="forgot-password"
            onClick={act.toForgot}
            className={`${inlineLink} min-h-11 text-sm`}
          >
            Forgot password?
          </Button>
        }
        autoComplete="current-password"
        value={draft.password}
        onChange={(value) => dispatch({ type: "edit", field: "password", value })}
        shown={draft.showPassword}
        onToggle={() => dispatch({ type: "toggle-password" })}
      />
      <Failure message={draft.failure} />
      <Button type="submit" data-testid="signin-submit" disabled={busy} className={primaryButton}>
        {draft.busy === "submit" ? "Signing in…" : "Sign in"}
      </Button>
    </>
  );
  return (
    <form
      data-testid="signin-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        act.signIn();
      }}
      className="flex flex-col gap-5"
    >
      <Intro>
        <Heading>Sign in</Heading>
        <Lead>Welcome back.</Lead>
      </Intro>
      {notice && notice.kind !== "password-changed" ? (
        <Success testId="signin-notice">{noticeText(notice)}</Success>
      ) : null}
      {emailFirst ? (
        <>
          {emailForm}
          <Divider>or</Divider>
          {providers}
        </>
      ) : (
        <>
          {providers}
          <Divider>or with email</Divider>
          {emailForm}
        </>
      )}
      <p className="text-center text-[15px]">
        New to ai4good?{" "}
        <Button
          type="button"
          variant="link"
          data-testid="to-sign-up"
          onClick={act.toSignUp}
          className={`${inlineLink} min-h-11`}
        >
          Create an account
        </Button>
      </p>
    </form>
  );
}
