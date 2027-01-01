import { expect } from 'vitest';
import { atTest } from './_bind.ts';
import { AWAITED, awaiting } from './_pending.ts';
import { discoveryScreens, type DiscoveryPage } from './_screen.ts';
import { eventually } from '../../harness/screen.ts';
import { TEXT } from '../../../../src/components/discovery/a11y.ts';
import { GIVEN } from '../../../../design/astra/src/givens.ts';
const USAGE = { inputTokens: 900, outputTokens: 400 };
const MESSAGE = 'Help us scope the deadline tracker.';
const OTHER_MESSAGE = 'What should the tracker do first?';
const LOST_MESSAGE = 'Which reminders go out first?';
import { GRANT_TRACKER } from './fixtures/grant-tracker.ts';

atTest('AT-004.39', 'failure releases its credit and the successful retry consumes only one credit', {
  default: async ({ open }) => {
    const { w, sut } = await open();
    const ngo = await sut.provisionNgo(w.email('retry-39'), { emailVerified: true });
    const { projectId } = await sut.startDiscoveryNeed(ngo.session, ngo.organizationId, GRANT_TRACKER.intake);
    const reserved = await sut.reserveTurnAsOperator({
      accountId: ngo.accountId, organizationId: ngo.organizationId, projectId,
      message: MESSAGE,
    });
    expect(reserved).toMatchObject({ ok: true });
    if (!reserved.ok) return;
    expect(reserved.reservation.turn.billing).toBe('free');
    const failed = await sut.settleTurnAsOperator({
      accountId: ngo.accountId, turnId: reserved.reservation.turn.id, outcome: 'failed',
    });
    expect(failed).toMatchObject({ ok: true });
    if (!failed.ok) return;
    const afterFail = await sut.readAllowance(ngo.session, ngo.organizationId);
    expect(afterFail).toMatchObject({ ok: true });
    if (!afterFail.ok) return;
    const retry = await sut.reserveTurnAsOperator({
      accountId: ngo.accountId, organizationId: ngo.organizationId, projectId,
      message: MESSAGE,
    });
    expect(retry).toMatchObject({ ok: true });
    if (!retry.ok) return;
    expect(retry.reservation.turn.billing).toBe('free');
    expect(retry.reservation.turn.reserved_credits).toBe(1);
    const afterRetryReserve = await sut.readAllowance(ngo.session, ngo.organizationId);
    expect(afterRetryReserve.ok && afterRetryReserve.allowance.remaining).toBe(afterFail.allowance.remaining - 1);
    const completed = await sut.settleTurnAsOperator({
      accountId: ngo.accountId, turnId: retry.reservation.turn.id, outcome: 'completed',
      reply: 'Which reporting deadlines matter most?', usage: USAGE,
    });
    expect(completed).toMatchObject({ ok: true });
    if (!completed.ok) return;
    expect(completed.turn.billing).toBe('free');
    expect(completed.turn.chargedCredits).toBe(1);
    const afterRetrySettle = await sut.readAllowance(ngo.session, ngo.organizationId);
    expect(afterRetrySettle.ok && afterRetrySettle.allowance.remaining).toBe(afterFail.allowance.remaining - 1);
    const next = await sut.reserveTurnAsOperator({
      accountId: ngo.accountId, organizationId: ngo.organizationId, projectId,
      message: OTHER_MESSAGE,
    });
    expect(next).toMatchObject({ ok: true });
    if (!next.ok) return;
    expect(next.reservation.turn.billing).toBe('free');
    expect(await sut.settleTurnAsOperator({
      accountId: ngo.accountId, turnId: next.reservation.turn.id, outcome: 'failed',
    })).toMatchObject({ ok: true });
    const lost = await sut.reserveTurnAsOperator({
      accountId: ngo.accountId, organizationId: ngo.organizationId, projectId,
      message: LOST_MESSAGE,
    });
    expect(lost).toMatchObject({ ok: true });
    if (!lost.ok) return;
    await sut.backdateOpenTurnAsOperator(lost.reservation.turn.id, new Date(0).toISOString());
    const afterLoss = await sut.readAllowance(ngo.session, ngo.organizationId);
    expect(afterLoss).toMatchObject({ ok: true });
    if (!afterLoss.ok) return;
    const resent = await sut.reserveTurnAsOperator({
      accountId: ngo.accountId, organizationId: ngo.organizationId, projectId,
      message: LOST_MESSAGE,
    });
    expect(resent).toMatchObject({ ok: true });
    if (!resent.ok) return;
    expect(resent.reservation.turn.billing).toBe('free');
    expect(resent.reservation.turn.reserved_credits).toBe(1);
    const afterResend = await sut.readAllowance(ngo.session, ngo.organizationId);
    expect(afterResend.ok && afterResend.allowance.remaining).toBe(afterLoss.allowance.remaining);
  },
});

