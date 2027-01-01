import type {
  InvitationPort,
  InvitationSnapshot,
  ReadyInvitation,
} from "../components/volunteer-invitation/port";
import {
  DECLINE_REASONS,
  type Invitation,
  type MatchState,
  type TermsAgreement,
  type TermsStanding,
} from "../components/volunteer-invitation/model";
import { openSession, refuseOrganisationAccount, signOutHere } from "./open-session";
import { getSupabase, supabasePublishableKey, supabaseUrl } from "./supabase";

type Answer = { status: number; body: Record<string, unknown> };

const SIGNED_OUT: InvitationSnapshot = { kind: "signed-out" };

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function texts(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === "string")
    : [];
}

function version(value: unknown): number {
  const parsed = Number(text(value));
  if (!Number.isInteger(parsed))
    throw new Error(`the terms version ${String(value)} is not a number`);
  return parsed;
}

function standingOf(value: unknown): TermsStanding {
  const standing = record(value);
  if (standing.kind === "current") return { kind: "current", agreedOn: text(standing.agreedOn) };
  if (standing.kind === "outdated")
    return {
      kind: "outdated",
      agreedOn: text(standing.agreedOn),
      change: text(standing.change),
      changedPointIds: texts(standing.changedPointIds),
    };
  return { kind: "never" };
}

function agreementOf(value: unknown): TermsAgreement {
  const terms = record(value);
  if (terms.kind === "with-accept")
    return {
      kind: "with-accept",
      version: version(terms.version),
      renewed: terms.renewed === true,
    };
  return { kind: "earlier", agreedOn: text(terms.agreedOn) };
}

function matchOf(value: unknown): MatchState {
  const match = record(value);
  switch (match.kind) {
    case "started": {
      const coordinator = record(match.coordinator);
      const consent = record(match.consent);
      return {
        kind: "started",
        coordinator: { name: text(coordinator.name), role: text(coordinator.role) },
        consent: { acceptedOn: text(consent.acceptedOn), terms: agreementOf(consent.terms) },
        files: records(match.files).map((file) => ({
          id: text(file.id),
          name: text(file.name),
          meta: text(file.meta),
        })),
      };
    }
    case "declined": {
      const reason = DECLINE_REASONS.find((known) => known === match.reason);
      if (reason === undefined) throw new Error("the decline has no known reason");
      return { kind: "declined", reason, note: typeof match.note === "string" ? match.note : null };
    }
    case "expired":
      return { kind: "expired" };
    default:
      return { kind: "invited", terms: standingOf(match.terms) };
  }
}

function invitationOf(value: unknown): Invitation {
  const invitation = record(value);
  const brief = record(invitation.brief);
  const facts = record(invitation.facts);
  return {
    projectTitle: text(invitation.projectTitle),
    projectStopped: invitation.projectStopped === true,
    ngoName: text(invitation.ngoName),
    ngoShortName: text(invitation.ngoShortName),
    ngoPlace: text(invitation.ngoPlace),
    ngoVetted: invitation.ngoVetted === true,
    interestOn: typeof invitation.interestOn === "string" ? invitation.interestOn : null,
    answerBy: text(invitation.answerBy),
    brief: {
      confirmedOn: text(brief.confirmedOn),
      sections: records(brief.sections).map((section) => ({
        key: text(section.key),
        heading: text(section.heading),
        text: text(section.text),
      })),
      openQuestions: records(brief.openQuestions).map((question) => ({
        key: text(question.key),
        question: text(question.question),
        why: text(question.why),
        importance: text(question.importance),
      })),
    },
    facts: {
      tier: text(facts.tier),
      skills: texts(facts.skills),
      causes: texts(facts.causes),
      dataTier: text(facts.dataTier),
    },
    fileCount: typeof invitation.fileCount === "number" ? invitation.fileCount : 0,
  };
}

function snapshotOf(body: Record<string, unknown>): ReadyInvitation {
  const viewer = record(body.viewer);
  const terms = record(body.terms);
  return {
    kind: "ready",
    viewer: { name: text(viewer.name), email: text(viewer.email), github: text(viewer.github) },
    invitation: invitationOf(body.invitation),
    terms: {
      version: version(terms.version),
      date: text(terms.date),
      points: records(terms.points).map((point) => ({
        id: text(point.id),
        text: text(point.text),
      })),
    },
    match: matchOf(body.match),
  };
}

export function volunteerInvitationPort(opts: {
  matchId: string;
  onSignIn: () => void;
}): InvitationPort {
  const url = (name: string) => `${supabaseUrl().replace(/\/$/, "")}/functions/v1/${name}`;

  let page: ReadyInvitation | null = null;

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
    let parsed: unknown = null;
    try {
      parsed = JSON.parse(await response.text());
    } catch {
      parsed = null;
    }
    return { status: response.status, body: record(parsed) };
  }

  async function load(): Promise<InvitationSnapshot> {
    const answer = await call("volunteer-invitation", {
      matchId: opts.matchId,
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    });
    if (answer.status === 401) return SIGNED_OUT;
    if (answer.status === 403 || answer.status === 404) await refuseOrganisationAccount();
    if (answer.status !== 200 || answer.body.ok !== true)
      throw new Error(`volunteer-invitation answered ${answer.status}`);
    page = snapshotOf(answer.body);
    return page;
  }

  async function answer(body: Record<string, unknown>): Promise<ReadyInvitation> {
    const answered = await call("answer-match", { matchId: opts.matchId, ...body });
    if (answered.status !== 200 && answered.status !== 409)
      throw new Error(`answer-match answered ${answered.status} ${text(answered.body.kind)}`);
    if (page !== null && answered.body.kind === "project-stopped")
      return { ...page, invitation: { ...page.invitation, projectStopped: true } };
    const snapshot = await load();
    if (snapshot.kind !== "ready")
      throw new Error("the session ended before the answer was read back");
    if (answered.status === 409 && snapshot.match.kind === "invited")
      throw new Error(`answer-match refused the answer: ${text(answered.body.kind)}`);
    return snapshot;
  }

  return {
    session: openSession(`invitation:${opts.matchId}`),
    load,
    accept: ({ agreedTermsVersion }) =>
      answer({
        answer: "accept",
        ...(agreedTermsVersion === null ? {} : { agreedTermsVersion: String(agreedTermsVersion) }),
      }),
    decline: ({ reason, note }) =>
      answer({ answer: "decline", reason, ...(note === null ? {} : { note }) }),
    async signOut() {
      await signOutHere();
      return SIGNED_OUT;
    },
    signIn() {
      opts.onSignIn();
      return new Promise<InvitationSnapshot>(() => {});
    },
  };
}
