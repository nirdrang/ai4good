import type { HistoryState } from "@tanstack/history";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { VolunteerHomeScreen, type OpenTarget } from "@/components/volunteer-home";
import { volunteerHomePort } from "@/lib/volunteer-home-port";

export const Route = createFileRoute("/volunteer")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { view?: "profile" } =>
    search.view === "profile" ? { view: "profile" } : {},
  component: VolunteerHomePage,
});

const keepEntry = (state: HistoryState): HistoryState => ({ ...state, ...window.history.state });

const awayEntry = (state: unknown): boolean =>
  typeof (state as { volunteerHome?: { away?: unknown } }).volunteerHome?.away === "object";

let mountedBefore = false;

function screenSettles(): Promise<false> {
  return new Promise((resolve) => {
    const done = () => {
      clearTimeout(timer);
      window.removeEventListener("popstate", done);
      resolve(false);
    };
    const timer = setTimeout(done, 250);
    window.addEventListener("popstate", done);
  });
}

function VolunteerHomePage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { view } = Route.useSearch();
  const [returning] = useState(() => {
    const before = mountedBefore;
    mountedBefore = true;
    return before && "volunteerHome" in (window.history.state ?? {});
  });

  // The router handles a history move before the screen can keep its unsaved profile edits, so it waits for the screen's answer.
  useEffect(
    () =>
      router.history.block({
        enableBeforeUnload: false,
        blockerFn: ({ nextLocation, action }) =>
          action === "PUSH" || action === "REPLACE" || !awayEntry(nextLocation.state)
            ? false
            : screenSettles(),
      }),
    [router],
  );
  const [port] = useState(() =>
    volunteerHomePort({
      onSignIn: () => void navigate({ to: "/sign-in", search: { return: "/volunteer" } }),
    }),
  );

  function open(target: OpenTarget) {
    const links = port.links(target.projectId);
    if (links === null) return;
    const params = { organizationId: links.organizationId, projectId: target.projectId };
    switch (target.kind) {
      case "invitation":
        if (links.matchId !== null)
          void navigate({
            to: "/invitations/$matchId",
            params: { matchId: links.matchId },
            replace: true,
            state: keepEntry,
          });
        return;
      case "prd-workspace":
      case "prd-read":
        void navigate({
          to: "/prd/$organizationId/$projectId",
          params,
          replace: true,
          state: keepEntry,
        });
        return;
      case "prd-answers":
        void navigate({
          to: "/prd/$organizationId/$projectId",
          params,
          hash: "answers",
          replace: true,
          state: keepEntry,
        });
        return;
      case "ui-design":
      case "project-page":
        void navigate({
          to: "/projects/$organizationId/$projectId",
          params,
          replace: true,
          state: keepEntry,
        });
        return;
    }
  }

  return (
    <VolunteerHomeScreen
      port={port}
      startOn={view === "profile" ? "profile" : "home"}
      focusHeading={returning}
      onOpen={open}
    />
  );
}
