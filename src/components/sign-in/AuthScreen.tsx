import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { Check, ChevronLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useIsPhone } from "../discovery/use-is-phone";
import { CheckEmailStep } from "./CheckEmailStep";
import {
  draftReducer,
  initialDraft,
  type Busy,
  type Draft,
  type MailKind,
  type MailWait,
} from "./draft";
import { FinishNgoStep } from "./FinishNgoStep";
import { FinishVolunteerStep } from "./FinishVolunteerStep";
import {
  emailProblem,
  ngoProblems,
  passwordProblem,
  resolveStep,
  RESEND_WAIT_SECONDS,
  resendWaitText,
  SAME_PASSWORD,
  type Account,
  type AccountType,
  type AuthSession,
  type Provider,
  type Step,
} from "./model";
import { inlineLink } from "./parts";
import type { AuthPort, AuthRefusal, Result } from "./port";
import { ForgotSentStep, ForgotStep, ResetStep } from "./ResetSteps";
import { SignInStep } from "./SignInStep";
import { SignUpStep } from "./SignUpStep";
import type { Actions, StepProps } from "./step-props";

export type AuthScreenProps = {
  port: AuthPort;
  step: Step;
  /** `fresh` starts a new in-flow trail, so the step has no in-page Back. */
  navigate(step: Step, opts?: { replace?: boolean; fresh?: boolean }): void;
  /** Null when the flow has nothing to go back to. */
  back: (() => void) | null;
  onSignedIn(account: Account, justFinished: boolean, opts: { replace: boolean }): void;
  /** Opens sign-in with the signed-out notice. */
  signedOut?: boolean;
  accountType?: AccountType;
};

function refusalText(refusal: AuthRefusal): string {
  switch (refusal.kind) {
    case "wrong-credentials":
      return "That email and password do not match. Try again, or reset your password.";
    case "unconfirmed":
      return `Confirm your email before you sign in. Open the link we sent to ${refusal.email}.`;
    case "same-password":
      return SAME_PASSWORD;
    case "github-taken":
      return "This GitHub account is already linked to another ai4good account. Sign in with GitHub to use that account, or link a different GitHub account.";
    case "too-soon":
      return resendWaitText(refusal.retryInSeconds);
    case "unavailable":
      return refusal.message;
  }
}

function mailWait(kind: MailKind, email: string, result: Result<unknown>): MailWait | null {
  const seconds = result.ok
    ? RESEND_WAIT_SECONDS
    : result.refusal.kind === "too-soon"
      ? result.refusal.retryInSeconds
      : null;
  return seconds === null ? null : { kind, email, until: Date.now() + seconds * 1000 };
}

const INVALID = '[aria-invalid="true"]';
const byTestId = (testId: string) => `[data-testid="${testId}"]`;

