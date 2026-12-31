import { createFileRoute, useNavigate } from "@tanstack/react-router";
import {
  CoordinatorScreen,
  readCoordinatorRoute,
  type CoordinatorRoute,
} from "@/components/coordinator";

type CoordinatorSearch = { view?: string; tid?: string };

export const Route = createFileRoute("/projects/$organizationId_/$projectId_/coordinator")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): CoordinatorSearch => ({
    view: typeof search.view === "string" ? search.view : undefined,
    tid: typeof search.tid === "string" ? search.tid : undefined,
  }),
  component: CoordinatorPage,
});

function CoordinatorPage() {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const params = new URLSearchParams();
  if (search.view) params.set("view", search.view);
  if (search.tid) params.set("tid", search.tid);
  const route = readCoordinatorRoute(params, "volunteer");

  function go(next: CoordinatorRoute) {
    void navigate({ search: { view: next.view, tid: next.tid ?? undefined } });
  }

  return <CoordinatorScreen viewer="volunteer" route={route} navigate={go} />;
}
