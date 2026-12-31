import { WrongAccount } from "./WrongAccount";

export function OrganisationsOnly({ volunteer }: { volunteer: string }) {
  return (
    <WrongAccount
      testId="organisations-only"
      heading="This page is for organisations"
      line={`You are signed in as ${volunteer}, a volunteer account. Your invitations and your project are on your own page.`}
      home={{ href: "/volunteer", label: "Go to your work" }}
    />
  );
}
