import type { Consent, MatchState } from "../../../src/components/volunteer-invitation/model";
import type {
  InvitationPort,
  InvitationSnapshot,
  ReadyInvitation,
} from "../../../src/components/volunteer-invitation/port";
import {
  INVITATION_CALL_PROBE,
  INVITATION_COORDINATOR,
  INVITATION_FILES,
  INVITATION_GIVEN,
  INVITATION_SAVE_MS,
  INVITATION_SCENARIOS,
  INVITATION_TERMS,
  INVITATION_VIEWER,
  SAMPLE_TODAY,
  type InvitationPace,
  type InvitationScenario,
} from "./volunteer-invitation-fixture-data";

export type InvitationCall =
  | { readonly event: "terms-agreed"; readonly version: number }
  | { readonly event: "consented" }
  | { readonly event: "declined"; readonly reason: string; readonly note: string | null };

export function invitationSelection(search = location.search): {
  scenario: InvitationScenario;
  pace: InvitationPace;
} {
  const params = new URLSearchParams(search);
  const requested = params.get("scenario");
  const scenario = INVITATION_SCENARIOS.find((item) => item === requested) ?? "invitation-first";
  const pace: InvitationPace = params.get("pace") === "demo" ? "demo" : "test";
  return { scenario, pace };
}

async function record(call: InvitationCall): Promise<void> {
  const probe = (globalThis as Record<string, unknown>)[INVITATION_CALL_PROBE];
  if (typeof probe === "function") await probe(JSON.stringify(call));
}

export function invitationFixturePort(
  scenario: InvitationScenario,
  pace: InvitationPace,
): InvitationPort {
  const given = INVITATION_GIVEN[scenario];
  let signedIn = true;
  let match: MatchState = given.match;
  let invitation = given.invitation;
  const pause = () => new Promise((resolve) => setTimeout(resolve, INVITATION_SAVE_MS[pace]));

  function ready(): ReadyInvitation {
    return {
      kind: "ready",
      viewer: INVITATION_VIEWER,
      invitation,
      terms: INVITATION_TERMS,
      match,
    };
  }

  const snapshot = (): InvitationSnapshot => (signedIn ? ready() : { kind: "signed-out" });

  return {
    load: async () => snapshot(),
    async accept({ agreedTermsVersion }) {
      await pause();
      if (match.kind !== "invited") return ready();
      if (given.stopsBeforeAnswer) {
        invitation = { ...invitation, projectStopped: true };
        throw new Error("the project is not going ahead");
      }
      const standing = match.terms;
      let consent: Consent;
      if (agreedTermsVersion !== null) {
        await record({ event: "terms-agreed", version: agreedTermsVersion });
        consent = {
          acceptedOn: SAMPLE_TODAY,
          terms: {
            kind: "with-accept",
            version: agreedTermsVersion,
            renewed: standing.kind === "outdated",
          },
        };
      } else if (standing.kind === "current") {
        consent = {
          acceptedOn: SAMPLE_TODAY,
          terms: { kind: "earlier", agreedOn: standing.agreedOn },
        };
      } else {
        throw new Error("the volunteer terms must be agreed before this consent");
      }
      await record({ event: "consented" });
      match = {
        kind: "started",
        coordinator: INVITATION_COORDINATOR,
        consent,
        files: INVITATION_FILES,
      };
      return ready();
    },
    async decline({ reason, note }) {
      await pause();
      if (match.kind !== "invited") return ready();
      if (given.stopsBeforeAnswer) invitation = { ...invitation, projectStopped: true };
      await record({ event: "declined", reason, note });
      match = { kind: "declined", reason, note };
      return ready();
    },
    async signOut() {
      signedIn = false;
      return snapshot();
    },
    async signIn() {
      signedIn = true;
      return snapshot();
    },
  };
}
