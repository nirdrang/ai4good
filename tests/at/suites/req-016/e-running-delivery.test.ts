import { describe, expect } from 'vitest';

import { taxonomyRow } from '../../../../supabase/functions/_shared/notification-taxonomy.ts';
import { prepareWriteSet } from '../../../../supabase/functions/_shared/notifications.ts';
import { functionPost, setNotificationSweep, sqlClient, stackFromEnv } from '../../harness/live-stack.ts';
import { createLiveAdapter as createMatchingAdapter } from '../req-007/_live.ts';
import { bearer, seedProject } from '../req-007/_match.ts';
import { VOLUNTEER_TERMS_VERSION } from '../../../../supabase/functions/_shared/volunteer-answer.ts';
import { atTest, AtPending } from './_bind.ts';
import { messagesAddressedTo } from './_mail-witness.ts';

const SWEEP_WAIT_MS = 150_000;
const POLL_MS = 1_000;
const APP = 'http://127.0.0.1:8080';

type StoredDelivery = {
  id: string;
  channel: 'email' | 'inapp';
  state: string;
  tries: number;
  dueIn: number;
  process: string | null;
  key: string;
  subject: string;
};

const lastLine = (body: string) => body.trim().split(/\r?\n/).at(-1);

describe('AT-REQ-016 E — the running backend delivers', () => {
  atTest(
    'AT-016.13',
    "the running backend's own pass delivers a queued email once, and a refused send waits without holding up others",
    { timeoutMs: { integration: 420_000 } },
    {
      integration: async ({ open }) => {
        await open();
        const stack = stackFromEnv();
        const matching = await createMatchingAdapter({ stack });
        const sql = sqlClient(stack);
        const deliveriesOf = async (eventId: string) =>
          [...await sql`select id, channel, state, tries, extract(epoch from available_at - clock_timestamp())::float8 as "dueIn",
                           delivered_by_process as process, idempotency_key as key, subject
                      from public.notification_deliveries where event_id = ${eventId}::uuid order by channel` as StoredDelivery[]];
        const eventOf = async (eventId: string) =>
          [...await sql`select state, attempts from public.notification_events where id = ${eventId}::uuid` as { state: string; attempts: number }[]];
        try {
          const { organizations: sut, needs } = matching.sut.matching;
          const world = await matching.fixtures.world('AT-016.13');
          const ngo = await sut.provisionNgo(world.email('ngo'), { emailVerified: true });
          const admin = await sut.provisionPlatformAdmin(world.email('admin'));
          const adminBearer = await bearer(stack, world.email('admin'));
          const { projectId, ngo: matchedNgo } = await seedProject(stack, needs, world.email('ngo-matched'), true);
          const title = 'Kitchen =?UTF-8?B?Um90YQ==?=';
          await sql`update public.projects set name = ${title} where id = ${projectId}::uuid`;
          const volunteer = await needs.provisionVolunteer(world.email('volunteer'));
          await setNotificationSweep(sql, true);

          const match = { projectId, volunteerId: volunteer.accountId, reason: 'pilot match by the founder' };
          const matched = await functionPost(stack, 'match-volunteer', match, adminBearer);
          expect(matched, JSON.stringify(matched.json)).toMatchObject({ status: 200, json: { ok: true, changed: true } });
          expect((await functionPost(stack, 'match-volunteer', match, adminBearer)).json).toMatchObject({ ok: true, changed: false });
          const matchEvents = await sut.notificationEvents({ event: 'match.created', recipientId: volunteer.accountId });
          expect(matchEvents, 'the match and its repeat did not queue exactly one event').toHaveLength(1);
          const matchEventId = matchEvents[0]!.id;

          const accept = { matchId: matched.json.matchId, answer: 'accept', agreedTermsVersion: VOLUNTEER_TERMS_VERSION };
          const volunteerBearer = await bearer(stack, volunteer.email);
          expect((await functionPost(stack, 'answer-match', accept, volunteerBearer)).json).toMatchObject({ ok: true, state: 'consented', changed: true });
          expect((await functionPost(stack, 'answer-match', accept, volunteerBearer)).json).toMatchObject({ ok: true, state: 'consented', changed: false });
          const consentEvents = await sut.notificationEvents({ event: 'match.consented', recipientId: matchedNgo.accountId });
          expect(consentEvents, 'the accept and its repeat did not queue exactly one event').toHaveLength(1);
          const consentEventId = consentEvents[0]!.id;

          const row = taxonomyRow('vetting.outcome');
          if (!row) throw new Error('vetting.outcome is missing from the notification taxonomy');
          const refusedWrite = prepareWriteSet(
            row,
            { event: row.event, actor: null, params: { outcome: 'vetted' } },
            { ngo: { recipientId: crypto.randomUUID(), address: 'refused<at>example.test' } },
          );
          const [refused] = await sql`select public.emit_notification(${JSON.stringify(refusedWrite)}::text::jsonb) as id` as { id: string }[];

          const vetted = await sut.setVetting(admin, {
            organizationId: ngo.organizationId,
            action: 'vet',
            organizationName: 'Riverside Shelter',
            publicReferenceUrl: 'https://example.org/riverside-shelter',
            contactName: 'Dana Okonkwo',
            contactTitle: 'Executive Director',
            authorityAttestation: 'The named contact attests they have authority to bind the organisation.',
            evidenceType: 'organization_website',
            note: 'Public website matches the registry listing and the named contact.',
          });
          if (!vetted.ok || vetted.notificationEventId === null) throw new Error(`the vet queued no notification: ${JSON.stringify(vetted)}`);
          const eventId = vetted.notificationEventId;

          const notificationMail = async (address = ngo.email) =>
            (await messagesAddressedTo([address], stack)).filter((message) => message.key !== null);
          const deadline = Date.now() + SWEEP_WAIT_MS;
          while (Date.now() < deadline) {
            const sent = [...await deliveriesOf(eventId), ...await deliveriesOf(matchEventId), ...await deliveriesOf(consentEventId)].every((delivery) => delivery.state === 'sent');
            const mailed = await Promise.all([ngo.email, volunteer.email, matchedNgo.email].map(notificationMail));
            if (sent && mailed.every((messages) => messages.length > 0)) break;
            await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          }

          const delivered = await deliveriesOf(eventId);
          expect(delivered.map(({ channel, state }) => ({ channel, state })), 'the running backend left a delivery unsent').toEqual([
            { channel: 'email', state: 'sent' },
            { channel: 'inapp', state: 'sent' },
          ]);
          for (const delivery of delivered) expect(delivery.process, `${delivery.channel} was not sent by the deployed pass`).toMatch(/^notification-pass:/);
          const email = delivered[0]!;

          const [stuck] = await deliveriesOf(refused!.id);
          expect(stuck, 'the refused send was not left to be tried again later').toMatchObject({ channel: 'email', state: 'retrying', process: null });
          expect(stuck!.tries).toBeGreaterThanOrEqual(1);
          expect(stuck!.dueIn, 'the refused send is due at once').toBeGreaterThan(0);
          expect(stuck!.dueIn, 'the refused send waits longer than the retry delay').toBeLessThanOrEqual(120 * 2 ** (stuck!.tries - 1));

          await sql`update public.notification_deliveries set available_at = clock_timestamp() where id = ${stuck!.id}::uuid`;
          const retryDeadline = Date.now() + SWEEP_WAIT_MS;
          while (Date.now() < retryDeadline && (await deliveriesOf(refused!.id))[0]!.tries === stuck!.tries) {
            await new Promise((resolve) => setTimeout(resolve, POLL_MS));
          }
          expect((await deliveriesOf(refused!.id))[0], 'the running backend never tried the refused send again').toMatchObject({ tries: stuck!.tries + 1, process: null });

          const eventBefore = await eventOf(eventId);
          expect(eventBefore[0]?.state).toBe('sent');
          await sql`select public.apply_delivery_results(${JSON.stringify([{ id: email.id, outcome: 'rejected', receipt: null }])}::text::jsonb, 'late-worker')`;
          expect(await deliveriesOf(eventId), 'a late refusal reopened a sent delivery').toMatchObject(
            delivered.map(({ id, state, process }) => ({ id, state, process })),
          );
          expect(await eventOf(eventId), 'a late refusal reopened a sent event').toEqual(eventBefore);

          expect(
            (await notificationMail()).map(({ to, subject, key }) => ({ to, subject, key })),
            'the recipient did not receive exactly the one queued email',
          ).toEqual([{ to: [ngo.email], subject: email.subject, key: email.key }]);
          expect(email.subject).toBe('Your organisation is vetted by ai4good');
          expect(lastLine((await notificationMail())[0]!.body), 'the vetting email has no link to the page of the NGO').toBe(`${APP}/home`);

          const matchDelivered = await deliveriesOf(matchEventId);
          expect(matchDelivered, 'the running backend left a match delivery unsent').toMatchObject([
            { channel: 'email', state: 'sent', process: expect.stringMatching(/^notification-pass:/) },
            { channel: 'inapp', state: 'sent', process: expect.stringMatching(/^notification-pass:/) },
          ]);
          const matchMail = await notificationMail(volunteer.email);
          expect(
            matchMail.map(({ to, subject, key }) => ({ to, subject, key })),
            'the volunteer did not receive exactly the one match email',
          ).toEqual([{
            to: [volunteer.email],
            subject: 'A project match is ready for your consent',
            key: matchDelivered[0]!.key,
          }]);
          expect(matchMail[0]!.body).toContain('A project match is ready. Read the brief. You accept or decline on the invitation page, which shows the date to answer by.');
          expect(lastLine(matchMail[0]!.body), 'the match email has no link to the invitation').toBe(`${APP}/invitations/${matched.json.matchId}`);

          const consentDelivered = await deliveriesOf(consentEventId);
          expect(consentDelivered, 'the running backend left a consent delivery unsent').toMatchObject([
            { channel: 'email', state: 'sent', process: expect.stringMatching(/^notification-pass:/) },
            { channel: 'inapp', state: 'sent', process: expect.stringMatching(/^notification-pass:/) },
          ]);
          const consentMail = await notificationMail(matchedNgo.email);
          expect(
            consentMail.map(({ to, subject, key }) => ({ to, subject, key })),
            'the NGO did not receive exactly the one email about the accept',
          ).toEqual([{ to: [matchedNgo.email], subject: `A volunteer accepted your project: ${title}`, key: consentDelivered[0]!.key }]);
          expect(consentMail[0]!.body).toContain(`, a volunteer developer, accepted your project "${title}".`);
          expect(consentMail[0]!.body).toContain('Nothing to do now.');
          expect(lastLine(consentMail[0]!.body), 'the email about the accept has no link to the project page').toBe(
            `${APP}/sign-in?return=/projects/${matchedNgo.organizationId}/${projectId}`,
          );
          expect(consentMail[0]!.body).not.toMatch(/\b(fund|pay|donat|credit|money)|[{}]/i);
        } finally {
          await setNotificationSweep(sql, false);
          await sql.close();
          await matching.teardown();
        }
      },
      default: async () => {
        throw new AtPending('AT-016.13', 'sut-missing', 'Only the integration tier runs the deployed notification pass.');
      },
    },
  );
});