export function AuthScreen({
  port,
  step,
  navigate,
  back,
  onSignedIn,
  signedOut,
  accountType,
}: AuthScreenProps) {
  const phone = useIsPhone();
  const [session, setSession] = useState<AuthSession | null>(null);
  const [draft, dispatch] = useReducer(draftReducer, null, () =>
    initialDraft(signedOut === true ? { kind: "signed-out" } : null, accountType ?? null),
  );
  const mainRef = useRef<HTMLElement>(null);
  const lastShown = useRef<string | null>(null);
  const pendingFocus = useRef<string | null>(signedOut ? byTestId("signin-notice") : null);
  const resolvedFor = useRef<Step | null>(null);
  const version = useRef(0);
  const visit = useRef(0);
  const calls = useRef(0);

  const adopt = useCallback((next: AuthSession) => {
    version.current += 1;
    setSession(next);
  }, []);

  useEffect(() => {
    let live = true;
    const at = version.current;
    port.session().then((current) => {
      if (live && version.current === at) adopt(current);
    });
    const stop = port.subscribe(adopt);
    return () => {
      live = false;
      stop();
    };
  }, [port, adopt]);

  const shown = session
    ? resolveStep(step, { session, resetSent: draft.resetSentTo !== null })
    : null;

  useEffect(() => {
    visit.current += 1;
  }, [shown]);

  useEffect(() => {
    if (!session || !shown) return;
    const replace = resolvedFor.current !== step;
    resolvedFor.current = step;
    if (shown === "home") {
      if (session.kind === "signed-in")
        onSignedIn(session.account, session.justFinished, { replace });
    } else if (shown !== step) navigate(shown, { replace, fresh: true });
  });

  const sentEmail = session?.kind === "awaiting-confirmation" ? session.email : null;
  const name =
    session?.kind === "unfinished" && session.account.type === "ngo" ? session.account.name : null;
  const finishing =
    shown === "finish" && session?.kind === "unfinished" ? session.account.email : null;
  const recovering = shown === "reset" && session?.kind === "recovering" ? session.email : null;
  useEffect(() => {
    if (!shown) return;
    dispatch({
      type: "arrive",
      sentEmail: shown === "check-email" ? sentEmail : null,
      name: shown === "finish" ? name : null,
      finishing,
      recovering,
    });
  }, [shown, sentEmail, name, finishing, recovering]);

  useEffect(() => {
    const root = mainRef.current;
    if (!shown || !root) return;
    const view = finishing ? `${shown} ${finishing}` : shown;
    const first = lastShown.current === null;
    const changed = lastShown.current !== view;
    lastShown.current = view;
    if (changed && !first) window.scrollTo(0, 0);
    const want = pendingFocus.current;
    const target = want ? root.querySelector<HTMLElement>(want) : null;
    if (want === INVALID) pendingFocus.current = null;
    if (target) {
      pendingFocus.current = null;
      target.focus({ preventScroll: want === INVALID });
      if (want === INVALID) target.scrollIntoView({ block: "center" });
      return;
    }
    if (changed && !first) root.querySelector<HTMLElement>("h1")?.focus({ preventScroll: true });
  });

  function begin(busy: Busy): number {
    calls.current += 1;
    dispatch({ type: "busy", busy, call: calls.current });
    return calls.current;
  }

  async function answer<T>(
    id: number,
    run: () => Promise<Result<T>>,
    keep?: (value: T) => void,
  ): Promise<Result<T> | null> {
    const at = version.current;
    const from = visit.current;
    const result = await run();
    const current = version.current === at;
    if (current && visit.current === from) return result;
    if (current && result.ok) keep?.(result.value);
    dispatch({ type: "idle", call: id });
    return null;
  }

  async function call<T>(
    busy: Busy,
    run: () => Promise<Result<T>>,
    done: (value: T, id: number) => void,
    keep?: (value: T) => void,
  ) {
    const id = begin(busy);
    const result = await answer(id, run, keep);
    if (!result) return;
    if (result.ok) done(result.value, id);
    else dispatch({ type: "failed", call: id, message: refusalText(result.refusal) });
  }

  async function mail<T>(
    busy: Busy,
    kind: MailKind,
    email: string,
    run: () => Promise<Result<T>>,
    done: (result: Result<T>, id: number) => void,
    keep?: (value: T) => void,
  ) {
    const id = begin(busy);
    const sent = async () => {
      const result = await run();
      const wait = mailWait(kind, email, result);
      if (wait) dispatch({ type: "wait", wait });
      return result;
    };
    const result = await answer(id, sent, keep);
    if (!result) return;
    if (result.ok || result.refusal.kind === "too-soon") done(result, id);
    else dispatch({ type: "failed", call: id, message: refusalText(result.refusal) });
  }

  function settleResend(id: number, focusOn: string, patch: Partial<Draft>) {
    pendingFocus.current = byTestId(focusOn);
    dispatch({ type: "idle", call: id, patch });
  }

  function invalid(via: "submit" | "oauth") {
    pendingFocus.current = INVALID;
    dispatch({ type: "invalid", via });
  }

  function go(next: Step, patch: Partial<Draft> = {}) {
    dispatch({ type: "set", patch });
    navigate(next);
  }

  const account = session?.kind === "unfinished" ? session.account : null;

  const act: Actions = {
    signUp() {
      const type = draft.type;
      if (!type || emailProblem(draft.email) || passwordProblem(draft.password))
        return invalid("submit");
      const email = draft.email.trim();
      void mail(
        "submit",
        "confirm",
        email,
        () => port.signUp({ type, email, password: draft.password }),
        (result) => {
          adopt(result.ok ? result.value : { kind: "awaiting-confirmation", email, type });
          go("check-email", { resent: false });
        },
        adopt,
      );
    },
    signUpWith(provider: Provider) {
      const type = draft.type;
      if (!type) return invalid("oauth");
      void call(provider, () => port.continueWith(provider, type), adopt, adopt);
    },
    resendConfirmation() {
      if (session?.kind !== "awaiting-confirmation") return;
      const email = session.email;
      void mail(
        "resend",
        "confirm",
        email,
        () => port.resendConfirmation(email),
        (result, id) =>
          settleResend(
            id,
            result.ok ? "resend-status" : "resend-wait",
            result.ok ? { resent: true } : {},
          ),
      );
    },
    changeEmail: () =>
      go("sign-up", session?.kind === "awaiting-confirmation" ? { type: session.type } : {}),
    toSignIn: () => go("sign-in", { password: "", notice: null }),
    toSignUp() {
      dispatch({ type: "restart" });
      navigate("sign-up");
    },
    toForgot: () => go("forgot", { password: "" }),
    signIn() {
      const email = draft.email.trim().toLowerCase();
      const problem = emailProblem(email);
      const refuse = (text: string, check: "email" | "missing") =>
        dispatch({
          type: "sign-in-refused",
          error: { text, unconfirmed: false, check },
          clearPassword: false,
          call: null,
        });
      if (email && problem) {
        pendingFocus.current = INVALID;
        return refuse(`Check the email address: ${problem}`, "email");
      }
      if (!email || !draft.password) return refuse("Enter your email and password.", "missing");
      dispatch({ type: "set", patch: { notice: null } });
      const id = begin("submit");
      const password = draft.password;
      void answer(id, () => port.signIn({ email, password }), adopt).then((result) => {
        if (!result) return;
        if (result.ok) return adopt(result.value);
        const wrong = result.refusal.kind === "wrong-credentials";
        if (wrong) pendingFocus.current = "#signin-password";
        dispatch({
          type: "sign-in-refused",
          error: {
            text: refusalText(result.refusal),
            unconfirmed: result.refusal.kind === "unconfirmed",
            check: null,
          },
          clearPassword: wrong,
          call: id,
        });
      });
    },
    signInWith(provider: Provider) {
      void call(provider, () => port.continueWith(provider, null), adopt, adopt);
    },
    resendFromSignIn() {
      const email = draft.email.trim().toLowerCase();
      void mail(
        "resend",
        "confirm",
        email,
        () => port.resendConfirmation(email),
        (result, id) => {
          if (!result.ok) return settleResend(id, "signin-resend-wait", {});
          adopt(result.value);
          dispatch({ type: "idle", call: id });
          go("check-email", { resent: true });
        },
        adopt,
      );
    },
    linkGithub() {
      if (!account) return;
      void call(
        "link",
        () => port.linkGithub(),
        (github, id) => {
          pendingFocus.current = byTestId("github-linked");
          adopt({ kind: "unfinished", account: { ...account, github } });
          dispatch({ type: "idle", call: id });
        },
      );
    },
    finishNgo() {
      const problems = ngoProblems(draft);
      const missing = problems.orgName || problems.fullName || problems.title;
      if (missing || !draft.authority || !draft.terms) return invalid("submit");
      const input = {
        orgName: draft.orgName.trim(),
        fullName: draft.fullName.trim(),
        title: draft.title.trim(),
        authority: true,
        terms: true,
      } as const;
      void call("submit", () => port.finishNgo(input), adopt);
    },
    finishVolunteer() {
      if (!account?.github || !draft.terms) return invalid("submit");
      void call("submit", () => port.finishVolunteer({ terms: true }), adopt);
    },
    finishLater() {
      if (!account) return;
      const via = account.via;
      void call(
        "later",
        () => port.finishLater(),
        () => {
          dispatch({
            type: "set",
            patch: {
              email: account.email,
              password: "",
              notice: { kind: "finish-later", via },
              emailFirst: via === "email",
            },
          });
          adopt({ kind: "signed-out" });
        },
      );
    },
    requestReset() {
      if (emailProblem(draft.email)) return invalid("submit");
      const email = draft.email.trim();
      void mail(
        "submit",
        "reset",
        email,
        () => port.requestReset(email),
        () => go("forgot-sent", { resetSentTo: email, resetResent: false }),
      );
    },
    resendReset() {
      const email = draft.resetSentTo;
      if (!email) return;
      void mail(
        "resend",
        "reset",
        email,
        () => port.requestReset(email),
        (result, id) =>
          settleResend(
            id,
            result.ok ? "reset-resend-status" : "reset-wait",
            result.ok ? { resetResent: true } : {},
          ),
      );
    },
    saveNewPassword() {
      if (passwordProblem(draft.password)) return invalid("submit");
      const password = draft.password;
      const id = begin("submit");
      void answer(id, () => port.saveNewPassword(password)).then((result) => {
        if (!result) return;
        if (result.ok) {
          pendingFocus.current = "#signin-password";
          dispatch({
            type: "set",
            patch: {
              password: "",
              refusedPassword: null,
              resetSentTo: null,
              notice: { kind: "password-changed" },
            },
          });
          navigate("sign-in", { fresh: true });
          adopt({ kind: "signed-out" });
        } else if (result.refusal.kind === "same-password") {
          pendingFocus.current = INVALID;
          dispatch({
            type: "idle",
            call: id,
            patch: { refusedPassword: password, showPassword: false },
          });
        } else dispatch({ type: "failed", call: id, message: refusalText(result.refusal) });
      });
    },
  };

  const props: StepProps | null = session ? { draft, dispatch, act, phone, session } : null;
  const busy = draft.busy !== null;
  const backButton =
    back && shown === step ? (
      <Button
        type="button"
        variant="outline"
        data-testid="auth-back"
        disabled={busy}
        onClick={back}
        className="h-11 gap-1 rounded-lg border-muted-foreground bg-background pr-3 pl-2 text-sm font-semibold [&_svg]:size-[18px]"
      >
        <ChevronLeft aria-hidden="true" />
        Back
      </Button>
    ) : null;

  return (
    <div className="flex min-h-dvh bg-muted/50 text-foreground">
      {phone ? null : <BrandPanel />}
      <div className="flex min-w-0 flex-1 flex-col">
        {phone ? (
          <header className="flex h-15 shrink-0 items-center gap-2.5 border-b border-border bg-background px-4">
            {backButton}
            <span className="text-base font-bold tracking-wide text-green-800">ai4good</span>
            {shown === "sign-up" ? (
              <Button
                type="button"
                variant="link"
                data-testid="header-sign-in"
                onClick={act.toSignIn}
                className={`${inlineLink} ml-auto min-h-11 px-1`}
              >
                Sign in
              </Button>
            ) : null}
          </header>
        ) : backButton ? (
          <div className="px-10 pt-6">{backButton}</div>
        ) : null}
        <main
          ref={mainRef}
          className={
            phone ? "px-4 pt-6 pb-10" : "mx-auto box-border w-full max-w-[480px] px-10 pt-14 pb-16"
          }
        >
          {props && shown ? <StepView step={shown} props={props} account={account} /> : null}
        </main>
      </div>
    </div>
  );
}

