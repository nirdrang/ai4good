import { describe, expect, it } from 'vitest';

import {
  createDeliveryPass,
  SEND_WINDOW_MS,
  type PassResult,
  type PendingDelivery,
} from '../../../supabase/functions/_shared/notifications.ts';

const email: PendingDelivery = {
  id: 'delivery', eventId: 'event', recipientId: 'recipient', address: 'ngo@example.test',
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
  }).runPass();
  return { sent, outcomes: recorded.map(({ outcome }) => outcome) };
}

describe('the notification delivery pass', () => {
  it('sends an email whose claim is fresh', async () => {
    expect(await runAfterClaimTook(SEND_WINDOW_MS)).toEqual({ sent: ['key'], outcomes: ['accepted'] });
  });

  it('leaves an email unsent when another worker may have claimed it since', async () => {
    expect(await runAfterClaimTook(SEND_WINDOW_MS + 1)).toEqual({ sent: [], outcomes: ['no_ack'] });
  });
});
