import type { HistoryState } from "@tanstack/history";
import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import {
  readEntry,
  VolunteerHomeScreen,
  type AskToLeave,
  type OpenTarget,
} from "@/components/volunteer-home";
import { volunteerHomePort } from "@/lib/volunteer-home-port";

export const Route = createFileRoute("/volunteer")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { view?: "profile" } =>
    search.view === "profile" ? { view: "profile" } : {},
  component: VolunteerHomePage,
});

const HERE = "/volunteer";

const keepEntry = (state: HistoryState): HistoryState => ({ ...state, ...window.history.state });

function VolunteerHomePage() {
  const navigate = useNavigate();
  const router = useRouter();
  const { view } = Route.useSearch();
  const [returning] = useState(() => readEntry(window.history.state) !== null);
  const askToLeave = useRef<AskToLeave | null>(null);

  useEffect(() => {
    const history = router.history;
    return history.block({
      enableBeforeUnload: false,
      blockerFn: ({ currentLocation, nextLocation, action }) => {
        const ask = askToLeave.current;
        if (nextLocation.pathname === HERE || ask === null) return false;
        ask(() => {
          if (action === "PUSH")
            history.push(nextLocation.href, nextLocation.state, { ignoreBlocker: true });
          else if (action === "REPLACE")
            history.replace(nextLocation.href, nextLocation.state, { ignoreBlocker: true });
          else
            history.go(nextLocation.state.__TSR_index - currentLocation.state.__TSR_index, {
              ignoreBlocker: true,
            });
        });
        return true;
      },
    });
  }, [router]);
  const [port] = useState(() =>
    volunteerHomePort({
      onSignIn: () =>
        void navigate({
          to: "/sign-in",
          search: { return: view === "profile" ? `${HERE}?view=profile` : HERE },
          replace: true,
        }),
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
      onEditsHeld={(ask) => (askToLeave.current = ask)}
    />
  );
}
