import { useCallback, useEffect, useReducer, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { AuthScreen, isStep, type Account, type Step } from "@/components/sign-in";
import {
  AUTH_SCENARIOS,
  openAuthWorld,
  type AuthPace,
  type AuthScenario,
  type AuthWorld,
  type Outbox,
  type Person,
} from "./auth-fixture-world";

type AuthRoute = { step: Step; depth: number };

function authSelection(search = location.search): { scenario: AuthScenario; pace: AuthPace } {
  const params = new URLSearchParams(search);
  const requested = params.get("scenario");
  const scenario = AUTH_SCENARIOS.find((item) => item === requested) ?? "sign-up";
  return { scenario, pace: params.get("pace") === "test" ? "test" : "demo" };
}

function readRoute(): AuthRoute {
  const name = location.hash.slice("#auth/".length);
  const depth = (history.state as { authDepth?: number } | null)?.authDepth ?? 0;
  return { step: isStep(name) ? name : "sign-up", depth };
}

export function AuthShell() {
  const [selection] = useState(authSelection);
  const [world] = useState(() =>
    openAuthWorld(selection.scenario, { pace: selection.pace, now: () => Date.now() }),
  );
  const [route, setRoute] = useState(readRoute);
  const [signedOut, setSignedOut] = useState(false);
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => world.watch(refresh), [world]);
  useEffect(() => {
    const moved = () => setRoute(readRoute());
    window.addEventListener("popstate", moved);
    window.addEventListener("hashchange", moved);
    return () => {
      window.removeEventListener("popstate", moved);
      window.removeEventListener("hashchange", moved);
    };
  }, []);

  const navigate = useCallback((step: Step, opts?: { replace?: boolean; fresh?: boolean }) => {
    const replace = opts?.replace === true;
    const depth = replace || opts?.fresh === true ? 0 : readRoute().depth + 1;
    const url = `${location.pathname}${location.search}#auth/${step}`;
    if (replace) history.replaceState({ authDepth: depth }, "", url);
    else history.pushState({ authDepth: depth }, "", url);
    setRoute({ step, depth });
  }, []);
  const onSignedIn = useCallback(
    (_account: Account, _justFinished: boolean, opts: { replace: boolean }) =>
      navigate("home", { replace: opts.replace, fresh: true }),
    [navigate],
  );
  const back = useCallback(() => history.back(), []);

  async function signOut() {
    setSignedOut(true);
    await world.port.signOut();
    navigate("sign-in", { replace: true });
  }

  const outbox = world.outbox();
  const people =
    route.step === "sign-in" ? (
      <ProviderPeople google={world.googleSignIn()} />
    ) : route.step === "sign-up" && selection.scenario === "sign-up" ? (
      <SignUpPeople />
    ) : null;
  return (
    <div className="auth-shell flex min-h-dvh flex-col text-base leading-normal xl:flex-row">
      <div
        className={`min-w-0 flex-1 ${outbox.kind === "empty" && !people ? "" : "max-xl:flex-none max-xl:*:min-h-0"}`}
      >
        {route.step === "home" ? (
          <SignedInHome
            world={world}
            onSignOut={signOut}
            onSignedOut={() => navigate("sign-in", { replace: true })}
          />
        ) : (
          <AuthScreen
            port={world.port}
            step={route.step}
            navigate={navigate}
            back={route.depth > 0 ? back : null}
            onSignedIn={onSignedIn}
            signedOut={signedOut}
          />
        )}
      </div>
      {outbox.kind === "empty" && !people ? null : (
        <aside className="flex flex-col gap-3 border-t border-border bg-background p-4 xl:w-72 xl:shrink-0 xl:border-t-0 xl:border-l">
          {people}
          {outbox.kind === "empty" ? null : <SampleOutbox world={world} outbox={outbox} />}
        </aside>
      )}
    </div>
  );
}

function PreviewBox({ testId, children }: { testId: string; children: ReactNode }) {
  return (
    <div
      data-testid={testId}
      className="flex max-w-[480px] flex-col gap-2.5 rounded-xl border border-dashed border-muted-foreground bg-muted/50 p-3.5 wrap-anywhere"
    >
      <span className="text-[13px] font-semibold tracking-wide text-muted-foreground uppercase">
        Design preview only
      </span>
      {children}
    </div>
  );
}

function ProviderPeople({ google }: { google: Person }) {
  return (
    <PreviewBox testId="preview-providers">
      <p className="text-sm leading-5">
        Google signs in as {google.name.split(" ")[0]} ({google.email}) and GitHub as Sam
        (@samrivera). In the app, each person uses their own Google or GitHub account.
      </p>
    </PreviewBox>
  );
}

function SignUpPeople() {
  return (
    <PreviewBox testId="preview-sign-up-people">
      <p className="text-sm leading-5">
        This sample starts with no accounts, so Dana and Sam can sign up from the start. Google
        signs up as Dana for a nonprofit and as Sam for a volunteer; GitHub signs up as Sam.
      </p>
    </PreviewBox>
  );
}

