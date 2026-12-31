import type { TaxonomyRow } from './notification-taxonomy.ts';
import { SCOPE_COPY } from './scope-copy.ts';

export type Copy = {
  subject: string;
  body: string;
};

export function eventInWords(event: string): string {
  const words = event.replace(/[._]/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function text(payload: Record<string, unknown>, key: string): string {
  const value = payload[key];
  return typeof value === 'string' ? value : '';
}

const NAMED: Readonly<Record<string, (payload: Record<string, unknown>) => Copy>> = {
  'triage.approved': () => ({
    subject: 'Your project is approved',
    body: 'Your project is approved and is now visible on the marketplace.',
  }),
  'triage.returned_to_scoped': (payload) => ({
    subject: 'Your project was returned to scoped',
    body: `Your project was returned to scoped. ${text(payload, 'reason')}`,
  }),
  'discovery.fit_declined': (payload) => ({
    subject: 'Discovery fit declined',
    body: `${text(payload, 'reshapingSuggestion')} ${text(payload, 'oversightSentence')}`,
  }),
  'discovery.fit_decline_review': (payload) => ({
    subject: 'Discovery decline to review',
    body: `A Discovery decline is ready for review. Cause: ${text(payload, 'declineCause')}.`,
  }),
  'discovery.decline_overturned': () => ({
    subject: 'Discovery has been reopened',
    body: 'The decline was overturned. Discovery is reopened.',
  }),
  'discovery.regeneration_exhausted': (payload) => ({
    subject: 'Discovery regeneration bound reached',
    body: `${SCOPE_COPY.regenerationExhausted} Last reason: ${text(payload, 'lastReason')}.`,
  }),
  'match.created': (payload) => ({
    subject: 'A project match is ready for your consent',
    body: `A project match is ready. ${text(payload, 'consentCta')}`,
  }),
  'match.consented': (payload) => ({
    subject: `A volunteer accepted your project: ${text(payload, 'project')}`,
    body: `${text(payload, 'volunteer')}, a volunteer developer, accepted your project "${text(payload, 'project')}".\n\n${text(payload, 'nextStep')}`,
  }),
  'access.key_revoked': (payload) => ({
    subject: 'Your virtual key was revoked',
    body: `Your virtual key was revoked. ${text(payload, 'replacementOnDashboard')}`,
  }),
  'pm_item.status_auto_reverted': (payload) => ({
    subject: 'A status change was reversed',
    body: `A status change was reversed. ${text(payload, 'whatToDoInstead')}`,
  }),
  'leftover.released': () => ({
    subject: 'Leftover funds released',
    body: 'Leftover funds were released to your general balance.',
  }),
  'vetting.outcome': (payload) => ({
    subject:
      text(payload, 'outcome') === 'vetted'
        ? 'Your organisation is vetted by ai4good'
        : 'Your organisation is no longer vetted by ai4good',
    body:
      text(payload, 'outcome') === 'vetted'
        ? 'A platform administrator vetted your organisation. Your daily Discovery allowance is now the vetted grant.'
        : "A platform administrator revoked your organisation's vetting.",
  }),
};

export function renderCopy(row: TaxonomyRow, payload: Record<string, unknown>): Copy {
  const named = NAMED[row.event];
  if (named) return named(payload);
  const carried = Object.values(payload)
    .filter((value): value is string => typeof value === 'string' && value.trim().length > 0)
    .join(' ');
  const lead = `${eventInWords(row.event)} notification.`;
  return {
    subject: eventInWords(row.event),
    body: carried ? `${lead} ${carried}` : lead,
  };
}

type EmailLink = { path: string | null; line: string };

function pathWithIds(prefix: string, payload: Record<string, unknown>, keys: readonly string[]): string | null {
  const ids = keys.map((key) => text(payload, key));
  return ids.includes('') ? null : `${prefix}/${ids.join('/')}`;
}

const EMAIL_LINKS: Readonly<Record<string, (payload: Record<string, unknown>) => EmailLink | null>> = {
  'match.created': (payload) => ({
    path: pathWithIds('/invitations', payload, ['matchId']),
    line: 'Read the brief, then accept or decline:',
  }),
  'match.consented': (payload) => {
    const brief = text(payload, 'brief');
    if (brief === 'finished') {
      return {
        path: pathWithIds('/sign-in?return=/projects', payload, ['organizationId', 'projectId']),
        line: 'See how your project is going:',
      };
    }
    if (brief === 'changed') {
      return {
        path: pathWithIds('/discovery', payload, ['organizationId', 'projectId']),
        line: 'Finish the planning chat:',
      };
    }
    return null;
  },
  'discovery.fit_declined': () => ({ path: '/home', line: 'See why, and what to try next:' }),
  'vetting.outcome': () => ({ path: '/home', line: 'See your projects and what to do next:' }),
};

const HOST_LABEL = '[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?';
const HOST_NAME = new RegExp(`^(?=.{1,253}$)${HOST_LABEL}(\\.${HOST_LABEL})*$`);

export function appOriginFrom(setting: string | undefined): string | null {
  const address = setting?.trim() ?? '';
  if (!URL.canParse(address)) return null;
  const { protocol, hostname, href, origin } = new URL(address);
  if ((protocol !== 'http:' && protocol !== 'https:') || !HOST_NAME.test(hostname)) return null;
  return href === `${origin}/` ? origin : null;
}

export function emailBody(
  delivery: { event: string; payload: Record<string, unknown>; body: string },
  appOrigin: string | null,
): string {
  const link = EMAIL_LINKS[delivery.event]?.(delivery.payload);
  if (appOrigin === null || !link?.path) return delivery.body;
  return `${delivery.body}\n\n${link.line}\n${appOrigin}${link.path}`;
}
