import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { DiscoveryReview, DiscoveryScreen } from "@/components/discovery";
import { PasswordSignIn } from "@/components/password-sign-in";
import { discoveryPort } from "@/lib/discovery-port";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/discovery/$organizationId/$projectId")({
  ssr: false,
  component: DiscoveryPage,
});

function DiscoveryPage() {
  const { organizationId, projectId } = Route.useParams();
  const navigate = Route.useNavigate();
  const [session, setSession] = useState<"unknown" | "signed-out" | "signed-in">("unknown");
  const [review, setReview] = useState(() => location.hash === "#review");
  const [returnFocus, setReturnFocus] = useState<{ questionId: string; nonce: number } | null>(null);
  const nonce = useRef(0);
  const port = useMemo(() => discoveryPort({ organizationId, projectId }), [organizationId, projectId]);

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, next) => {
      setSession(next ? "signed-in" : "signed-out");
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const update = () => setReview(location.hash === "#review");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  if (session === "unknown") return null;
  if (session === "signed-out") return <PasswordSignIn />;
  return (
    <main className="flex h-dvh min-h-0 min-w-0 flex-col overflow-hidden bg-background p-3 text-foreground md:p-4">
      <div hidden={review} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <DiscoveryScreen port={port} active={!review} returnFocus={returnFocus} draftKey={`discovery-draft:${projectId}`} onOpenReview={() => { location.hash = "review"; }} />
      </div>
      {review ? (
        <DiscoveryReview port={port} draftKey={`discovery-review-draft:${projectId}`} onBackToChat={(questionId) => {
          setReturnFocus(questionId === null ? null : { questionId, nonce: ++nonce.current });
          location.hash = "";
        }} onFindVolunteer={() => { void navigate({ to: "/" }); }} />
      ) : null}
    </main>
  );
}
