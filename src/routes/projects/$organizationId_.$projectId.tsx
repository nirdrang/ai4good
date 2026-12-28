import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { ProjectPageScreen } from "@/components/project-page";
import type { Destination, Viewer } from "@/components/project-page/model";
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
  return (
    <ProjectPageAt
      key={`${organizationId}/${projectId}`}
      organizationId={organizationId}
      projectId={projectId}
    />
  );
}

function ProjectPageAt({
  organizationId,
  projectId,
}: {
  organizationId: string;
  projectId: string;
}) {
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

  function leave(to: Destination, returnTo: string, as: Viewer): boolean {
    const target = realRoute(to, as);
    if (target === null) return false;
    const here = router.history.location;
    router.history.replace(here.href, { ...here.state, projectPageBack: returnTo });
    router.history.flush();
    target();
    return true;
  }

  function realRoute(to: Destination, as: Viewer): (() => void) | null {
    switch (to) {
      case "prd":
      case "prd-read":
        return () =>
          void navigate({
            to: "/prd/$organizationId/$projectId",
            params: { organizationId, projectId },
          });
      case "brief":
        return as === "ngo-admin"
          ? () =>
              void navigate({
                to: "/discovery/$organizationId/$projectId",
                params: { organizationId, projectId },
                hash: "review",
              })
          : null;
      case "your-projects":
        return () => void navigate({ to: "/home" });
      case "org-profile":
        return () => void navigate({ to: "/home", search: { view: "profile" } });
      case "volunteer-profile":
        return () => void navigate({ to: "/volunteer", search: { view: "profile" } });
      case "public-list":
        return port.viewer() === "ngo-admin" || !port.signedIn()
          ? () =>
              void navigate({
                to: "/projects/$organizationId",
                params: { organizationId },
                search: { view: "list" },
              })
          : null;
      default:
        return null;
    }
  }

  return <ProjectPageScreen port={port} leave={leave} resume={resume} />;
}
