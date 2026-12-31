import {
  ProfileNotSaved,
  type HomeSnapshot,
  type VolunteerHomePort,
} from "../components/volunteer-home/port";
import {
  CAUSES,
  type AssignedProject,
  type CauseId,
  type Invitation,
  type Notice,
  type ProfileInput,
} from "../components/volunteer-home/model";
import { answerReadsSettled } from "./answer-reads";
import { openSession, refuseOrganisationAccount, signOutHere } from "./open-session";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

export type HomeLinks = { matchId: string | null; organizationId: string };

export type RealVolunteerHomePort = VolunteerHomePort & {
  links(projectId: string): HomeLinks | null;
};

const SIGNED_OUT: HomeSnapshot = { kind: "signed-out" };

type Answer = {
  volunteer: { name: string; email: string; github: { login: string; url: string } };
  invitation: (Invitation & { matchId: string; organizationId: string }) | null;
  project: (AssignedProject & { organizationId: string }) | null;
  profile: {
    github: { publicRepos: number; recentActivity: string; topLanguages: string[] };
    skills: string[];
    causes: string[];
    hours: number;
    bio: string;
  };
  notice: Notice | null;
};

const causeId = (label: string): CauseId | null =>
  CAUSES.find((cause) => cause.label.toLowerCase() === label)?.id ?? null;

const causeLabel = (id: CauseId): string =>
  CAUSES.find((cause) => cause.id === id)!.label.toLowerCase();

export function volunteerHomePort(opts: { onSignIn: () => void }): RealVolunteerHomePort {
  const links = new Map<string, HomeLinks>();
  let unshownCauses: string[] = [];

  async function post(fn: string, body: Record<string, unknown>): Promise<Response | null> {
    const { data } = await getSupabase().auth.getSession();
    const token = data.session?.access_token ?? null;
    if (token === null) return null;
    return fetch(`${supabaseUrl().replace(/\/$/, "")}/functions/v1/${fn}`, {
      method: "POST",
      headers: {
        apikey: supabasePublishableKey(),
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
  }

  async function load(): Promise<HomeSnapshot> {
    await answerReadsSettled();
    const response = await post("volunteer-home", {
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (response === null || response.status === 401) return SIGNED_OUT;
    if (response.status === 403) await refuseOrganisationAccount();
    const body = (await response.json().catch(() => null)) as (Answer & { ok: true }) | null;
    if (!response.ok || body?.ok !== true)
      throw new Error(`volunteer-home answered ${response.status}`);
    links.clear();
    unshownCauses = body.profile.causes.filter((label) => causeId(label) === null);
    const { invitation, project } = body;
    if (invitation)
      links.set(invitation.projectId, {
        matchId: invitation.matchId,
        organizationId: invitation.organizationId,
      });
    if (project) links.set(project.id, { matchId: null, organizationId: project.organizationId });
    return {
      kind: "ready",
      volunteer: body.volunteer,
      invitation,
      project,
      profile: {
        ...body.profile,
        causes: body.profile.causes.map(causeId).filter((id): id is CauseId => id !== null),
      },
      notice: body.notice,
    };
  }

  return {
    session: openSession("volunteer-profile"),
    links: (projectId) => links.get(projectId) ?? null,
    load,
    async saveProfile(input: ProfileInput) {
      const response = await post("set-volunteer-profile", {
        skills: input.skills,
        causes: [...input.causes.map(causeLabel), ...unshownCauses],
        availabilityHoursPerWeek: input.hours,
        bio: input.bio.trim() === "" ? null : input.bio,
      });
      if (response === null || response.status === 401)
        throw new ProfileNotSaved(
          "you are signed out. Sign in again in another tab, then press Save",
        );
      if (response.status >= 400 && response.status < 500) {
        const refusal = (await response.json().catch(() => null)) as { reason?: unknown } | null;
        if (typeof refusal?.reason === "string") throw new ProfileNotSaved(refusal.reason);
      }
      if (!response.ok) throw new Error(`set-volunteer-profile answered ${response.status}`);
      return load();
    },
    async signOut() {
      await signOutHere();
      links.clear();
      return SIGNED_OUT;
    },
    signIn() {
      opts.onSignIn();
      return new Promise<HomeSnapshot>(() => {});
    },
  };
}
