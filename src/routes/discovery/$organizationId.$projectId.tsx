import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { DiscoveryReview, DiscoveryScreen } from "@/components/discovery";
import { backSettled } from "@/components/discovery/use-back-closes";
import { discoveryPort } from "@/lib/discovery-port";
import { getSupabase } from "@/lib/supabase";

export const Route = createFileRoute("/discovery/$organizationId/$projectId")({
  ssr: false,
  component: DiscoveryPage,
});

function DiscoveryPage() {
  const { organizationId, projectId } = Route.useParams();
  const navigate = useNavigate();
  const [session, setSession] = useState<"unknown" | "signed-out" | "signed-in">("unknown");
  const [person, setPerson] = useState({ name: "", email: "" });
  const [review, setReview] = useState(() => location.hash === "#review");
  const [returnFocus, setReturnFocus] = useState<{ questionId: string; nonce: number } | null>(null);
  const nonce = useRef(0);
  const port = useMemo(() => discoveryPort({ organizationId, projectId }), [organizationId, projectId]);

  useEffect(() => {
    const { data } = getSupabase().auth.onAuthStateChange((_event, next) => {
      setSession(next ? "signed-in" : "signed-out");
      const metadata = next?.user.user_metadata as { full_name?: unknown; name?: unknown } | undefined;
      const name = typeof metadata?.full_name === "string" ? metadata.full_name : typeof metadata?.name === "string" ? metadata.name : "";
      setPerson({ name, email: next?.user.email ?? "" });
    });
    return () => data.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const update = () => setReview(location.hash === "#review");
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);

  useEffect(() => {
    if (session !== "signed-out") return;
    const here = location.pathname + location.hash;
    void backSettled().then(() =>
      navigate({ to: "/sign-in", search: { return: here }, replace: true }),
    );
  }, [session, navigate]);

  if (session !== "signed-in") return null;
  const account = { ...person, onSignOut: () => { void getSupabase().auth.signOut(); }, onOrgProfile: () => void navigate({ to: "/home", search: { view: "profile" } }) };
  const openPlan = () => { void navigate({ to: "/prd/$organizationId/$projectId", params: { organizationId, projectId } }); };
  return (
    <main className="flex h-dvh min-h-0 min-w-0 flex-col overflow-hidden bg-background p-3 text-foreground md:p-4">
      <div hidden={review} className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <DiscoveryScreen port={port} account={account} active={!review} returnFocus={returnFocus} draftKey={`discovery-draft:${projectId}`} onOpenPlan={openPlan} onOpenReview={() => { location.hash = "review"; }} />
      </div>
      {review ? (
        <DiscoveryReview port={port} account={account} onOpenPlan={openPlan} draftKey={`discovery-review-draft:${projectId}`} onBackToChat={(questionId) => {
          setReturnFocus(questionId === null ? null : { questionId, nonce: ++nonce.current });
          location.hash = "";
        }} />
      ) : null}
    </main>
  );
}
