import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { coordinatorProject, type Item } from './_coordinator.ts';

atTest('AT-026.29', 'under a push the coordinator pulls unblocked requirements and starts their dev items, and reports each action (the worker running in the thread waits for worker threads)', { timeoutMs: { integration: 180_000 } }, {
  loop: async () => { throw new AtPending('AT-026.29', 'sut-missing', 'The coordinator runs on the database and the edge functions, which the loop tier does not have.'); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const p = await coordinatorProject(stack, sut, (tag) => w.email(tag));
    try {
      const signup = await p.issue('pm', 'Volunteer sign-up', 'unstarted');
      const reminders = await p.issue('pm', 'Shift reminders', 'backlog');
      await p.blocks(signup, reminders);
      const form = await p.issue('dev', 'Sign-up form', 'unstarted', signup);
      const store = await p.issue('dev', 'Store sign-ups', 'backlog', signup);
      await p.blocks(form, store);
      const vetting: Item = { id: crypto.randomUUID(), identifier: 'PRJPM-90', team: 'PRJPM', title: 'Volunteer vetting', parentId: null };
      await p.blocks(vetting, reminders);
      expect(await p.pulls(), 'nothing is pulled before the push').toEqual([]);

      const asked = await p.push('on');
      expect(asked.json).toMatchObject({ ok: true, push: { state: 'on' }, changed: true });
      const pushId = (asked.json.push as { id: string }).id;
      let board = await p.board();
      expect(board.get(signup.identifier)?.state, 'the requirement already unblocked is pulled when the push is asked for').toBe('in_progress');
      const [pull] = await p.pulls();
      expect(pull, 'the pull is bound to the volunteer, recorded with the push as its authority, in a new coordinator thread').toMatchObject({
        identifier: signup.identifier, authority: 'push', volunteer_id: p.volunteerId, push_id: pushId, voided_at: null, thread_matches: true,
      });
      expect(pull!.brief, 'the thread holds the posted brief').toContain(signup.identifier);
      expect(board.get(signup.identifier)?.coord_thread_id).toBe(pull!.coord_thread_id);
      expect(board.get(form.identifier), 'the unblocked dev item starts in the thread of its requirement').toMatchObject({ state: 'in_progress', coord_thread_id: pull!.coord_thread_id });
      expect(board.get(store.identifier)?.state, 'a blocked dev item waits').toBe('backlog');
      expect(board.get(reminders.identifier)?.state, 'a blocked requirement waits').toBe('backlog');

      const chat = await p.chat();
      expect(chat.status).toBe(200);
      const said = (chat.json.messages as { author: string; body: string }[]).filter((message) => message.author === 'coordinator');
      expect(said, 'the volunteer gets one report for the turn').toHaveLength(1);
      expect(said[0]!.body).toContain(`Pulled requirement ${signup.identifier}`);
      expect(said[0]!.body).toContain(`Started dev item ${form.identifier}`);

      await p.move(form, 'completed');
      board = await p.board();
      expect(board.get(store.identifier), 'a dev item that becomes unblocked starts without a further request').toMatchObject({ state: 'in_progress', coord_thread_id: pull!.coord_thread_id });
      await p.move(store, 'unstarted');
      expect((await p.board()).get(store.identifier), 'a later Linear delivery that never learned of the start does not put started work back').toMatchObject({ state: 'in_progress', coord_thread_id: pull!.coord_thread_id });

      await p.move(signup, 'completed');
      expect((await p.board()).get(reminders.identifier)?.state, 'a blocker that has not reached the board yet still blocks').toBe('backlog');
      await p.move(vetting, 'completed');
      board = await p.board();
      expect(board.get(reminders.identifier)?.state, 'a requirement that becomes unblocked is pulled without a further request').toBe('in_progress');
      const later = (await p.pulls()).find((row) => row.identifier === reminders.identifier);
      expect(later).toMatchObject({ authority: 'push', volunteer_id: p.volunteerId, push_id: pushId, thread_matches: true });
      expect(later!.coord_thread_id, 'each pulled requirement runs in its own thread').not.toBe(pull!.coord_thread_id);

      const reports = await p.reports();
      const named = reports.flatMap((report) => report.actions.map((action) => `${action.action} ${action.item}`));
      expect(named, 'the volunteer receives a report naming each board action, and a dev item starts once under its pull').toEqual([
        `pulled ${signup.identifier}`, `started ${form.identifier}`, `started ${store.identifier}`, `pulled ${reminders.identifier}`,
      ]);
      const [{ unreported }] = await p.sql`select count(*)::int as unreported from public.coord_actions where project_id = ${p.projectId}::uuid and reported_at is null` as { unreported: number }[];
      expect(unreported, 'every board action is reported').toBe(0);
      for (const report of reports) for (const action of report.actions) expect(report.body).toContain(action.item);

      const [again] = await p.sql`select public.coord_push_step(${p.projectId}::uuid) as actions` as { actions: unknown[] }[];
      expect(again!.actions, 'running the push step again changes nothing').toEqual([]);
      expect(await p.pulls()).toHaveLength(2);
    } finally {
      await p.sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-026.29', 'sut-missing', 'The drill stack has not been configured.'); },
});
