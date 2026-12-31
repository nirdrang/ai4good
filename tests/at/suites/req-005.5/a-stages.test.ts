import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { SECTION_KEYS, STAGES, stagedCast, type Stage, type StagedProject, type Who } from './_stages.ts';

const LOOP = 'The build stages run on the database and the edge functions, which the loop tier does not have.';
const PROBLEM = 'The sign-up form loses the phone number.';
const SLOW = { timeoutMs: { integration: 240_000 } } as const;

const LISTED: readonly { from: Stage | null; to: Stage; actors: readonly ('volunteer' | 'ngo' | 'admin' | 'system')[] }[] = [
  { from: null, to: 'building', actors: ['system'] },
  { from: 'building', to: 'ngo_trial', actors: ['volunteer', 'admin'] },
  { from: 'ngo_trial', to: 'building', actors: ['ngo', 'volunteer', 'admin'] },
  { from: 'ngo_trial', to: 'online', actors: ['volunteer', 'ngo', 'admin'] },
  { from: 'online', to: 'complete', actors: ['system'] },
];
const PERSON: Readonly<Record<'volunteer' | 'ngo' | 'admin', Who>> = { volunteer: 'volunteer', ngo: 'ngo', admin: 'admin' };

function listed(from: Stage | null, to: Stage) {
  return LISTED.find((rule) => rule.from === from && rule.to === to) ?? null;
}

async function expectUnchanged(p: StagedProject, stage: string | null, records: number, what: string) {
  expect(await p.stage(), `${what}: the stage is unchanged`).toBe(stage);
  expect((await p.moves()).length, `${what}: no record was written`).toBe(records);
}

async function expectAllRefused(p: StagedProject, from: Stage | null) {
  const records = (await p.moves()).length;
  for (const to of STAGES) {
    const rule = listed(from, to);
    const what = `${from ?? 'no stage'} → ${to}`;
    if (rule === null) {
      const api = await p.move('admin', to, PROBLEM);
      expect(api.status, `${what} through the API: ${JSON.stringify(api.json)}`).toBe(409);
      expect(api.json.kind, what).toBe('not-a-move');
      expect(await p.systemMove(to), `${what} through the system path`).toMatchObject({ ok: false, code: '55000', detail: 'not-a-move' });
    } else {
      if (!rule.actors.includes('admin')) {
        const api = await p.move('admin', to, PROBLEM);
        expect(api.status, `${what} by a person: ${JSON.stringify(api.json)}`).toBe(403);
        expect(api.json.kind, what).toBe('not-your-move');
      }
      if (!rule.actors.includes('system'))
        expect(await p.systemMove(to), `${what} through the system path`).toMatchObject({ ok: false, code: '42501', detail: 'not-your-move' });
    }
    await expectUnchanged(p, from, records, what);
  }
}

