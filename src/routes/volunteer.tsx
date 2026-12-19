import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { VolunteerHomeScreen, type OpenTarget } from "@/components/volunteer-home";
import { volunteerHomePort } from "@/lib/volunteer-home-port";

export const Route = createFileRoute("/volunteer")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { view?: "profile" } =>
    search.view === "profile" ? { view: "profile" } : {},
  component: VolunteerHomePage,
});

function VolunteerHomePage() {
  const navigate = useNavigate();
  const { view } = Route.useSearch();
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
          void navigate({ to: "/invitations/$matchId", params: { matchId: links.matchId } });
        return;
      case "prd-workspace":
      case "prd-read":
        void navigate({ to: "/prd/$organizationId/$projectId", params });
        return;
      case "prd-answers":
        void navigate({ to: "/prd/$organizationId/$projectId", params, hash: "answers" });
        return;
      case "ui-design":
      case "project-page":
        void navigate({ to: "/projects/$organizationId/$projectId", params });
        return;
    }
  }

  return (
    <VolunteerHomeScreen
      port={port}
      startOn={view === "profile" ? "profile" : "home"}
      onOpen={open}
    />
  );
}
