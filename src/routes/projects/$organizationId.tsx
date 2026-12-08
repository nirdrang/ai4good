import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { IntakeScreen, type IntakePort, type ProjectId } from "@/components/project-intake";
import { PasswordSignIn } from "@/components/password-sign-in";
import { intakePort } from "@/lib/intake-port";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/projects/$organizationId")({
  ssr: false,
  component: ProjectsPage,
});

function ProjectsPage() {
  const { organizationId } = Route.useParams();
  const [session, setSession] = useState<"unknown" | "signed-out" | "signed-in">("unknown");
  const [signingIn, setSigningIn] = useState(false);
  const [generation, setGeneration] = useState(0);
  const [chatProject, setChatProject] = useState<ProjectId | null>(null);
  const previous = useRef<"unknown" | "signed-out" | "signed-in">("unknown");

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, next) => {
      const now = next ? "signed-in" : "signed-out";
      if (previous.current === "signed-out" && now === "signed-in") {
        setGeneration((count) => count + 1);
        setSigningIn(false);
      }
      previous.current = now;
      setSession(now);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  const port = useMemo<IntakePort>(() => {
    const base = intakePort({ organizationId });
    return {
      ...base,
      discoveryOpening: (projectId) => {
        setChatProject(projectId);
        return base.discoveryOpening(projectId);
      },
    };
  }, [organizationId]);

  if (session === "unknown") return null;
  if (signingIn && session === "signed-out") return <PasswordSignIn />;
  return (
    <IntakeScreen
      key={generation}
      port={port}
      start={session === "signed-in" ? "home" : "list"}
      onSignIn={() => setSigningIn(true)}
      discoveryChat={
        chatProject ? (
          <Link
            to="/discovery/$organizationId/$projectId"
            params={{ organizationId, projectId: chatProject }}
            className="inline-flex min-h-11 items-center self-start text-[15px] font-semibold underline"
          >
            Continue in the planning chat
          </Link>
        ) : null
      }
    />
  );
}
