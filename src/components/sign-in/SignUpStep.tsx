import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { emailProblem, passwordProblem, type AccountType } from "./model";
import {
  Divider,
  FieldLabel,
  GithubIcon,
  GoogleIcon,
  Heading,
  Intro,
  Lead,
  Note,
  PasswordField,
  ProviderButton,
  TextField,
  Failure,
  inlineLink,
  primaryButton,
} from "./parts";
import type { StepProps } from "./step-props";

const TYPES: { key: AccountType; label: string; sub: string }[] = [
  { key: "ngo", label: "Nonprofit", sub: "Get software built for your organisation." },
  { key: "volunteer", label: "Volunteer developer", sub: "Build software for nonprofits." },
];

export function SignUpStep({ draft, dispatch, act, phone }: StepProps) {
  const busy = draft.busy !== null;
  const typeError = (draft.tried || draft.oauthTried) && draft.type === null;
  const emailError = draft.tried ? emailProblem(draft.email) : null;
  const passwordError = draft.tried ? passwordProblem(draft.password) : null;
  return (
    <form
      data-testid="signup-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        act.signUp();
      }}
      className="flex flex-col gap-5"
    >
      <Intro>
        <Heading>Create your account</Heading>
        <Lead>
          ai4good gets free software built for nonprofits by volunteer developers.
          {phone ? null : (
            <>
              {" "}
              Already have an account?{" "}
              <Button
                type="button"
                variant="link"
                data-testid="intro-sign-in"
                onClick={act.toSignIn}
                className={inlineLink}
              >
                Sign in
              </Button>
            </>
          )}
        </Lead>
      </Intro>
      <fieldset className="flex flex-col gap-2.5">
        <legend className="mb-2.5 text-[15px] font-semibold">I am signing up as</legend>
        <RadioGroup
          value={draft.type ?? ""}
          onValueChange={(value) => {
            const picked = TYPES.find((type) => type.key === value);
            if (picked) dispatch({ type: "pick-type", value: picked.key });
          }}
          aria-describedby={typeError ? "type-error" : undefined}
          className="gap-2.5"
        >
          {TYPES.map((type) => {
            const chosen = draft.type === type.key;
            return (
              <label
                key={type.key}
                data-testid={`type-${type.key}`}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-xl px-3.5 py-3 has-focus-visible:ring-2 has-focus-visible:ring-primary has-focus-visible:ring-offset-2",
                  chosen
                    ? "border-2 border-green-800 bg-green-50"
                    : typeError
                      ? "border-2 border-destructive bg-background"
                      : "border border-muted-foreground bg-background",
                )}
              >
                <RadioGroupItem
                  value={type.key}
                  aria-invalid={typeError && type.key === "ngo"}
                  className="mt-0.5 size-5 border-muted-foreground"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-base font-semibold">{type.label}</span>
                  <span className="text-sm leading-5 text-muted-foreground">{type.sub}</span>
                </span>
              </label>
            );
          })}
        </RadioGroup>
        {draft.type === "volunteer" ? (
          <Note testId="volunteer-github-note">
            <strong>GitHub is required for volunteers, and the link is permanent.</strong> We read
            only your public profile and show it to nonprofits.
          </Note>
        ) : null}
        {draft.type === "ngo" ? (
          <Note testId="ngo-privacy-note">
            <strong>Who sees your information.</strong> The software we build is public code. Your
            organisation&rsquo;s private information is seen only by you, your volunteer and the
            ai4good team.
          </Note>
        ) : null}
        {typeError ? (
          <p id="type-error" role="alert" className="text-sm text-destructive">
            Choose nonprofit or volunteer developer to continue.
          </p>
        ) : null}
      </fieldset>

      <div className="flex flex-col gap-2.5">
        {draft.type === "volunteer" ? (
          <ProviderButton
            testId="signup-github"
            icon={<GithubIcon />}
            label={draft.busy === "github" ? "Opening GitHub…" : "Continue with GitHub"}
            disabled={busy}
            onClick={() => act.signUpWith("github")}
          />
        ) : null}
        <ProviderButton
          testId="signup-google"
          icon={<GoogleIcon />}
          label={draft.busy === "google" ? "Opening Google…" : "Continue with Google"}
          disabled={busy}
          onClick={() => act.signUpWith("google")}
        />
      </div>

      <Divider>or with email</Divider>

      <TextField
        id="signup-email"
        testId="signup-email"
        label="Email"
        type="email"
        autoComplete="email"
        value={draft.email}
        onChange={(value) => dispatch({ type: "edit", field: "email", value })}
        error={emailError}
        hint={
          draft.type === "ngo"
            ? "Use your own work email at the organisation if you have one."
            : undefined
        }
      />

      <PasswordField
        id="signup-password"
        testId="signup-password"
        label={<FieldLabel htmlFor="signup-password">Password</FieldLabel>}
        autoComplete="new-password"
        value={draft.password}
        onChange={(value) => dispatch({ type: "edit", field: "password", value })}
        shown={draft.showPassword}
        onToggle={() => dispatch({ type: "toggle-password" })}
        error={passwordError}
        help="At least 8 characters."
      />

      <Failure message={draft.failure} />
      <Button type="submit" data-testid="signup-submit" disabled={busy} className={primaryButton}>
        {draft.busy === "submit" ? "Creating your account…" : "Create account"}
      </Button>
    </form>
  );
}