atTest('AT-004.75', 'a failed first reply is asked for again, and a successful one is replayed', {
  default: async ({ open }) => {
    const { w, sut } = await open();
    const ngo = await sut.provisionNgo(w.email('opening-75'), { emailVerified: true });
    const { projectId } = await sut.startDiscoveryNeed(ngo.session, ngo.organizationId, GRANT_TRACKER.intake);
    const opening = {
      accountId: ngo.accountId, organizationId: ngo.organizationId, projectId,
      message: '', mode: 'opening' as const, userMessageId: `opening-${projectId}`,
    };
    const first = await sut.reserveTurnAsOperator(opening);
    expect(first).toMatchObject({ ok: true });
    if (!first.ok) return;
    expect(first.reservation.turn.billing).toBe('opening');
    expect(await sut.settleTurnAsOperator({
      accountId: ngo.accountId, turnId: first.reservation.turn.id, outcome: 'failed',
    })).toMatchObject({ ok: true });
    const again = await sut.reserveTurnAsOperator(opening);
    expect(again).toMatchObject({ ok: true });
    if (!again.ok) return;
    expect(again.reservation.replay, 'the failed first reply is not replayed').not.toBe('stored');
    expect(again.reservation.turn.id).not.toBe(first.reservation.turn.id);
    expect(again.reservation.turn.status).toBe('open');
    expect(again.reservation.turn.billing).toBe('opening');
    expect(await sut.settleTurnAsOperator({
      accountId: ngo.accountId, turnId: again.reservation.turn.id, outcome: 'completed',
      reply: 'Who makes the grant calendar today?', usage: USAGE,
    })).toMatchObject({ ok: true });
    const reopened = await sut.reserveTurnAsOperator(opening);
    expect(reopened).toMatchObject({ ok: true });
    if (!reopened.ok) return;
    expect(reopened.reservation.replay, 'the successful first reply is replayed').toBe('stored');
    expect(reopened.reservation.turn.id).toBe(again.reservation.turn.id);
  },
});

const withDiscovery = discoveryScreens();
const PROVIDER = /provider|openai|anthropic|charged|\d{3}/i;
const WRONG_ACCOUNT = /can't open this planning chat|belong to another account/i;

