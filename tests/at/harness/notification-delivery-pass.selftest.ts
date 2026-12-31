import { describe, expect, it } from 'vitest';

import { appOriginFrom } from '../../../supabase/functions/_shared/notification-copy.ts';
import {
  createDeliveryPass,
  SEND_WINDOW_MS,
  type PassResult,
  type PendingDelivery,
} from '../../../supabase/functions/_shared/notifications.ts';

const email: PendingDelivery = {
  id: 'delivery', eventId: 'event', event: 'thread.comment', payload: {}, recipientId: 'recipient', address: 'ngo@example.test',
  channel: 'email', subject: 'subject', body: 'body', idempotencyKey: 'key',
};

async function runAfterClaimTook(claimMs: number) {
  let now = 0;
  const sent: string[] = [];
  const recorded: PassResult[] = [];
  await createDeliveryPass({
    outbox: {
      pending: async () => {
        now += claimMs;
        return [email];
      },
      applyPassResults: async (results) => { recorded.push(...results); },
    },
    provider: {
      deliver: async (message) => {
        sent.push(message.key);
        return { outcome: 'accepted', receipt: null };
      },
    },
    clock: { now: () => now },
    process: { epoch: () => 'worker' },
    appOrigin: null,
  }).runPass();
  return { sent, outcomes: recorded.map(({ outcome }) => outcome) };
}

const MATCH = { matchId: '5e4d3c2b-1a09-4f8e-9d7c-6b5a49382716' };
const PROJECT = { organizationId: '0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a90', projectId: '3b8e1f62-2c4d-4e7a-9f10-5a6b7c8d9e01' };

async function sentWith(setting: string | undefined, event: string, payload: Record<string, unknown>) {
  const bodies: string[] = [];
  const recorded: PassResult[] = [];
  await createDeliveryPass({
    outbox: {
      pending: async () => [{ ...email, event, payload, body: 'The stored text.' }],
      applyPassResults: async (results) => { recorded.push(...results); },
    },
    provider: {
      deliver: async (message) => {
        bodies.push(message.body);
        return { outcome: 'accepted', receipt: null };
      },
    },
    clock: { now: () => 0 },
    process: { epoch: () => 'worker' },
    appOrigin: appOriginFrom(setting),
  }).runPass();
  return { bodies, outcomes: recorded.map(({ outcome }) => outcome) };
}

describe('the notification delivery pass', () => {
  it('sends an email whose claim is fresh', async () => {
    expect(await runAfterClaimTook(SEND_WINDOW_MS)).toEqual({ sent: ['key'], outcomes: ['accepted'] });
  });

  it('leaves an email unsent when another worker may have claimed it since', async () => {
    expect(await runAfterClaimTook(SEND_WINDOW_MS + 1)).toEqual({ sent: [], outcomes: ['no_ack'] });
  });

  it.each([
    ['match.created', MATCH,
      'The stored text.\n\nRead the brief, then accept or decline:\nhttps://app.example.test/invitations/5e4d3c2b-1a09-4f8e-9d7c-6b5a49382716'],
    ['match.consented', { ...PROJECT, brief: 'finished' },
      'The stored text.\n\nSee how your project is going:\nhttps://app.example.test/sign-in?return=/projects/0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a90/3b8e1f62-2c4d-4e7a-9f10-5a6b7c8d9e01'],
    ['match.consented', { ...PROJECT, brief: 'changed' },
      'The stored text.\n\nFinish the planning chat:\nhttps://app.example.test/discovery/0f1d6a2e-6d1c-4a3b-9a7e-2c5b8d4f1a90/3b8e1f62-2c4d-4e7a-9f10-5a6b7c8d9e01'],
    ['discovery.fit_declined', {}, 'The stored text.\n\nSee why, and what to try next:\nhttps://app.example.test/home'],
    ['vetting.outcome', { outcome: 'vetted' }, 'The stored text.\n\nSee your projects and what to do next:\nhttps://app.example.test/home'],
    ['vetting.outcome', { outcome: 'unvetted' }, 'The stored text.\n\nSee your projects and what to do next:\nhttps://app.example.test/home'],
  ])('ends the %s email for %j with the page to act on', async (event, payload, body) => {
    expect(await sentWith('https://app.example.test', event, payload)).toEqual({ bodies: [body], outcomes: ['accepted'] });
  });

  it.each([' https://app.example.test/ ', 'https://app.example.test/'])('links to the app when its address is %j', async (setting) => {
    expect((await sentWith(setting, 'vetting.outcome', {})).bodies).toEqual([
      'The stored text.\n\nSee your projects and what to do next:\nhttps://app.example.test/home',
    ]);
  });

  it.each([
    undefined, '', '   ', 'app.example.test', 'app.example.test:8080', 'https://', 'ftp://app.example.test', 'javascript:alert(1)',
    'https://user:secret@app.example.test', 'https://user@app.example.test', 'https://app.example.test/home',
    'https://app.example.test/?from=email', 'https://app.example.test/#top',
    'https://app..example.test', 'https://-app.example.test', 'https://app_name.example.test', `https://${'a'.repeat(64)}.test`, `https://${'a.'.repeat(127)}test`,
  ])('sends the stored text when the address of the app is %j', async (setting) => {
    expect(await sentWith(setting, 'match.created', MATCH)).toEqual({ bodies: ['The stored text.'], outcomes: ['accepted'] });
  });

  it.each([
    ['match.created', { consentCta: 'Read the brief.' }],
    ['match.consented', { brief: 'finished' }],
    ['match.consented', { brief: 'changed', organizationId: PROJECT.organizationId }],
    ['match.consented', PROJECT],
    ['discovery.fit_decline_review', { declineCause: 'developer-maintenance' }],
  ])('sends the stored text of a %s email that carries only %j', async (event, payload) => {
    expect(await sentWith('https://app.example.test', event, payload)).toEqual({ bodies: ['The stored text.'], outcomes: ['accepted'] });
  });
});
