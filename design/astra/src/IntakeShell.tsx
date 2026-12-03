import { useMemo, useState } from "react";
import { IntakeScreen } from "@/components/project-intake";
import { intakeSelection, openIntakeFixture } from "./intake-fixture-port";

export function IntakeShell() {
  const [selection] = useState(intakeSelection);
  const fixture = useMemo(() => openIntakeFixture(selection.scenario, selection.pace), [selection]);
  const [signIns, setSignIns] = useState(0);
  return (
    <div className="intake-shell" data-runtime="fixtures-only">
      <IntakeScreen
        key={signIns}
        port={fixture.port}
        start={signIns === 0 ? fixture.start : "home"}
        onSignIn={() => {
          fixture.signIn();
          setSignIns((count) => count + 1);
        }}
      />
    </div>
  );
}
