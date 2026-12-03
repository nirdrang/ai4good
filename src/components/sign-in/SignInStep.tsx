import { Button } from "@/components/ui/button";
import type { Notice } from "./draft";
import {
  Divider,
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
} from "./parts";
import type { StepProps } from "./step-props";

const NOTICE: Record<Notice["kind"], string> = {
  "signed-out": "You are signed out.",
  "finish-later":
    "Your email is confirmed. When you are ready, sign in the same way you signed up and you continue where you left off.",
  "password-changed": "Password changed. Enter your new password below.",
};

export function SignInStep({ draft, dispatch, act }: StepProps) {
  const busy = draft.busy !== null;
  const notice = draft.notice;
  const emailFirst = notice?.kind === "finish-later" && notice.emailFirst;
  const githubNote = (
    <p
      data-testid="signin-github-note"
      className="text-[13px] leading-[18px] text-muted-foreground"
    >
      For volunteers, signing in with GitHub links it to your account for good.
    </p>
  );
  const google = (
    <ProviderButton
      testId="signin-google"
      icon={<GoogleIcon />}
      label="Sign in with Google"
      disabled={busy}
      onClick={() => act.signInWith("google")}
    />
  );
  const github = (
    <ProviderButton
      testId="signin-github"
      icon={<GithubIcon />}
      label="Sign in with GitHub"
      disabled={busy}
      onClick={() => act.signInWith("github")}
    />
  );
  const providers = (
    <div className="flex flex-col gap-2.5">
      {google}
      {emailFirst ? githubNote : null}
      {github}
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
            <Button
              type="button"
              variant="outline"
              data-testid="signin-resend-confirmation"
              disabled={busy}
              onClick={act.resendFromSignIn}
              className={`${outlineButton} h-11 text-[15px]`}
            >
              Send the confirmation link again
            </Button>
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
      />
      <PasswordField
        id="signin-password"
        testId="signin-password"
        above={
          notice?.kind === "password-changed" ? (
            <Success testId="signin-notice">{NOTICE[notice.kind]}</Success>
          ) : null
        }
        label={
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor="signin-password">Password</FieldLabel>
            <Button
              type="button"
              variant="link"
              data-testid="forgot-password"
              onClick={act.toForgot}
              className={`${inlineLink} min-h-11 text-sm`}
            >
              Forgot password?
            </Button>
          </div>
        }
        autoComplete="current-password"
        value={draft.password}
        onChange={(value) => dispatch({ type: "edit", field: "password", value })}
        shown={draft.showPassword}
        onToggle={() => dispatch({ type: "toggle-password" })}
      />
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
        <Success testId="signin-notice">{NOTICE[notice.kind]}</Success>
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
