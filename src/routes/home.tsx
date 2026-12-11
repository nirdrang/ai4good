import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { OrgHomeScreen } from "@/components/org-home";
import { orgHomePort } from "@/lib/org-home-port";

export const Route = createFileRoute("/home")({
  ssr: false,
  component: HomePage,
});

function HomePage() {
  const navigate = useNavigate();
  const [port] = useState(() => orgHomePort({ onSignIn: () => void navigate({ to: "/sign-in" }) }));
  return <OrgHomeScreen port={port} />;
}
