import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { IntakeScreen, type IntakeScreenProps } from "@/components/project-intake";
import { intakePort } from "@/lib/intake-port";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/projects/$organizationId")({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { view?: "list" | "form" } =>
    search.view === "list" || search.view === "form" ? { view: search.view } : {},
  component: ProjectsPage,
});

function ProjectsPage() {
  const { organizationId } = Route.useParams();
  const { view } = Route.useSearch();
  const navigate = useNavigate();
  const [session, setSession] = useState<"unknown" | "signed-out" | "signed-in">("unknown");
  const [generation, setGeneration] = useState(0);
  const [start, setStart] = useState<IntakeScreenProps["start"]>("list");
  const previous = useRef<"unknown" | "signed-out" | "signed-in">("unknown");

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, next) => {
      const now = next ? "signed-in" : "signed-out";
      if (previous.current === "unknown") setStart(now === "signed-in" ? (view ?? "home") : "list");
      if (previous.current === "signed-out" && now === "signed-in") {
        setStart("home");
        setGeneration((count) => count + 1);
      }
      previous.current = now;
      setSession(now);
    });
    return () => data.subscription.unsubscribe();
  }, [view]);

  const port = useMemo(() => intakePort({ organizationId }), [organizationId]);

  if (session === "unknown") return null;
  return (
    <IntakeScreen
      key={generation}
      port={port}
      start={start}
      onSignIn={() =>
        void navigate({
          to: "/sign-in",
          search: { return: `/projects/${organizationId}?view=list` },
        })
      }
      onOwnHome={(home) => void navigate({ to: home === "your-work" ? "/volunteer" : "/home" })}
      onVolunteerProfile={() => void navigate({ to: "/volunteer", search: { view: "profile" } })}
      onOrgProfile={() => void navigate({ to: "/home", search: { view: "profile" } })}
      onPastChat={(projectId) =>
        void navigate({
          to: "/discovery/$organizationId/$projectId",
          params: { organizationId, projectId },
        })
      }
      discoveryChat={(projectId) => (
        <Link
          to="/discovery/$organizationId/$projectId"
          params={{ organizationId, projectId }}
          className="inline-flex min-h-11 items-center self-start text-[15px] font-semibold underline"
        >
          Continue in the planning chat
        </Link>
      )}
    />
  );
}