atTest('AT-004.84', 'the planning chat says that the AI is unavailable, and refuses only another account', { surface: 'ui', timeoutMs: { loop: 120_000 } }, {
  default: async (ctx) => {
    for (const viewport of ['phone', 'desktop'] as const) {
      for (const scenario of ['ai-down-opening', 'ai-down-review'] as const) await withDiscovery(ctx, { scenario, viewport }, async (screen) => {
        const text = await screen.alert.text();
        expect(text).toMatch(/AI (isn't|is not) available/i);
        expect(text).toMatch(/later/i);
        expect(text).not.toMatch(WRONG_ACCOUNT);
        expect(text).not.toMatch(PROVIDER);
        expect((await screen.alert.buttonBox('Try again')).height).toBeGreaterThanOrEqual(44);
        await screen.alert.press('Try again');
        expect(await screen.alert.text(), 'the AI is still down after a retry').toBe(text);
      });
      await withDiscovery(ctx, { scenario: 'ai-down-reply', viewport }, async (screen) => {
        const written = 'Our coordinators need fewer phone calls.';
        await screen.composer.fill(written);
        await screen.composer.press();
        const text = await screen.alert.text();
        expect(text).toMatch(/AI (isn't|is not) available/i);
        expect(text).toMatch(/later/i);
        expect(text).toMatch(/still here/i);
        expect(text).toMatch(/cost nothing/i);
        expect(text).not.toMatch(PROVIDER);
        expect(await screen.composer.value(), 'the message is back in the box').toBe(written);
      });
      await withDiscovery(ctx, { scenario: 'ai-down-reply', viewport, pace: 'demo' }, async (screen) => {
        await screen.composer.fill('Our coordinators need fewer phone calls.');
        await screen.composer.press();
        await screen.composer.fill('It takes most of Sunday.');
        await screen.alert.text();
        expect(await screen.composer.value(), 'the unsent answer and the newer text are both in the box')
          .toBe('Our coordinators need fewer phone calls.\n\nIt takes most of Sunday.');
      });
      await withDiscovery(ctx, { scenario: 'ai-down-reply', viewport, pace: 'demo' }, async (screen) => {
        const names = ['first rota.pdf', 'second rota.pdf'] as const;
        for (const name of names) {
          await screen.files.openAdd();
          await screen.files.choose({ name, mimeType: 'application/pdf', base64: Buffer.from(`%PDF-1.4 ${name}`).toString('base64') });
          await eventually(`the chat reports ${name}`, () => screen.chat.fileReport(name), (text) => text.length > 0, 15_000);
        }
        const correct = async (name: string, text: string) => {
          await screen.chat.addOrCorrect(name);
          await screen.composer.fill(text);
        };
        await correct(names[0], 'We are 50 now.');
        await screen.composer.press();
        await correct(names[0], 'And two drivers.');
        await correct(names[1], 'This one is old.');
        await screen.alert.text();
        expect(await screen.composer.value(), 'the other file keeps its own correction').toBe('This one is old.');
        await screen.chat.addOrCorrect(names[0]);
        expect(await screen.composer.value(), 'both corrections of the first file are back').toBe('We are 50 now.\n\nAnd two drivers.');
      });
      await withDiscovery(ctx, { scenario: 'not-yours', viewport }, async (screen) => {
        const text = await screen.alert.text();
        expect(text).toMatch(WRONG_ACCOUNT);
        expect(text).not.toMatch(/AI/);
      });
    }
  },
  integration: awaiting(AWAITED.anthropicLive),
  drill: awaiting(AWAITED.discoverySurface),
});

const TECHNICAL = /tool|record|model|valid|json|\d{3}/i;
const [OWNER, INFO] = GIVEN['mid-interview'].open;
const [PRIORITY] = GIVEN['mid-interview'].agreed;
const [ROTA, GAPS] = GIVEN['ai-unusable-reply'].files;

atTest('AT-004.85', 'an answer that was not sent stays in the planning chat, and the screen says so where the NGO presses Send', { surface: 'ui', timeoutMs: { loop: 240_000 } }, {
  default: async (ctx) => {
    for (const viewport of ['phone', 'desktop'] as const) {
      for (const scenario of ['ai-unusable-opening', 'ai-unusable-review'] as const) await withDiscovery(ctx, { scenario, viewport }, async (screen) => {
        const text = await screen.alert.text();
        expect(text).toMatch(/\bAI\b/);
        expect(text).toMatch(/try again/i);
        expect(text).not.toMatch(WRONG_ACCOUNT);
        expect(text).not.toMatch(TECHNICAL);
        await screen.alert.press('Try again');
        expect(await screen.alert.text(), 'the AI fails again after a retry').toBe(text);
      });
      await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport }, async (screen) => {
        expect(await screen.progress.text(), 'nothing is typed yet').toContain(TEXT.saveState.saved);
        const written = 'Our coordinators need fewer phone calls.';
        await screen.composer.fill(written);
        expect(await screen.progress.text(), 'the answer is typed and not sent').not.toContain(TEXT.saveState.saved);
        await screen.composer.press();
        const text = await screen.alert.text();
        expect(text).toMatch(/\bAI\b/);
        expect(text).toMatch(/not sent/i);
        expect(text).toMatch(/still here/i);
        expect(text).toMatch(/cost nothing/i);
        expect(text).not.toMatch(TECHNICAL);
        expect(await screen.composer.value(), 'the message is back in the box').toBe(written);
        const waiting = await screen.progress.text();
        expect(waiting, 'the answer is still not sent').not.toContain(TEXT.saveState.saved);
        expect(waiting).toMatch(/not sent/i);
        const alert = await screen.alert.box();
        const box = await screen.composer.messageBox();
        expect(box.y - (alert.y + alert.height), 'the notice is right above the message box').toBeLessThanOrEqual(100);
        expect(alert.y + alert.height, 'the notice is above the message box').toBeLessThanOrEqual(box.y);
        await screen.composer.fill('');
        await eventually('nothing is left to send', () => screen.progress.text(), (now) => now.includes(TEXT.saveState.saved));
        expect(await screen.alert.count(), 'the notice goes when nothing is left to send').toBe(0);
      });
      await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport }, async (screen) => {
        await screen.chat.addOrCorrect(ROTA);
        await screen.composer.fill('We are 52 now.');
        await screen.chat.addOrCorrect(GAPS);
        await screen.composer.fill('This one is old.');
        await screen.reload();
        expect(await screen.composer.value(), 'the open correction is back').toBe('This one is old.');
        await screen.chat.addOrCorrect(ROTA);
        expect(await screen.composer.value(), 'the other correction is back').toBe('We are 52 now.');
        await screen.chat.addOrCorrect(GAPS);
        await screen.composer.fill('');
        expect(await screen.progress.text(), 'the other correction is not sent').not.toContain(TEXT.saveState.saved);
      });
    }
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop', pace: 'slow' }, async (screen) => {
      await screen.chat.question(OWNER.question).writeOwn();
      await screen.chat.question(OWNER.question).fillOwn('Our night manager and her deputy.');
      await screen.composer.fill('We also run a food bank.');
      await screen.composer.press();
      await screen.resize('phone');
      await screen.composer.fill('And a clothes bank.');
      await screen.alert.text();
      const kept = `${await screen.chat.logText()}\n${await screen.composer.value()}`;
      for (const part of ['Our night manager and her deputy.', 'We also run a food bank.', 'And a clothes bank.']) expect(kept, 'every text is still on the screen').toContain(part);
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'phone', pace: 'slow' }, async (screen) => {
      await screen.composer.fill('Our night manager.');
      await screen.composer.press();
      await screen.resize('desktop');
      await screen.composer.fill('She works on Sundays.');
      await screen.alert.text();
      await eventually('both texts are on the card of their question', () => screen.chat.question(OWNER.question).ownValue(), (text) => text === 'Our night manager.\n\nShe works on Sundays.');
      expect(await screen.composer.value(), 'the note box stays free').toBe('');
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop' }, async (screen) => {
      await screen.chat.question(OWNER.question).writeOwn();
      await screen.chat.question(OWNER.question).fillOwn('Our night manager and her deputy.');
      expect(await screen.progress.text(), 'an own answer on a card is not sent').toContain(TEXT.saveState.unsent);
      await screen.resize('phone');
      await eventually('the waiting answer moves to the message box', () => screen.composer.value(), (text) => text === 'Our night manager and her deputy.');
      expect(await screen.composer.answering()).toBe(TEXT.answering(OWNER.question));
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop' }, async (screen) => {
      await screen.chat.question(OWNER.question).pick(OWNER.other);
      expect(await screen.progress.text(), 'a picked answer is not sent').toContain(TEXT.saveState.unsent);
      await screen.composer.fill('We also run a food bank.');
      await screen.resize('phone');
      await eventually('the picked answer and the note are both in the message box', () => screen.composer.value(), (text) => text === `${OWNER.other}\n\nWe also run a food bank.`);
      await screen.composer.press();
      await eventually('both parts are sent', () => screen.chat.yourText(), (text) => text.includes(OWNER.other) && text.includes('We also run a food bank.'));
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop' }, async (screen) => {
      await screen.brief.open();
      await screen.brief.edit(PRIORITY.title);
      await screen.chat.question(PRIORITY.question).writeOwn();
      await screen.chat.question(PRIORITY.question).fillOwn('Fewer calls');
      await screen.composer.fill('We also run a food bank.');
      await screen.resize('phone');
      await eventually('the box answers an open question', () => screen.composer.answering(), (text) => text !== '' && text !== TEXT.answering(PRIORITY.question));
      expect(await screen.composer.value(), 'the note stays apart from the changed answer').toBe('We also run a food bank.');
      expect(await screen.progress.text(), 'the changed answer still waits').toContain(TEXT.saveState.unsaved);
      await screen.resize('desktop');
      await eventually('the card has the change again', () => screen.chat.question(PRIORITY.question).ownValue(), (text) => text === 'Fewer calls');
      await screen.composer.fill('And a clothes bank.');
      expect(await screen.chat.question(PRIORITY.question).ownValue(), 'a new note leaves the changed answer alone').toBe('Fewer calls');
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop', pace: 'slow' }, async (screen) => {
      await screen.chat.addOrCorrect(ROTA);
      await screen.composer.fill('We are 50 now.');
      expect(await screen.progress.text(), 'the open correction is not sent').toContain(TEXT.saveState.unsent);
      await screen.composer.press();
      await screen.chat.addOrCorrect(ROTA);
      await screen.composer.fill('And two drivers.');
      await screen.chat.addOrCorrect(GAPS);
      await screen.alert.text();
      expect(await screen.composer.value(), 'both corrections to one file are kept').toBe('We are 50 now.\n\nAnd two drivers.');
      await screen.chat.addOrCorrect(GAPS);
      expect(await screen.alert.count(), 'the notice does not stand over the other file').toBe(0);
      expect(await screen.chat.logText(), 'the chat shows the correction that waits for the other file').toContain(TEXT.waitingText('We are 50 now.\n\nAnd two drivers.'));
      await screen.chat.addOrCorrect(ROTA);
      expect(await screen.alert.count(), 'the notice is back with the correction that failed').toBe(1);
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop' }, async (screen) => {
      await screen.composer.fill('A note that fails.');
      await screen.composer.press();
      await screen.alert.text();
      await screen.brief.open();
      await screen.brief.edit(PRIORITY.title);
      await screen.chat.question(PRIORITY.question).writeOwn();
      await screen.chat.question(PRIORITY.question).fillOwn('Fewer calls');
      await screen.chat.question(PRIORITY.question).saveChange();
      await eventually('the change is saved', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.unsent));
      expect(await screen.alert.count(), 'the notice stays while the failed answer waits').toBe(1);
      await screen.composer.fill('');
      await eventually('nothing is left to send', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved));
      await screen.composer.fill('A new note that was never sent.');
      expect(await screen.progress.text()).toContain(TEXT.saveState.unsent);
      expect(await screen.alert.count(), 'no notice stands over text that was never sent').toBe(0);
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'phone', pace: 'slow' }, async (screen) => {
      await screen.composer.fill('Our night manager.');
      await screen.composer.press();
      await screen.chat.addOrCorrect(ROTA);
      expect(await screen.alert.text(), 'the notice shows although a file is open').toMatch(/not sent/i);
    });
    await withDiscovery(ctx, { scenario: 'finish-tier-0', viewport: 'desktop' }, async (screen) => {
      await screen.review.ready();
      await screen.review.back();
      await screen.composer.fill('Please also cover the Sunday rota.');
      await screen.review.open();
      await screen.review.tick(TEXT.ack.reviewed(GIVEN['finish-tier-0'].revision));
      await screen.review.tick(TEXT.ack.gaps(GIVEN['finish-tier-0'].open.length));
      await screen.review.finish();
      await screen.review.back();
      expect(await screen.progress.text(), 'the note was not sent before the chat finished').not.toContain(TEXT.saveState.saved);
      expect(await screen.text(), 'the finished chat shows the note').toContain(TEXT.waitingText('Please also cover the Sunday rota.'));
    });
    await withDiscovery(ctx, { scenario: 'finish-tier-0', viewport: 'desktop', pace: 'slow' }, async (screen) => {
      await screen.review.ready();
      await screen.review.back();
      for (const open of GIVEN['finish-tier-0'].open) await screen.chat.question(open.question).pick(open.suggested);
      await screen.composer.press();
      await screen.composer.fill('Please also cover the Sunday rota.');
      await eventually('the chat is ready for review', () => screen.ready.visible(), (ready) => ready, 20_000);
      expect(await screen.composer.value(), 'the typed note is still on the screen').toBe('Please also cover the Sunday rota.');
      await screen.brief.open();
      await screen.brief.edit(GIVEN['finish-tier-0'].agreed[0].title);
      await screen.chat.question(PRIORITY.question).writeOwn();
      await screen.chat.question(PRIORITY.question).fillOwn('Fewer calls');
      await screen.resize('phone');
      await eventually('the box holds only the changed answer', () => screen.composer.value(), (text) => text === 'Fewer calls');
      expect(await screen.text(), 'the note waits apart from it').toContain(TEXT.waitingText('Please also cover the Sunday rota.'));
      await screen.composer.press();
      await eventually('the note is back in the box', () => screen.composer.value(), (text) => text === 'Please also cover the Sunday rota.');
      expect(await screen.chat.logText(), 'the changed answer is saved without the note').not.toContain('Please also cover the Sunday rota.');
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'phone', pace: 'slow' }, async (screen) => {
      await screen.composer.fill('Our night manager.');
      await screen.composer.press();
      await screen.composer.fill('She works on Sundays.');
      await screen.questions.answer(INFO.question);
      expect(await screen.text(), 'words typed during the reply wait apart').toContain(TEXT.waitingText('She works on Sundays.'));
      await screen.alert.text();
      expect(await screen.composer.answering()).toBe(TEXT.answering(INFO.question));
      expect(await screen.composer.value(), 'the failed answer does not move to another question').toBe('');
      expect(await screen.chat.question(OWNER.question).text(), 'it waits on its own card').toContain('Our night manager.');
      expect(await screen.text(), 'the later words still wait').toContain(TEXT.waitingText('She works on Sundays.'));
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop' }, async (screen) => {
      await screen.composer.fill('A note that fails.');
      await screen.composer.press();
      await screen.alert.text();
      await screen.chat.addOrCorrect(ROTA);
      await screen.composer.fill('We are 50 now.');
      await screen.composer.press();
      await eventually('the correction fails too', () => screen.alert.count(), (count) => count === 1);
      await screen.composer.cancelAbout(ROTA);
      expect(await screen.alert.count(), 'the notice of the failed note is still there').toBe(1);
      await screen.chat.question(OWNER.question).pick(OWNER.other);
      await screen.composer.fill('');
      await eventually('no notice stands over an answer that was never sent', () => screen.alert.count(), (count) => count === 0);
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop' }, async (screen) => {
      await screen.chat.question(INFO.question).pick(INFO.other);
      await screen.resize('phone');
      await eventually('a lone waiting answer moves to the box with its question', () => screen.composer.answering(), (text) => text === TEXT.answering(INFO.question));
      expect(await screen.composer.value()).toBe(INFO.other);
    });
  },
  integration: awaiting(AWAITED.anthropicLive),
  drill: awaiting(AWAITED.discoverySurface),
});

