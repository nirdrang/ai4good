import { isBriefDocument, type BriefDocument, type Importance, type StoredTopic } from './discovery-brief.ts';
import { COMPLEXITY_TIERS, type ComplexityTier } from './scope.ts';
import { DECLINE_REASONS, type DeclineReason } from './volunteer-answer.ts';
import { isRecord } from './write-routes.ts';

type Row = Record<string, unknown>;

export type TermsPoint = { id: string; text: string };
export type Terms = { version: string; date: string; points: TermsPoint[] };
export type TermsStanding =
  | { kind: 'never' }
  | { kind: 'current'; agreedOn: string }
  | { kind: 'outdated'; agreedOn: string; change: string; changedPointIds: string[] };
export type TermsAgreement =
  | { kind: 'with-accept'; version: string; renewed: boolean }
  | { kind: 'earlier'; agreedOn: string };
export type ReferenceFile = { id: string; name: string; meta: string };
export type InvitationMatch =
  | { kind: 'invited'; terms: TermsStanding }
  | {
    kind: 'started';
    coordinator: { name: string; role: string };
    consent: { acceptedOn: string; terms: TermsAgreement };
    files: ReferenceFile[];
  }
  | { kind: 'declined'; reason: DeclineReason; note: string | null }
  | { kind: 'expired' };

export type VolunteerInvitation = {
  viewer: { name: string; email: string; github: string };
  invitation: {
    projectTitle: string;
    ngoName: string;
    ngoShortName: string;
    ngoPlace: string;
    ngoVetted: boolean;
    interestOn: null;
    answerBy: string;
    brief: {
      confirmedOn: string;
      sections: { key: string; heading: string; text: string }[];
      openQuestions: { key: string; question: string; why: string; importance: string }[];
    };
    facts: { tier: string; skills: string[]; causes: string[]; dataTier: string };
    fileCount: number;
  };
  terms: Terms;
  match: InvitationMatch;
};

const TIER_SENTENCE: Record<ComplexityTier, string> = {
  small: 'Small tool: a few screens and one simple list',
  medium: 'Medium tool: several screens and a few linked lists',
  large: 'Large tool: many screens, linked lists and roles',
};

const IMPORTANCE_WORD: Record<Importance, string> = { needed: 'high', suggested: 'medium', later: 'low' };

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function texts(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : [];
}

function rows(value: unknown): Row[] {
  return Array.isArray(value) ? value.filter(isRecord) : [];
}

function day(value: unknown): string {
  const date = new Date(text(value));
  return Number.isNaN(date.getTime()) ? '' : date.toISOString().slice(0, 10);
}

export function ngoShortName(organizationName: string): string {
  const words = organizationName.trim().split(/\s+/);
  return (words[words.length - 1] ?? '').toLowerCase();
}

function sentenceCase(label: string): string {
  return label.charAt(0).toUpperCase() + label.slice(1);
}

function dataTierSentence(dataTier: BriefDocument['dataTier']): string {
  if (dataTier === null) return '';
  if (dataTier.tier === 0) return 'No personal data: the tool keeps no personal information';
  const kind = dataTier.tier === 1 ? 'Personal data' : 'Sensitive personal data';
  return `${kind} (${dataTier.reason}): you work with sample data only`;
}

function agreedAnswer(topic: StoredTopic | undefined): string | null {
  return topic?.state.kind === 'agreed' ? topic.state.answer : null;
}

function briefOf(document: BriefDocument, shortName: string) {
  const sections: { key: string; heading: string; text: string }[] = [];
  const add = (key: string, heading: string, body: string | null | undefined) => {
    if (body) sections.push({ key, heading, text: body });
  };
  add('need', `What the ${shortName} needs`, document.need.text);
  add('priority', 'Main priority', agreedAnswer(document.topics.priority));
  add('information', 'Information the tool handles', agreedAnswer(document.topics.info));
  add('owner', 'Who looks after the tool', agreedAnswer(document.topics.owner));
  for (const id of document.topicOrder) {
    if (id === 'priority' || id === 'info' || id === 'owner') continue;
    const topic = document.topics[id];
    add(id, topic?.title ?? id, agreedAnswer(topic));
  }
  add('users', 'Who uses it today', document.usersToday?.text);
  add('success', `How the ${shortName} will know it works`, document.successMeasure?.text);
  const openQuestions = document.topicOrder
    .map((id) => document.topics[id])
    .filter((topic): topic is StoredTopic => topic !== undefined && topic.state.kind !== 'agreed')
    .map((topic) => ({
      key: topic.id,
      question: topic.plannedQuestion,
      why: topic.why,
      importance: IMPORTANCE_WORD[topic.importance],
    }));
  return { sections, openQuestions };
}

function fileKind(mediaType: string): string {
  if (mediaType.startsWith('image/')) return 'Picture';
  if (mediaType === 'application/pdf') return 'PDF';
  return 'File';
}

function fileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

type Version = { version: string; date: string; points: TermsPoint[]; change: string | null; changedPointIds: string[] };
type Agreement = { version: string; agreedAt: string };

function versionsOf(value: unknown): Version[] {
  return rows(value).map((row) => ({
    version: text(row.version),
    date: text(row.published_on),
    points: rows(row.points).map((point) => ({ id: text(point.id), text: text(point.text) })),
    change: typeof row.change === 'string' ? row.change : null,
    changedPointIds: texts(row.changed_point_ids),
  }));
}

