import type { HomeSnapshot, OrgHomePort, Person } from "../components/org-home";
import { isCountry, type ProjectSummary, type VolunteerWork } from "../components/org-home/model";
import { openSession, refuseVolunteerAccount, signOutHere } from "./open-session";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

type Answer = { status: number; body: Record<string, unknown> };

const SIGNED_OUT: HomeSnapshot = { kind: "signed-out" };
const DAY_MS = 86_400_000;
const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function optionalText(value: unknown): string | null {
  return typeof value === "string" && value.trim() !== "" ? value : null;
}

function onDay(at: unknown): string {
  const date = new Date(text(at));
  return Number.isNaN(date.getTime()) ? "" : dayMonth.format(date);
}

function saved(at: unknown): string {
  const day = (date: Date) =>
    new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  const when = new Date(text(at));
  if (Number.isNaN(when.getTime())) return "Saved";
  const days = Math.round((day(new Date()) - day(when)) / DAY_MS);
  if (days <= 0) return "Saved today";
  if (days === 1) return "Saved yesterday";
  return `Saved ${days} days ago`;
}

function count(value: unknown): number {
  return typeof value === "number" ? value : 0;
}

function volunteerWork(match: Record<string, unknown>): VolunteerWork | null {
  switch (match.work) {
    case "not-started":
    case "brief-changed":
    case "screens":
      return { kind: match.work };
    case "writing":
      return { kind: "writing", waiting: count(match.waiting) };
    default:
      return null;
  }
}

function projectSummary(value: unknown): ProjectSummary | null {
  if (!record(value) || typeof value.id !== "string" || typeof value.title !== "string")
    return null;
  const base = { id: value.id, title: value.title.trim() || "Untitled draft" };
  switch (value.stage) {
    case "draft":
      return { ...base, stage: "draft", when: saved(value.savedAt) };
    case "discovery":
      return {
        ...base,
        stage: "discovery",
        when: `Public card posted ${onDay(value.submittedAt)}`,
        waitingQuestions: count(value.waitingQuestions),
        publishedBriefChanged: value.briefPublished === true,
      };
    case "brief-ready":
      return {
        ...base,
        stage: "brief-ready",
        when: `Planning chat finished ${onDay(value.finishedAt)}`,
        brief: value.briefPublished === true ? "published" : "confirmed",
      };
    case "matched": {
      const match = record(value.match) ? value.match : {};
      const work = volunteerWork(match);
      if (work === null) return null;
      return {
        ...base,
        stage: "matched",
        when:
          work.kind === "brief-changed"
            ? `Public card posted ${onDay(value.submittedAt)}`
            : `Planning chat finished ${onDay(value.finishedAt)}`,
        volunteer: optionalText(match.volunteer) ?? optionalText(match.volunteerGithub),
        work,
        briefPublished: value.briefPublished === true,
      };
    }
    case "declined":
      return {
        ...base,
        stage: "declined",
        when: `Declined ${onDay(value.declinedAt)}`,
        reason: text(value.reason),
        nextStep: text(value.nextStep),
      };
    default:
      return null;
  }
}

function snapshotOf(body: Record<string, unknown>, org: Record<string, unknown>): HomeSnapshot {
  const person: Person = record(body.person)
    ? { name: text(body.person.name), email: text(body.person.email) }
    : { name: "", email: "" };
  const name = text(org.name);
  const mission = optionalText(org.mission);
  const country = text(org.country);
  const logo = optionalText(org.logo);
  if (mission === null || !isCountry(country))
    return {
      kind: "needs-profile",
      person,
      saved: {
        name,
        mission: mission ?? "",
        country: isCountry(country) ? country : "",
        website: optionalText(org.website) ?? "",
        logo: logo === null ? null : { src: logo },
      },
    };
  return {
    kind: "ready",
    person,
    profile: {
      name,
      mission,
      country,
      website: optionalText(org.website),
      logo: logo === null ? null : { src: logo },
      vetting: org.vetted === true ? "founder-vetted" : "not-vetted",
    },
    projects: (Array.isArray(org.projects) ? org.projects : [])
      .map(projectSummary)
      .filter((project): project is ProjectSummary => project !== null),
  };
}

type RealOrgHomePort = OrgHomePort & { organizationId(): string | null };

export function orgHomePort(opts: { onSignIn: () => void }): RealOrgHomePort {
  const url = (name: string) => `${supabaseUrl().replace(/\/$/, "")}/functions/v1/${name}`;
  let organizationId: string | null = null;

  async function call(name: string, body: Record<string, unknown>): Promise<Answer> {
    const { data } = await getSupabase().auth.getSession();
    const token = data.session?.access_token ?? null;
    if (token === null) return { status: 401, body: {} };
    const response = await fetch(url(name), {
      method: "POST",
      headers: {
        apikey: supabasePublishableKey(),
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });
    const raw = await response.text();
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
    return { status: response.status, body: record(parsed) ? parsed : {} };
  }

  async function load(): Promise<HomeSnapshot> {
    const answer = await call("my-organizations", {});
    if (answer.status === 401) return SIGNED_OUT;
    if (answer.status !== 200 || answer.body.ok !== true)
      throw new Error(`my-organizations answered ${answer.status}`);
    const organizations = Array.isArray(answer.body.organizations) ? answer.body.organizations : [];
    const admin = organizations.find(
      (item): item is Record<string, unknown> => record(item) && item.role === "admin",
    );
    if (admin === undefined) {
      await refuseVolunteerAccount();
      throw new Error("this account is not the admin of an organisation");
    }
    organizationId = text(admin.id);
    return snapshotOf(answer.body, admin);
  }

  async function write(name: string, body: Record<string, unknown>): Promise<HomeSnapshot> {
    if (organizationId === null) throw new Error("no organisation is loaded");
    const answer = await call(name, { organizationId, ...body });
    if (answer.status === 401) return SIGNED_OUT;
    if (answer.status !== 200 || answer.body.ok !== true)
      throw new Error(`${name} answered ${answer.status} ${text(answer.body.kind)}`);
    return load();
  }

  return {
    organizationId: () => organizationId,
    session: openSession("org-profile"),
    load,
    saveProfile: (input) =>
      write("set-organization-profile", {
        name: input.name,
        mission: input.mission,
        country: input.country,
        website: input.website,
        logo: input.logo?.src ?? null,
      }),
    discardDraft: (projectId) => write("project-need", { action: "discard", projectId }),
    async signOut() {
      await signOutHere();
      organizationId = null;
      return SIGNED_OUT;
    },
    signIn() {
      opts.onSignIn();
      return new Promise<HomeSnapshot>(() => {});
    },
  };
}