atTest('AT-005.5.63', 'building starts once when the PRD closes, and a re-close does not restart it', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.63', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      expect(await p.stage(), 'no stage before the PRD closes').toBeNull();
      expect(await p.systemMove('building'), 'the system cannot start building before the PRD closes')
        .toMatchObject({ ok: false, code: '55000', detail: 'prd-not-closed' });
      expect(await p.moves()).toEqual([]);

      await p.closePrd();
      expect(await p.stage(), 'the PRD close starts building').toBe('building');
      const started = await p.moves();
      expect(started).toHaveLength(1);
      expect(started[0]).toMatchObject({ from: null, to: 'building', actor: 'system', actorId: null });

      await p.drive('ngo_trial');
      await p.divergePrd();
      await p.closePrd();
      expect(await p.stage(), 'a re-close leaves the stage where it was').toBe('ngo_trial');
      expect((await p.moves()).filter((move) => move.to === 'building' && move.from === null), 'building started exactly once').toHaveLength(1);

      const deleted = await cast.project();
      await cast.sql`update public.projects set deleted_at = clock_timestamp() where id = ${deleted.projectId}::uuid`;
      await deleted.closePrd();
      const [row] = await cast.sql`select state from public.prd_records where project_id = ${deleted.projectId}::uuid` as { state: string }[];
      expect(row!.state, 'a deleted project still closes its PRD').toBe('closed');
      expect(await deleted.stage(), 'a deleted project gets no stage').toBeNull();
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.63', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.64', 'the closed table: each listed move succeeds for each listed actor, and every other move is refused', { timeoutMs: { integration: 300_000 } }, {
  loop: async () => { throw new AtPending('AT-005.5.64', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const chain = await cast.project();
      await expectAllRefused(chain, null);
      await chain.closePrd();
      await expectAllRefused(chain, 'building');

      for (const rule of LISTED) {
        for (const actor of rule.actors) {
          if (actor === 'system') continue;
          const p = await cast.project();
          await p.closePrd();
          if (rule.from === 'ngo_trial') await p.drive('ngo_trial');
          const answer = await p.move(PERSON[actor], rule.to, rule.to === 'building' ? PROBLEM : undefined);
          expect(answer.status, `${rule.from} → ${rule.to} by ${actor}: ${JSON.stringify(answer.json)}`).toBe(200);
          expect(answer.json).toMatchObject({ ok: true, stage: rule.to, from: rule.from, actor });
          expect(await p.stage()).toBe(rule.to);
        }
      }

      const trial = await cast.project();
      await trial.closePrd();
      await trial.drive('ngo_trial');
      await expectAllRefused(trial, 'ngo_trial');

      const online = await cast.project();
      await online.closePrd();
      await online.drive('ngo_trial', 'online');
      await expectAllRefused(online, 'online');
      expect(await online.systemMove('complete'), 'the completion check refuses a project whose gate does not hold')
        .toMatchObject({ ok: false, code: '55000', detail: 'completion-gate' });

      for (const key of SECTION_KEYS) await online.markDone(key);
      expect(await online.stage(), 'only the completion check moved the project to complete').toBe('complete');
      expect((await online.moves()).at(-1)).toMatchObject({ from: 'online', to: 'complete', actor: 'system', actorId: null });
      await expectAllRefused(online, 'complete');
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.64', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.65', 'only the listed people may move a project, and a move back to building needs a note', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.65', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      await p.closePrd();
      const outsiders: readonly Who[] = ['otherNgo', 'unassigned'];

      for (const who of [...outsiders, 'ngo'] as const) {
        const answer = await p.move(who, 'ngo_trial');
        expect(answer.status, `${who} moving building → ngo_trial: ${JSON.stringify(answer.json)}`).toBe(403);
        expect(answer.json.kind).toBe('not-your-move');
      }
      for (const who of outsiders) {
        for (const to of ['online', 'complete'] as const) {
          const answer = await p.move(who, to);
          expect(answer.status, `${who} probing building → ${to}: ${JSON.stringify(answer.json)}`).toBe(403);
          expect(answer.json.kind).toBe('not-your-move');
          expect(String(answer.json.reason), 'a refusal to an outsider names no stage').not.toMatch(/building|ngo_trial|online|complete|no stage/);
        }
      }
      const missing = await cast.project();
      await cast.sql`update public.projects set deleted_at = clock_timestamp() where id = ${missing.projectId}::uuid`;
      expect((await missing.move('ngo', 'ngo_trial')).json, 'a deleted project answers like a project the caller may not move').toMatchObject({ ok: false, kind: 'not-your-move' });
      const unstorable = await p.move('volunteer', 'ngo_trial', 'bad \u0000 note');
      expect(unstorable.status, JSON.stringify(unstorable.json)).toBe(400);
      expect(unstorable.json.kind).toBe('invalid-request');
      expect((await p.anonymousMove('ngo_trial')).status, 'an unauthenticated caller is refused').toBe(401);
      await expectUnchanged(p, 'building', 1, 'after the refused moves out of building');

      await p.drive('ngo_trial');
      for (const to of ['online', 'building'] as const) {
        for (const who of outsiders) {
          const answer = await p.move(who, to, PROBLEM);
          expect(answer.status, `${who} moving ngo_trial → ${to}: ${JSON.stringify(answer.json)}`).toBe(403);
          expect(answer.json.kind).toBe('not-your-move');
        }
        expect((await p.anonymousMove(to)).status).toBe(401);
      }
      await expectUnchanged(p, 'ngo_trial', 2, 'after the refused moves out of ngo_trial');

      for (const note of [undefined, '', '   ', '\t\n', '\u200b', '\u200e', '\u00ad', '\u0007']) {
        const answer = await p.move('ngo', 'building', note);
        expect(answer.status, `a move back to building with note ${JSON.stringify(note)}: ${JSON.stringify(answer.json)}`).toBe(400);
        expect(answer.json.kind).toBe('note-required');
      }
      await expectUnchanged(p, 'ngo_trial', 2, 'after the moves back without a note');

      await cast.demoteNgo();
      for (const to of ['online', 'building'] as const) {
        const answer = await p.move('ngo', to, PROBLEM);
        expect(answer.status, `an org member who is not an admin moving ngo_trial → ${to}: ${JSON.stringify(answer.json)}`).toBe(403);
        expect(answer.json.kind).toBe('not-your-move');
      }
      await expectUnchanged(p, 'ngo_trial', 2, 'after the moves by an org member who is not an admin');
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.65', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.66', 'every move leaves one append-only record with actor kind, account, from, to and time', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.66', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const cast = await stagedCast(stack, sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      await p.closePrd();
      const steps: readonly [Who, Stage, string | undefined][] = [
        ['volunteer', 'ngo_trial', undefined],
        ['ngo', 'building', PROBLEM],
        ['admin', 'ngo_trial', undefined],
        ['admin', 'online', undefined],
      ];
      for (const [who, to, note] of steps) expect((await p.move(who, to, note)).status).toBe(200);
      await p.move('ngo', 'complete');

      const records = await p.moves();
      expect(records.map(({ from, to, actor, actorId, note }) => ({ from, to, actor, actorId, note }))).toEqual([
        { from: null, to: 'building', actor: 'system', actorId: null, note: null },
        { from: 'building', to: 'ngo_trial', actor: 'volunteer', actorId: cast.ids.volunteer, note: null },
        { from: 'ngo_trial', to: 'building', actor: 'ngo', actorId: cast.ids.ngo, note: PROBLEM },
        { from: 'building', to: 'ngo_trial', actor: 'admin', actorId: cast.ids.admin, note: null },
        { from: 'ngo_trial', to: 'online', actor: 'admin', actorId: cast.ids.admin, note: null },
      ]);
      for (const [index, record] of records.entries()) {
        expect(Number.isNaN(record.movedAt.getTime()), `record ${index} has a time`).toBe(false);
        if (index > 0) expect(record.movedAt.getTime()).toBeGreaterThanOrEqual(records[index - 1]!.movedAt.getTime());
      }

      for (const [method, body] of [['PATCH', { note: 'rewritten' }], ['DELETE', undefined], ['POST', { project_id: p.projectId, to_stage: 'complete', actor: 'system' }]] as const) {
        const response = await fetch(`${stack.apiUrl.replace(/\/$/, '')}/rest/v1/build_stage_moves?project_id=eq.${p.projectId}`, {
          method,
          headers: { apikey: stack.serviceRoleKey, Authorization: `Bearer ${stack.serviceRoleKey}`, 'Content-Type': 'application/json' },
          ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        });
        await response.body?.cancel();
        expect(response.status, `${method} on the records with the service key is refused`).toBeGreaterThanOrEqual(400);
      }
      expect((await p.moves()).length, 'the records are unchanged').toBe(records.length);
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.66', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.67', 'the project page answer and the coordinator turn context carry the current stage', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.67', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      const p = await cast.project();
      const readers: readonly (Who | null)[] = ['ngo', 'volunteer', 'admin', null];
      const expectStage = async (stage: Stage | null) => {
        for (const who of readers) expect((await p.page(who)).buildStage, `the page for ${who ?? 'the public'}`).toBe(stage);
        expect((await p.turnContext()).buildStage, 'the coordinator turn context').toBe(stage);
      };
      await expectStage(null);
      await p.closePrd();
      await expectStage('building');
      await p.drive('ngo_trial');
      await expectStage('ngo_trial');
      await p.drive('online');
      await expectStage('online');
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.67', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-005.5.68', 'online is reached by the volunteer alone or by the NGO admin alone, with no merge first', SLOW, {
  loop: async () => { throw new AtPending('AT-005.5.68', 'sut-missing', LOOP); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const cast = await stagedCast(stackFromEnv(), sut, (tag) => w.email(tag));
    try {
      for (const who of ['volunteer', 'ngo'] as const) {
        const p = await cast.project();
        await p.closePrd();
        expect((await p.move('volunteer', 'ngo_trial')).status).toBe(200);
        const answer = await p.move(who, 'online');
        expect(answer.status, `${who} alone moving to online: ${JSON.stringify(answer.json)}`).toBe(200);
        expect(answer.json).toMatchObject({ ok: true, stage: 'online', from: 'ngo_trial', actor: who });
        const actors = (await p.moves()).map((move) => move.actor);
        expect(actors, `only the system and ${who} acted`).toEqual(['system', 'volunteer', who]);
      }
    } finally {
      await cast.close();
    }
  },
  default: async () => { throw new AtPending('AT-005.5.68', 'sut-missing', 'The drill stack has not been configured.'); },
});
