import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ProjectPageScreen } from "@/components/project-page";
import type { Destination } from "@/components/project-page/model";
import { projectPagePort } from "@/lib/project-page-port";

declare module "@tanstack/history" {
  interface HistoryState {
    projectPageBack?: string;
  }
}

export const Route = createFileRoute("/projects/$organizationId_/$projectId")({
  ssr: false,
  component: ProjectPage,
});

function ProjectPage() {
  const { organizationId, projectId } = Route.useParams();
  const navigate = useNavigate();
  const router = useRouter();
  const [port] = useState(() =>
    projectPagePort({
      organizationId,
      projectId,
      onSignIn: () =>
        void navigate({ to: "/sign-in", search: { return: router.history.location.pathname } }),
    }),
  );
  const [resume] = useState(() => router.history.location.state.projectPageBack ?? null);

  function leave(to: Destination, returnTo: string): boolean {
    const target = realRoute(to);
    if (target === null) return false;
    const here = router.history.location;
    router.history.replace(here.href, { ...here.state, projectPageBack: returnTo });
    router.history.flush();
    target();
    return true;
  }

  function realRoute(to: Destination): (() => void) | null {
    switch (to) {
      case "prd":
      case "prd-read":
        return () =>
          void navigate({
            to: "/prd/$organizationId/$projectId",
            params: { organizationId, projectId },
          });
      case "brief":
        return port.viewer() === "ngo-admin"
          ? () =>
              void navigate({
                to: "/discovery/$organizationId/$projectId",
                params: { organizationId, projectId },
                hash: "review",
              })
          : null;
      case "your-projects":
        return () => void navigate({ to: "/home" });
      case "public-list":
        return () =>
          void navigate({
            to: "/projects/$organizationId",
            params: { organizationId },
            search: { view: "list" },
          });
      default:
        return null;
    }
  }

  return <ProjectPageScreen port={port} leave={leave} resume={resume} />;
}