atTest('AT-004.86', 'a reload during a send leaves the text in the chat or unsent, never in both places and never lost', { surface: 'ui', timeoutMs: { loop: 240_000 } }, {
  default: async (ctx) => {
    const NOTE = 'We also run a food bank.';
    const ANSWER = 'Our night manager and her deputy.';
    const times = (text: string, part: string) => text.split(part).length - 1;
    const addRota = async (screen: DiscoveryPage) => {
      await screen.files.openAdd();
      await screen.files.choose({ name: ROTA, mimeType: 'application/pdf', base64: Buffer.from('%PDF-1.4 rota').toString('base64') });
      await eventually('the chat reports the file', () => screen.chat.fileReport(ROTA), (text) => text.length > 0, 15_000);
    };
    const reloadDuringSend = async (screen: DiscoveryPage, text: string) => {
      await screen.composer.press();
      await eventually('the sent text is in the chat', () => screen.chat.yourText(), (shown) => shown.includes(text));
      await screen.reload();
      expect(times(await screen.chat.logText(), text), 'the sent text shows once while the result is not known').toBe(1);
      expect(await screen.progress.text()).toContain(TEXT.saveState.saving);
      expect(await screen.composer.value(), 'the sent text is not in the box too').not.toContain(text);
    };
    const arrived = async (screen: DiscoveryPage, text: string) => {
      await eventually('nothing is left to send', () => screen.progress.text(), (now) => now.includes(TEXT.saveState.saved), 15_000);
      expect(times(await screen.chat.yourText(), text), 'the chat shows the sent text once').toBe(1);
      expect(await screen.composer.value()).toBe('');
      await screen.reload();
      expect(await screen.progress.text(), 'nothing comes back later').toContain(TEXT.saveState.saved);
      expect(await screen.chat.yourText()).toContain(text);
    };
    const returned = async (screen: DiscoveryPage) => {
      await eventually('the text is not sent yet', () => screen.progress.text(), (now) => now.includes(TEXT.saveState.unsent), 15_000);
    };
    for (const viewport of ['phone', 'desktop'] as const) {
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport, pace: 'slow' }, async (screen) => {
        await screen.composer.fill(NOTE);
        await reloadDuringSend(screen, NOTE);
        await arrived(screen, NOTE);
      });
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport, pace: 'slow' }, async (screen) => {
        await addRota(screen);
        await screen.chat.addOrCorrect(ROTA);
        await screen.composer.fill('We are 52 now.');
        await reloadDuringSend(screen, 'We are 52 now.');
        await arrived(screen, 'We are 52 now.');
      });
      await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport, pace: 'slow' }, async (screen) => {
        await screen.chat.addOrCorrect(ROTA);
        await screen.composer.fill('We are 52 now.');
        await reloadDuringSend(screen, 'We are 52 now.');
        await returned(screen);
        expect(await screen.composer.value(), 'the correction is open again').toBe('We are 52 now.');
        expect(await screen.chat.logText()).not.toContain('We are 52 now.');
        await screen.composer.cancelAbout(ROTA);
      });
    }
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone', pace: 'slow' }, async (screen) => {
      await screen.composer.fill(ANSWER);
      await reloadDuringSend(screen, ANSWER);
      await screen.composer.fill(NOTE);
      await eventually('the sent answer is in the chat', () => screen.chat.lastAssistantText(), (text) => text.includes('I added this to your brief'), 15_000);
      await returned(screen);
      expect(await screen.composer.value(), 'the words typed after the reload stay').toBe(NOTE);
      expect(times(await screen.chat.yourText(), ANSWER)).toBe(1);
    });
    await withDiscovery(ctx, { scenario: 'reply-cut', viewport: 'phone' }, async (screen) => {
      await screen.composer.fill(ANSWER);
      await screen.composer.press();
      await arrived(screen, ANSWER);
      expect(await screen.alert.count(), 'no notice stands over an answer that arrived').toBe(0);
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop', pace: 'slow' }, async (screen) => {
      await screen.chat.question(OWNER.question).pick(OWNER.other);
      await reloadDuringSend(screen, OWNER.other);
      await arrived(screen, OWNER.other);
      expect(await screen.chat.question(OWNER.question).isAsked(), 'the answered question is closed').toBe(false);
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'desktop', pace: 'slow' }, async (screen) => {
      await screen.chat.question(OWNER.question).writeOwn();
      await screen.chat.question(OWNER.question).fillOwn(ANSWER);
      await screen.chat.question(INFO.question).pick(INFO.other);
      await screen.composer.fill(NOTE);
      await reloadDuringSend(screen, NOTE);
      await screen.composer.fill('And a clothes bank.');
      await screen.reload();
      await returned(screen);
      expect(await screen.chat.question(OWNER.question).ownValue(), 'the own answer is on its card').toBe(ANSWER);
      expect(await screen.chat.question(INFO.question).isPressed(INFO.other), 'the picked answer is on its card').toBe(true);
      expect(await screen.composer.value(), 'the note and the words typed after the reload are in the box').toBe(`${NOTE}\n\nAnd a clothes bank.`);
      expect(await screen.chat.logText()).not.toContain(NOTE);
      await screen.reload();
      expect(await screen.composer.value(), 'the text is kept once').toBe(`${NOTE}\n\nAnd a clothes bank.`);
    });
    await withDiscovery(ctx, { scenario: 'ai-unusable-reply', viewport: 'phone', pace: 'slow' }, async (screen) => {
      await screen.composer.fill(ANSWER);
      await reloadDuringSend(screen, ANSWER);
      await returned(screen);
      expect(await screen.composer.value(), 'the answer is back in the box').toBe(ANSWER);
      expect(await screen.composer.answering(), 'the box still answers the same question').toBe(TEXT.answering(OWNER.question));
      await screen.composer.press();
      await screen.resize('desktop');
      await screen.reload();
      await returned(screen);
      expect(await screen.chat.question(OWNER.question).ownValue(), 'on a wider window the answer is on its card').toBe(ANSWER);
      expect(await screen.composer.value()).toBe('');
    });
  },
  integration: awaiting(AWAITED.anthropicLive),
  drill: awaiting(AWAITED.discoverySurface),
});

