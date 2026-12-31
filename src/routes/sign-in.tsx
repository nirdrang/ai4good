import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  AuthScreen,
  isStep,
  type Account,
  type AccountType,
  type AuthSession,
  type Step,
} from "@/components/sign-in";
import { authPort, type RealAuthPort } from "@/lib/auth-port";
import { isReturnPath, returnSearch } from "@/lib/return-path";
import { getSupabase } from "@/lib/supabase";

declare module "@tanstack/history" {
  interface HistoryState {
    authDepth?: number;
  }
}

export const Route = createFileRoute("/sign-in")({
  ssr: false,
  validateSearch: (
    search: Record<string, unknown>,
  ): { step?: Step; return?: string; as?: AccountType } => ({
    ...(typeof search.step === "string" && isStep(search.step) ? { step: search.step } : {}),
    ...returnSearch(search),
    ...(search.as === "ngo" || search.as === "volunteer" ? { as: search.as } : {}),
  }),
  component: SignInPage,
});

type AuthRoute = { step: Step; depth: number };

function readRoute(location: { search: string; state: { authDepth?: number } }): AuthRoute {
  const step = new URLSearchParams(location.search).get("step") ?? "";
  return { step: isStep(step) ? step : "sign-in", depth: location.state.authDepth ?? 0 };
}

function SignInPage() {
  const navigate = useNavigate();
  const router = useRouter();
  const [accountType] = useState(() => {
    const as = new URLSearchParams(router.history.location.search).get("as");
    return (["ngo", "volunteer"] as const).find((type) => type === as);
  });
  const [route, setRoute] = useState(() => readRoute(router.history.location));
  const [returnTo] = useState(() => {
    const path = new URLSearchParams(router.history.location.search).get("return");
    return path !== null && isReturnPath(path) ? path : null;
  });
  const current = useRef(route);
  const [port] = useState(() =>
    authPort(getSupabase(), {
      redirectTo: `${window.location.origin}/sign-in${
        returnTo === null ? "" : `?${new URLSearchParams({ return: returnTo })}`
      }`,
    }),
  );
  const [signedOut, setSignedOut] = useState(false);
  const [finished, setFinished] = useState(false);
  const leaving = useRef(false);
  const { step, depth } = route;

  useEffect(
    () =>
      router.history.subscribe(({ location, action }) => {
        if (action.type !== "BACK" && action.type !== "FORWARD") return;
        current.current = readRoute(location);
        setRoute(current.current);
      }),
    [router],
  );
  useEffect(() => {
    if (step !== "home") leaving.current = false;
  }, [step]);

  const go = useCallback(
    (next: Step, opts?: { replace?: boolean; fresh?: boolean }) => {
      const replace = opts?.replace === true;
      const authDepth = replace || opts?.fresh === true ? 0 : current.current.depth + 1;
      current.current = { step: next, depth: authDepth };
      setRoute(current.current);
      void navigate({
        to: "/sign-in",
        search: { step: next, ...(returnTo === null ? {} : { return: returnTo }) },
        replace,
        state: { authDepth },
      });
    },
    [navigate, returnTo],
  );

  const onSignedIn = useCallback(
    async (account: Account, justFinished: boolean, opts: { replace: boolean }) => {
      if (leaving.current) return;
      leaving.current = true;
      setFinished(justFinished);
      if (returnTo !== null)
        return account.type === "ngo"
          ? void navigate({ to: "/home", search: { return: returnTo }, replace: true })
          : router.history.replace(returnTo);
      if (account.type === "volunteer" && !justFinished)
        return void navigate({ to: "/volunteer", replace: opts.replace });
      const organizationId =
        account.type === "ngo" ? ((await port.status())?.organizationId ?? null) : null;
      if (organizationId === null) return go("home", { replace: opts.replace, fresh: true });
      void navigate({ to: "/home", replace: opts.replace });
    },
    [port, go, navigate, router, returnTo],
  );

  async function signOut() {
    setSignedOut(true);
    await port.signOut();
    go("sign-in", { replace: true });
  }

  if (step === "home")
    return (
      <SignedInHome
        port={port}
        justFinished={finished}
        onSignOut={signOut}
        onSignedOut={() => go("sign-in", { replace: true })}
      />
    );
  return (
    <AuthScreen
      port={port}
      step={step}
      navigate={go}
      back={depth > 0 ? () => router.history.back() : null}
      onSignedIn={(account, justFinished, opts) => void onSignedIn(account, justFinished, opts)}
      signedOut={signedOut}
      accountType={accountType}
    />
  );
}

function SignedInHome({
  port,
  justFinished,
  onSignOut,
  onSignedOut,
}: {
  port: RealAuthPort;
  justFinished: boolean;
  onSignOut: () => Promise<void>;
  onSignedOut: () => void;
}) {
  const [session, setSession] = useState<AuthSession | null>(null);
  useEffect(() => {
    let live = true;
    void port.session().then((current) => live && setSession(current));
    const stop = port.subscribe(setSession);
    return () => {
      live = false;
      stop();
    };
  }, [port]);
  const signedIn = session?.kind === "signed-in";
  useEffect(() => {
    if (session !== null && !signedIn) onSignedOut();
  }, [session, signedIn, onSignedOut]);
  if (session?.kind !== "signed-in") return null;
  return (
    <main className="min-h-dvh bg-muted/50 px-4 pt-6 pb-10 md:pt-14">
      <section data-testid="signed-in-home" className="mx-auto flex max-w-[480px] flex-col gap-5">
        <span className="text-sm font-semibold text-green-800">
          {justFinished ? "Sign-up complete" : "Signed in"}
        </span>
        <h1 className="text-[26px] leading-8 font-bold">
          {session.account.type === "volunteer" ? "Your volunteer profile" : "Signed in"}
        </h1>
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
