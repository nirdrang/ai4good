import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { SECTION_KEYS, stagedCast, type StagedProject } from './_stages.ts';

const LOOP = 'The completion check runs on the database, which the loop tier does not have.';
const SLOW = { timeoutMs: { integration: 240_000 } } as const;

async function expectStaysOnline(p: StagedProject, what: string) {
  expect(await p.stage(), what).toBe('online');
  expect(await p.systemMove('complete'), `${what}: the completion check refuses`).toMatchObject({ ok: false, code: '55000', detail: 'completion-gate' });
  const person = await p.move('admin', 'complete');
  expect(person.status, `${what}: no person completes the project`).toBe(403);
  expect(await p.stage(), what).toBe('online');
  expect((await p.moves()).some((move) => move.to === 'complete'), `${what}: no completion was recorded`).toBe(false);
}

atTest('AT-005.5.25', 'an online project with every required requirement done and a recorded repository completes', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.25', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      await p.closePrd();
      await p.drive('ngo_trial', 'online');
      for (const key of SECTION_KEYS.slice(0, -1)) expect(await p.markDone(key), `${key} alone completes nothing`).toBe(false);
      expect(await p.stage()).toBe('online');
      expect(await p.markDone(SECTION_KEYS.at(-1)!), 'the last required requirement completes the project').toBe(true);
      expect(await p.stage()).toBe('complete');
      expect((await p.moves()).at(-1)).toMatchObject({ from: 'online', to: 'complete', actor: 'system', actorId: null });
      expect((await p.page('ngo')).buildStage).toBe('complete');

      const late = await cast.project();
      await late.closePrd();
      await late.setRepo(null);
      await late.drive('ngo_trial', 'online');
      for (const key of SECTION_KEYS) expect(await late.markDone(key)).toBe(false);
      await late.setRepo('https://github.com/harbor-kitchen/shelter-beds');
      expect(await late.stage(), 'recording the repository last completes the project').toBe('complete');
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.25', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.58', 'completion needs no NGO approval, sign-off or handoff step', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.58', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      await p.closePrd();
      for (const key of SECTION_KEYS) expect(await p.markDone(key), 'a project that is not online does not complete').toBe(false);
      expect((await p.move('volunteer', 'ngo_trial')).status).toBe(200);
      const online = await p.move('volunteer', 'online');
      expect(online.status, JSON.stringify(online.json)).toBe(200);
      expect(online.json, 'the move to online completes the project in the same step').toMatchObject({ ok: true, stage: 'complete', from: 'ngo_trial', actor: 'volunteer' });
      expect((await p.moves()).map(({ from, to, actor }) => ({ from, to, actor })), 'no NGO step and no person stands between online and complete').toEqual([
        { from: null, to: 'building', actor: 'system' },
        { from: 'building', to: 'ngo_trial', actor: 'volunteer' },
        { from: 'ngo_trial', to: 'online', actor: 'volunteer' },
        { from: 'online', to: 'complete', actor: 'system' },
      ]);
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.58', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.26', 'without a recorded repository an online project with every requirement done stays online', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.26', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      for (const repo of [null, '   ', '\t\n', 'not-a-url', '\u200e']) {
        const p = await cast.project();
        await p.closePrd();
        await p.setRepo(repo);
        await p.drive('ngo_trial', 'online');
        for (const key of SECTION_KEYS) expect(await p.markDone(key)).toBe(false);
        await expectStaysOnline(p, `with repository ${JSON.stringify(repo)}`);
      }
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.26', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.27', 'with one required requirement not done an online project with a repository stays online', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.27', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      await p.closePrd();
      await p.drive('ngo_trial', 'online');
      for (const key of SECTION_KEYS.slice(1)) expect(await p.markDone(key)).toBe(false);
      await expectStaysOnline(p, 'with one requirement not done');
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.27', 'sut-missing', 'The drill stack has not been configured.'); },
});
