import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  OrgHomeScreen,
  type HomeReturn,
  type HomeSnapshot,
  type NextTarget,
} from "@/components/org-home";
import { orgHomePort } from "@/lib/org-home-port";
import { returnSearch } from "@/lib/return-path";

declare module "@tanstack/history" {
  interface HistoryState {
    orgHomeBack?: HomeReturn;
  }
}

export const Route = createFileRoute("/home")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { return?: string; view?: "profile" } => ({
    ...returnSearch(search),
    ...(search.view === "profile" ? { view: "profile" as const } : {}),
  }),
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { return: returnTo, view } = Route.useSearch();
  const signInReturn = returnTo ?? (view === "profile" ? "/home?view=profile" : undefined);
  const port = useMemo(() => {
    const real = orgHomePort({
      onSignIn: () =>
        void navigate({
          to: "/sign-in",
          search: signInReturn === undefined ? {} : { return: signInReturn },
          replace: true,
        }),
    });
    if (returnTo === undefined) return real;
    const onward = (snapshot: HomeSnapshot): HomeSnapshot | Promise<never> => {
      if (snapshot.kind !== "ready") return snapshot;
      router.history.replace(returnTo);
      return new Promise<never>(() => {});
    };
    return {
      ...real,
      load: () => real.load().then(onward),
      saveProfile: (input: Parameters<typeof real.saveProfile>[0]) =>
        real.saveProfile(input).then(onward),
    };
  }, [navigate, router, returnTo, signInReturn]);
  const [resume] = useState(() => router.history.location.state.orgHomeBack ?? null);

  function leave(target: NextTarget, projectId: string | null, back: HomeReturn) {
    const organizationId = port.organizationId();
    if (organizationId === null) return;
    const here = router.history.location;
    router.history.replace(here.href, { ...here.state, orgHomeBack: back });
    router.history.flush();
    switch (target) {
      case "intake":
      case "public-card":
      case "public-list":
        void navigate({
          to: "/projects/$organizationId",
          params: { organizationId },
          search: { view: target === "intake" ? "form" : "list" },
        });
        return;
      case "discovery":
      case "past-chat":
      case "brief":
        if (projectId === null) return;
        void navigate({
          to: "/discovery/$organizationId/$projectId",
          params: { organizationId, projectId },
          hash: target === "brief" ? "review" : undefined,
        });
        return;
      case "project-page":
      case "requirements":
        if (projectId === null) return;
        void navigate({
          to:
            target === "project-page"
              ? "/projects/$organizationId/$projectId"
              : "/prd/$organizationId/$projectId",
          params: { organizationId, projectId },
        });
        return;
    }
  }

  return (
    <OrgHomeScreen
      port={port}
      leave={leave}
      resume={resume}
      startOn={view ?? "home"}
      onProfileDone={router.history.canGoBack() ? () => router.history.back() : undefined}
    />
  );
}
