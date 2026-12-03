import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { resendWaitText, type Account } from "./model";

export const primaryButton = "h-12 w-full rounded-lg text-base font-semibold";
export const outlineButton =
  "h-12 w-full rounded-lg border-muted-foreground bg-background text-base font-semibold";
export const quietButton = "h-11 w-full text-[15px] font-semibold text-foreground underline";
export const inlineLink = "h-auto p-0 text-[15px] font-semibold text-foreground underline";

export function Heading({ children }: { children: ReactNode }) {
  return (
    <h1 tabIndex={-1} className="text-[26px] leading-8 font-bold focus:outline-none">
      {children}
    </h1>
  );
}

export function Lead({ children }: { children: ReactNode }) {
  return <p className="text-[15px] leading-[22px] text-muted-foreground">{children}</p>;
}

export function Intro({ children }: { children: ReactNode }) {
  return <div className="flex flex-col gap-1.5">{children}</div>;
}

export function Divider({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3 text-sm text-muted-foreground">
      <span className="h-px flex-1 bg-border" />
      {children}
      <span className="h-px flex-1 bg-border" />
    </div>
  );
}

export function Note({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <p data-testid={testId} className="rounded-lg bg-muted px-3.5 py-2.5 text-sm leading-5">
      {children}
    </p>
  );
}

export function Success({ testId, children }: { testId?: string; children: ReactNode }) {
  return (
    <p
      role="status"
      tabIndex={-1}
      data-testid={testId}
      className="rounded-lg border border-green-300 bg-green-50 px-3.5 py-3 text-[15px] leading-[22px] text-green-900"
    >
      {children}
    </p>
  );
}

function FieldError({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-sm text-destructive">
      {children}
    </p>
  );
}

function Hint({ id, children }: { id?: string; children: ReactNode }) {
  return (
    <p id={id} className="text-sm leading-5 text-muted-foreground">
      {children}
    </p>
  );
}

export function Failure({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      {message}
    </p>
  );
}

const fieldInput =
  "h-12 rounded-lg border-muted-foreground bg-background px-3.5 text-base md:text-base aria-invalid:border-2 aria-invalid:border-destructive";

export function TextField(props: {
  id: string;
  testId: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error: string | null;
  invalid?: boolean;
  hint?: string;
  type?: "text" | "email";
  autoComplete: string;
}) {
  const helpId = `${props.id}-help`;
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={props.id} className="text-[15px] font-semibold">
        {props.label}
      </Label>
      <Input
        id={props.id}
        data-testid={props.testId}
        type={props.type ?? "text"}
        autoComplete={props.autoComplete}
        value={props.value}
        onChange={(event) => props.onChange(event.target.value)}
        aria-invalid={props.error !== null || props.invalid === true}
        aria-describedby={props.error || props.hint ? helpId : undefined}
        className={fieldInput}
      />
      {props.error ? (
        <FieldError id={helpId}>{props.error}</FieldError>
      ) : props.hint ? (
        <Hint id={helpId}>{props.hint}</Hint>
      ) : null}
    </div>
  );
}

export function PasswordField(props: {
  id: string;
  testId: string;
  label: ReactNode;
  value: string;
  onChange: (value: string) => void;
  shown: boolean;
  onToggle: () => void;
  autoComplete: "new-password" | "current-password";
  error?: string | null;
  help?: string;
  above?: ReactNode;
  corner?: ReactNode;
}) {
  const helpId = `${props.id}-help`;
  const invalid = props.error != null;
  return (
    <div className="flex flex-col gap-1.5">
      {props.above}
      <div className="grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-1.5">
        {props.label}
        <div className="relative col-span-2">
          <Input
            id={props.id}
            data-testid={props.testId}
            type={props.shown ? "text" : "password"}
            autoComplete={props.autoComplete}
            value={props.value}
            onChange={(event) => props.onChange(event.target.value)}
            aria-invalid={invalid}
            aria-describedby={props.help ? helpId : undefined}
            className={cn(fieldInput, "pr-16")}
          />
          <button
            type="button"
            data-testid={`${props.testId}-toggle`}
            onClick={props.onToggle}
            aria-label={props.shown ? "Hide password" : "Show password"}
            aria-pressed={props.shown}
            className="absolute top-0.5 right-1 h-11 cursor-pointer rounded-md px-2.5 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            {props.shown ? "Hide" : "Show"}
          </button>
        </div>
        {props.corner ? <div className="col-start-2 row-start-1">{props.corner}</div> : null}
      </div>
      {props.help ? (
        <p
          id={helpId}
          className={cn("text-sm", invalid ? "text-destructive" : "text-muted-foreground")}
        >
          {props.error ?? props.help}
        </p>
      ) : null}
    </div>
  );
}

