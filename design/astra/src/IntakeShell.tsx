import { useMemo, useState } from "react";
import { NextScreenView } from "@/components/org-home/NextScreen";
import { IntakeScreen, type ProjectId } from "@/components/project-intake";
import { openOrgProfile } from "./settings-links";
import { intakeSelection, openIntakeFixture } from "./intake-fixture-port";

export function IntakeShell() {
  const [selection] = useState(intakeSelection);
  const fixture = useMemo(() => openIntakeFixture(selection.scenario, selection.pace), [selection]);
  const [signIns, setSignIns] = useState(0);
  const [pastChat, setPastChat] = useState<ProjectId | null>(null);
  if (pastChat !== null)
    return (
      <div className="intake-shell p-4" data-runtime="fixtures-only">
        <NextScreenView
          target="past-chat"
          project={fixture.titleOf(pastChat)}
          banner={null}
          onBack={() => setPastChat(null)}
        />
      </div>
    );
  return (
    <div className="intake-shell" data-runtime="fixtures-only">
      <IntakeScreen
        key={signIns}
        port={fixture.port}
        start={signIns === 0 ? fixture.start : "home"}
        discoveryChat={() => (
          <p className="m-0 border-t border-border pt-2.5 text-sm text-muted-foreground">
            This sample ends after the first message. The planning chat continues on its own screen.
          </p>
        )}
        onOwnHome={() => undefined}
        onOrgProfile={openOrgProfile}
        onVolunteerProfile={() => undefined}
        onPastChat={setPastChat}
        onSignIn={() => {
          fixture.signIn();
          setSignIns((count) => count + 1);
        }}
      />
    </div>
  );
}
