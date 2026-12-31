import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { InvitationScreen } from "@/components/volunteer-invitation";
import { volunteerInvitationPort } from "@/lib/volunteer-invitation-port";

export const Route = createFileRoute("/invitations/$matchId")({
  ssr: false,
  component: InvitationPage,
});

function InvitationPage() {
  const { matchId } = Route.useParams();
  const navigate = useNavigate();
  const port = useMemo(
    () =>
      volunteerInvitationPort({
        matchId,
        onSignIn: () =>
          void navigate({
            href: `/sign-in?return=${encodeURIComponent(`/invitations/${matchId}`)}`,
            replace: true,
          }),
      }),
    [matchId, navigate],
  );
  return (
    <InvitationScreen
      port={port}
      onProfile={() => void navigate({ to: "/volunteer", search: { view: "profile" } })}
    />
  );
}