atTest('AT-004.87', 'a planning chat that did not load says so and opens on a later try, and only a wrong link or another account is refused', { surface: 'ui', timeoutMs: { loop: 120_000 } }, {
  default: async (ctx) => {
    const didNotLoad = async (screen: DiscoveryPage) => {
      const text = await screen.alert.text();
      expect(text).toMatch(/did(n't| not) load/i);
      expect(text).not.toMatch(WRONG_ACCOUNT);
      expect(text).not.toMatch(/\bAI\b|fetch|\d{3}/);
      expect((await screen.alert.buttonBox('Try again')).height).toBeGreaterThanOrEqual(44);
    };
    const opensOnALaterTry = async (screen: DiscoveryPage) => {
      await didNotLoad(screen);
      await screen.alert.press('Try again');
      await didNotLoad(screen);
      await screen.alert.press('Try again');
    };
    for (const viewport of ['phone', 'desktop'] as const) {
      await withDiscovery(ctx, { scenario: 'load-fails', viewport }, async (screen) => {
        await opensOnALaterTry(screen);
        await screen.composer.fill('We also run a food bank.');
        await screen.reload();
        await opensOnALaterTry(screen);
        expect(await screen.composer.value(), 'the text typed before the reload is still there').toBe('We also run a food bank.');
        expect(await screen.alert.count(), 'the message is gone').toBe(0);
      });
      await withDiscovery(ctx, { scenario: 'load-fails-review', viewport }, async (screen) => {
        await opensOnALaterTry(screen);
        await screen.review.ready();
        expect(await screen.alert.count(), 'the message is gone').toBe(0);
      });
      for (const scenario of ['not-yours', 'wrong-link'] as const) await withDiscovery(ctx, { scenario, viewport }, async (screen) => {
        expect(await screen.alert.text()).toMatch(WRONG_ACCOUNT);
      });
    }
  },
  integration: awaiting(AWAITED.anthropicLive),
  drill: awaiting(AWAITED.discoverySurface),
});