function latestKnown(agreements: readonly Agreement[], versions: readonly Version[]) {
  let best: { agreement: Agreement; index: number } | null = null;
  for (const agreement of agreements) {
    const index = versions.findIndex((version) => version.version === agreement.version);
    if (index >= 0 && (best === null || index >= best.index)) best = { agreement, index };
  }
  return best;
}

export function termsStanding(agreements: readonly Agreement[], versions: readonly Version[]): TermsStanding {
  const best = latestKnown(agreements, versions);
  if (best === null) return { kind: 'never' };
  const agreedOn = day(best.agreement.agreedAt);
  const later = versions.slice(best.index + 1);
  if (later.length === 0) return { kind: 'current', agreedOn };
  return {
    kind: 'outdated',
    agreedOn,
    change: later.map((version) => version.change ?? '').filter((change) => change !== '').join(' '),
    changedPointIds: [...new Set(later.flatMap((version) => version.changedPointIds))],
  };
}

function consentTerms(agreements: readonly Agreement[], versions: readonly Version[], match: Row): TermsAgreement {
  const invitedAt = new Date(text(match.invited_at)).getTime();
  const answeredAt = new Date(text(match.answered_at)).getTime();
  const during = agreements.filter((agreement) => {
    const at = new Date(agreement.agreedAt).getTime();
    return at >= invitedAt && at <= answeredAt;
  });
  const signed = during[during.length - 1];
  if (signed !== undefined) {
    const before = agreements.filter((agreement) => new Date(agreement.agreedAt).getTime() < invitedAt);
    return { kind: 'with-accept', version: signed.version, renewed: latestKnown(before, versions) !== null };
  }
  const earlier = latestKnown(agreements.filter((agreement) => new Date(agreement.agreedAt).getTime() <= answeredAt), versions);
  return { kind: 'earlier', agreedOn: earlier === null ? '' : day(earlier.agreement.agreedAt) };
}

function matchOf(value: Row, agreements: readonly Agreement[], versions: readonly Version[], shortName: string): InvitationMatch {
  const match = isRecord(value.match) ? value.match : {};
  switch (match.state) {
    case 'consented': {
      if (!isRecord(value.coordinator)) throw new Error('a consented invitation has no NGO signer to name as its coordinator');
      return {
        kind: 'started',
        coordinator: { name: text(value.coordinator.name), role: text(value.coordinator.title) },
        consent: { acceptedOn: day(match.answered_at), terms: consentTerms(agreements, versions, match) },
        files: rows(value.files).map((file) => ({
          id: text(file.id),
          name: text(file.name),
          meta: `${fileKind(text(file.media_type))} · ${fileSize(Number(file.size_bytes))} · uploaded by the ${shortName}`,
        })),
      };
    }
    case 'declined': {
      const reason = DECLINE_REASONS.find((known) => known === match.decline_reason);
      if (reason === undefined) throw new Error('a declined invitation has no known decline reason');
      return { kind: 'declined', reason, note: typeof match.decline_note === 'string' ? match.decline_note : null };
    }
    case 'expired':
      return { kind: 'expired' };
    default:
      return { kind: 'invited', terms: termsStanding(agreements, versions) };
  }
}

export function renderVolunteerInvitation(value: unknown): VolunteerInvitation {
  const row = isRecord(value) ? value : {};
  const viewer = isRecord(row.viewer) ? row.viewer : {};
  const organization = isRecord(row.organization) ? row.organization : {};
  const project = isRecord(row.project) ? row.project : {};
  const match = isRecord(row.match) ? row.match : {};
  const brief = isRecord(row.brief) ? row.brief : {};
  const scope = isRecord(row.scope) ? row.scope : {};
  const contract = isRecord(scope.contract) ? scope.contract : {};
  const complexity = isRecord(contract.complexity) ? contract.complexity : {};
  const tier = COMPLEXITY_TIERS.find((known) => known === complexity.tier);
  const document = brief.document;
  if (!isBriefDocument(document)) throw new Error('the invitation has no confirmed brief');
  const shortName = ngoShortName(text(organization.name));
  const versions = versionsOf(row.terms);
  const current = versions[versions.length - 1];
  if (current === undefined) throw new Error('no volunteer terms version is published');
  const agreements = rows(row.agreements).map((agreement) => ({
    version: text(agreement.version),
    agreedAt: text(agreement.agreed_at),
  }));
  const causes = texts(scope.cause_labels);

  return {
    viewer: { name: text(viewer.name), email: text(viewer.email), github: text(viewer.github) },
    invitation: {
      projectTitle: text(project.title),
      ngoName: text(organization.name),
      ngoShortName: shortName,
      ngoPlace: text(organization.country),
      ngoVetted: organization.vetted === true,
      interestOn: null,
      answerBy: day(match.answer_by),
      brief: { confirmedOn: day(brief.confirmed_at), ...briefOf(document, shortName) },
      facts: {
        tier: tier === undefined ? '' : TIER_SENTENCE[tier],
        skills: texts(contract.suggestedStack),
        causes: (causes.length > 0 ? causes : document.causeLabels).map(sentenceCase),
        dataTier: dataTierSentence(document.dataTier),
      },
      fileCount: Number(row.file_count) || 0,
    },
    terms: { version: current.version, date: current.date, points: current.points },
    match: matchOf(row, agreements, versions, shortName),
  };
}