export function FieldLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }) {
  return (
    <Label htmlFor={htmlFor} className="text-[15px] font-semibold">
      {children}
    </Label>
  );
}

export function TickBox(props: {
  testId: string;
  checked: boolean;
  onToggle: () => void;
  invalid: boolean;
  error: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label
        data-testid={props.testId}
        className={cn(
          "flex cursor-pointer items-start gap-3 rounded-xl border bg-background p-3.5",
          props.invalid ? "border-2 border-destructive" : "border-border",
        )}
      >
        <Checkbox
          checked={props.checked}
          onCheckedChange={props.onToggle}
          aria-invalid={props.invalid}
          className="mt-0.5 size-5 border-muted-foreground"
        />
        <span className="text-[15px] leading-[22px]">{props.children}</span>
      </label>
      {props.invalid ? <FieldError>{props.error}</FieldError> : null}
    </div>
  );
}

export function TermsDetails({
  summary,
  boxed,
  children,
}: {
  summary: string;
  boxed: boolean;
  children: ReactNode;
}) {
  return (
    <details
      data-testid="terms-details"
      className={cn("group", boxed && "rounded-xl border border-border bg-background px-4 py-1")}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 text-[15px] font-semibold [&::-webkit-details-marker]:hidden">
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="transition-transform group-open:rotate-90"
        >
          <path d="M9 6l6 6-6 6" />
        </svg>
        {summary}
      </summary>
      <div className="flex flex-col gap-2 pt-1 pb-3 text-sm leading-5">{children}</div>
    </details>
  );
}

export function Term({ title, children }: { title: string; children: ReactNode }) {
  return (
    <p>
      <strong>{title}</strong> {children}
    </p>
  );
}

export function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true" className="size-5">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.7z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3c-1.1.7-2.4 1.2-4 1.2-3.1 0-5.7-2.1-6.6-4.9h-4v3.1A12 12 0 0 0 12 24z"
      />
      <path fill="#FBBC05" d="M5.4 14.4a7.2 7.2 0 0 1 0-4.7V6.6h-4a12 12 0 0 0 0 10.9l4-3.1z" />
      <path
        fill="#EA4335"
        d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.4 6.6l4 3.1C6.3 6.9 8.9 4.8 12 4.8z"
      />
    </svg>
  );
}

export function GithubIcon() {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="size-5"
    >
      <path d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.5-3.9-1.5-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.8 1.3 3.4 1 .1-.8.4-1.3.8-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0C17.3 4.3 18.3 4.6 18.3 4.6c.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.3c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5z" />
    </svg>
  );
}

export function ViaNote({ account }: { account: Account }) {
  const text =
    account.via === "google"
      ? `Signed in with Google as ${account.email}`
      : account.via === "github"
        ? `Signed in with GitHub as @${account.github?.handle ?? ""}`
        : `Email confirmed: ${account.email}`;
  return <span className="text-sm font-semibold text-green-800">{text}</span>;
}

export function ProviderButton(props: {
  testId: string;
  icon: ReactNode;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      data-testid={props.testId}
      disabled={props.disabled}
      onClick={props.onClick}
      className={cn(outlineButton, "gap-2.5 [&_svg]:size-5")}
    >
      {props.icon}
      {props.label}
    </Button>
  );
}

export function FinishLaterButton({ busy, onClick }: { busy: boolean; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="link"
      data-testid="finish-later"
      disabled={busy}
      onClick={onClick}
      className={quietButton}
    >
      Finish later
    </Button>
  );
}

export function WaitLine({ testId, seconds }: { testId: string; seconds: number }) {
  if (seconds <= 0) return null;
  return (
    <p data-testid={testId} tabIndex={-1} className="text-sm text-muted-foreground">
      {resendWaitText(seconds)}
    </p>
  );
}

export function SentAgain({ testId }: { testId: string }) {
  return (
    <p role="status" tabIndex={-1} data-testid={testId} className="text-sm text-green-800">
      We sent another link. It can take a minute to arrive; check your spam folder too.
    </p>
  );
}