function SampleOutbox({ world, outbox }: { world: AuthWorld; outbox: Outbox }) {
  if (outbox.kind === "empty") return null;
  const known = world.knownEmails();
  return (
    <PreviewBox testId={outbox.kind === "reset" ? "preview-reset-box" : "preview-open-link"}>
      {outbox.kind === "confirm" ? (
        <>
          <p className="text-sm leading-5">A confirmation mail to {outbox.email} is waiting.</p>
          <Button
            type="button"
            variant="outline"
            data-testid="preview-confirm"
            onClick={() => world.openConfirmation()}
            className="h-11 rounded-lg border-muted-foreground text-[15px] font-semibold"
          >
            Open the confirmation link
          </Button>
        </>
      ) : outbox.kind === "confirmed" ? (
        <p data-testid="preview-confirmed" className="text-sm leading-5">
          You opened the confirmation link for {outbox.email}. It confirmed that account and signed
          it in.
        </p>
      ) : outbox.kind === "taken" ? (
        <p className="text-sm leading-5 text-muted-foreground">
          This email already has an account in this preview, so no confirmation link was sent. The
          real app sends nothing either. Sign in or reset the password instead.
        </p>
      ) : outbox.known ? (
        <>
          <p className="text-sm leading-5">A reset mail to {outbox.email} is waiting.</p>
          <Button
            type="button"
            variant="outline"
            data-testid="preview-reset-link"
            onClick={() => world.openResetLink()}
            className="h-11 rounded-lg border-muted-foreground text-[15px] font-semibold"
          >
            Open the reset link
          </Button>
        </>
      ) : (
        <p className="text-sm leading-5 text-muted-foreground">
          No account in this preview uses that email, so no link was sent.
          {known.length > 0 ? ` Try ${known.join(" or ")}.` : null}
        </p>
      )}
    </PreviewBox>
  );
}

type HomeKind = "ngo" | "volunteer" | "ngo-return" | "volunteer-return";

const HOME: Record<HomeKind, { title: string; text: string; end: string }> = {
  ngo: {
    title: "Your account is ready",
    text: "You are signed in. Next you finish your organisation profile: what it does and where it works.",
    end: 'End of this preview. In the app, a "Set up organisation profile" button continues to the next screen.',
  },
  volunteer: {
    title: "Your volunteer profile",
    text: "Your profile shows your GitHub work. Browse public projects and mark the ones you would like to build.",
    end: 'End of this preview. In the app, this is the volunteer profile with a "Browse projects" button.',
  },
  "ngo-return": {
    title: "Your projects",
    text: "No projects yet. Start a new project to describe a problem; Discovery then asks you questions about it.",
    end: 'End of this preview. In the app, this is Your projects with a "Start a new project" button.',
  },
  "volunteer-return": {
    title: "Your volunteer profile",
    text: "Your profile shows your GitHub work. Browse public projects and mark the ones you would like to build.",
    end: 'End of this preview. In the app, this is the volunteer profile with a "Browse projects" button.',
  },
};

function homeKind(account: Account, justFinished: boolean): HomeKind {
  if (account.type === "ngo") return justFinished ? "ngo" : "ngo-return";
  return justFinished ? "volunteer" : "volunteer-return";
}

function SignedInHome({
  world,
  onSignOut,
  onSignedOut,
}: {
  world: AuthWorld;
  onSignOut: () => Promise<void>;
  onSignedOut: () => void;
}) {
  const session = world.session();
  const signedIn = session.kind === "signed-in";
  useEffect(() => {
    if (!signedIn) onSignedOut();
  }, [signedIn, onSignedOut]);
  useEffect(() => {
    document
      .querySelector<HTMLElement>("[data-testid=signed-in-home] h1")
      ?.focus({ preventScroll: true });
  }, []);
  if (session.kind !== "signed-in") return null;
  const kind = homeKind(session.account, session.justFinished);
  const copy = HOME[kind];
  const ack = kind === "ngo" ? world.acknowledgments().at(-1) : undefined;
  return (
    <main className="min-h-dvh bg-muted/50 px-4 pt-6 pb-10 md:pt-14">
      <section data-testid="signed-in-home" className="mx-auto flex max-w-[480px] flex-col gap-5">
        <div className="flex flex-col gap-2">
          <span className="text-sm font-semibold text-green-800">
            {session.justFinished ? "Sign-up complete" : "Signed in"}
          </span>
          <h1 tabIndex={-1} className="text-[26px] leading-8 font-bold focus:outline-none">
            {copy.title}
          </h1>
          <p className="text-base leading-6">{copy.text}</p>
        </div>
        <p
          data-testid="preview-end"
          className="rounded-lg border border-dashed border-muted-foreground px-3.5 py-3 text-sm leading-5 text-muted-foreground"
        >
          {copy.end}
          {ack
            ? ` Recorded: ${ack.signerName}, ${ack.signerTitle}, agreed for ${ack.orgName} with the authority statement.`
            : null}
        </p>
        <div className="flex flex-col gap-1 rounded-xl border border-border bg-background p-4">
          <span className="text-[13px] text-muted-foreground">Signed in as</span>
          <span data-testid="signed-in-as" className="text-base font-semibold wrap-anywhere">
            {session.account.who}
          </span>
        </div>
        <Button
          type="button"
          variant="outline"
          data-testid="sign-out"
          onClick={() => void onSignOut()}
          className="h-12 rounded-lg border-muted-foreground text-base font-semibold"
        >
          Sign out
        </Button>
      </section>
    </main>
  );
}