function StepView({
  step,
  props,
  account,
}: {
  step: Step;
  props: StepProps;
  account: Account | null;
}) {
  switch (step) {
    case "sign-up":
      return <SignUpStep {...props} />;
    case "check-email":
      return <CheckEmailStep {...props} />;
    case "finish":
      if (!account) return null;
      return account.type === "ngo" ? (
        <FinishNgoStep {...props} account={account} />
      ) : (
        <FinishVolunteerStep {...props} account={account} />
      );
    case "sign-in":
      return <SignInStep {...props} />;
    case "forgot":
      return <ForgotStep {...props} />;
    case "forgot-sent":
      return <ForgotSentStep {...props} />;
    case "reset":
      return <ResetStep {...props} />;
    case "home":
      return null;
  }
}

const PROMISES = [
  "Nonprofits describe a problem in their own words. Discovery is free.",
  "Volunteer developers build it, and the code stays open source.",
  "Your organisation’s private information is seen only by you, your volunteer and the ai4good team.",
];

function BrandPanel() {
  return (
    <aside className="flex w-80 shrink-0 flex-col gap-7 bg-green-900 px-14 py-16 text-green-50 lg:w-[520px]">
      <span className="text-xl font-bold tracking-wide text-white">ai4good</span>
      <h2 className="text-[34px] leading-[42px] font-bold text-white">
        Software for nonprofits, built by volunteers with AI.
      </h2>
      <ul className="flex flex-col gap-4.5 text-base leading-6 text-green-100">
        {PROMISES.map((line) => (
          <li key={line} className="flex gap-3">
            <Check aria-hidden="true" className="mt-px size-[22px] shrink-0 text-green-300" />
            <span>{line}</span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
