import { WrongAccount } from "./WrongAccount";

export function VolunteersOnly({ organisation }: { organisation: string }) {
  return (
    <WrongAccount
      testId="volunteers-only"
      heading="This page is for volunteers"
      line={`You are signed in as ${organisation}, an organisation account.`}
      home={{ href: "/home", label: "Go to your projects" }}
    />
  );
}
