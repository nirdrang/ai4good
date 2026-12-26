import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { functionPost, stackFromEnv } from '../../harness/live-stack.ts';
import { coordinatorProject } from './_coordinator.ts';

atTest('AT-026.30', 'the coordinator asks at a merge and keeps starting other work, starts nothing while paused, and the push ends when the volunteer leaves', { timeoutMs: { integration: 180_000 } }, {
  loop: async () => { throw new AtPending('AT-026.30', 'sut-missing', 'The coordinator runs on the database and the edge functions, which the loop tier does not have.'); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const p = await coordinatorProject(stack, sut, (tag) => w.email(tag));
    try {
      const signup = await p.issue('pm', 'Volunteer sign-up', 'unstarted');
      const form = await p.issue('dev', 'Sign-up form', 'started', signup);
      await p.move(form, 'started', 'In Review');
      const store = await p.issue('dev', 'Store sign-ups', 'unstarted', signup);
      const rota = await p.issue('pm', 'Kitchen rota', 'unstarted');

      expect((await p.push('on')).json).toMatchObject({ ok: true, push: { state: 'on' } });
      let board = await p.board();
      expect(board.get(form.identifier)?.state, 'the coordinator does not take the merge').toBe('in_review');
      expect(board.get(store.identifier)?.state, 'other unblocked dev work still starts').toBe('in_progress');
      expect(board.get(rota.identifier)?.state, 'other unblocked requirements are still pulled').toBe('in_progress');
      const asks = await p.sql`select id, kind, options, recommended_option, blocks, status, remind_at > since as reminds from public.open_asks where project_id = ${p.projectId}::uuid` as
        { id: string; kind: string; options: string[]; recommended_option: string; blocks: string[]; status: string; reminds: boolean }[];
      expect(asks, 'one merge ask waits on the volunteer').toHaveLength(1);
      expect(asks[0]).toMatchObject({ kind: 'merge', status: 'open', blocks: [form.identifier], reminds: true });
      expect(asks[0]!.options).toContain(asks[0]!.recommended_option);
      const listed = await p.chat();
      expect((listed.json.asks as { id: string }[]).map((ask) => ask.id), 'the ask reaches the volunteer').toEqual([asks[0]!.id]);
      expect((await p.reports()).flatMap((report) => report.actions.map((action) => `${action.action} ${action.item}`))).toEqual(
        expect.arrayContaining([`asked ${form.identifier}`, `started ${store.identifier}`, `pulled ${signup.identifier}`, `pulled ${rota.identifier}`]),
      );

      const answered = await functionPost(stack, 'coordinator-ask-answer', { askId: asks[0]!.id, answer: 'Hold it' }, p.volunteerBearer);
      expect(answered.json).toMatchObject({ ok: true, answer: 'Hold it', changed: true });
      await p.settle();
      expect((await p.board()).get(form.identifier)?.state, 'an answered ask does not merge anything').toBe('in_review');
      const [{ count }] = await p.sql`select count(*)::int as count from public.open_asks where project_id = ${p.projectId}::uuid` as { count: number }[];
      expect(count, 'an answered merge ask is not asked again').toBe(1);

      await p.move(form, 'started', 'In Progress');
      await p.move(form, 'started', 'In Review');
      const merges = async () => [...await p.sql`select status, answer from public.open_asks where project_id = ${p.projectId}::uuid and kind = 'merge' order by since` as { status: string; answer: string | null }[]];
      expect(await merges(), 'the item entering review again raises a new merge ask').toEqual([
        { status: 'answered', answer: 'Hold it' }, { status: 'open', answer: null },
      ]);

      expect((await p.push('pause')).json).toMatchObject({ push: { state: 'paused' } });
      const menu = await p.issue('pm', 'Menu planner', 'unstarted');
      expect((await p.board()).get(menu.identifier)?.state, 'nothing new starts while the push is paused').toBe('todo');
      expect((await p.push('resume')).json).toMatchObject({ push: { state: 'on' } });
      expect((await p.board()).get(menu.identifier)?.state, 'resuming starts the waiting requirement').toBe('in_progress');
      await p.move(store, 'started', 'In Review');
      expect((await p.board()).get(store.identifier)?.state).toBe('in_review');

      await p.sql`update public.projects set assigned_volunteer_id = null where id = ${p.projectId}::uuid`;
      const [ended] = await p.sql`select state, ended_reason from public.coord_pushes where project_id = ${p.projectId}::uuid` as { state: string; ended_reason: string }[];
      expect(ended, 'the push ends when its volunteer is released').toEqual({ state: 'ended', ended_reason: 'volunteer_left' });
      expect((await p.pulls()).every((pull) => pull.voided_at !== null), 'the released volunteer holds no pull').toBe(true);
      expect((await merges()).map((ask) => ask.status), 'the released volunteer no longer holds an open ask').toEqual(['answered', 'withdrawn', 'withdrawn']);
      board = await p.board();
      for (const item of [signup, store, rota, menu]) {
        expect(board.get(item.identifier), `${item.identifier} returns to the backlog when its volunteer leaves, work it started in review included`).toMatchObject({ state: 'backlog', coord_thread_id: null });
      }
      expect(board.get(form.identifier)?.state, 'review work the push never started stays in review').toBe('in_review');
      await p.move(rota, 'backlog');
      const fresh = await p.issue('pm', 'Donor list', 'unstarted');
      board = await p.board();
      expect(board.get(rota.identifier)?.state, 'a returned requirement is not pulled again under the ended push').toBe('backlog');
      expect(board.get(fresh.identifier)?.state, 'nothing new starts after the push ended').toBe('todo');
      expect((await p.pulls()).filter((pull) => pull.voided_at === null), 'no pull is made after the push ended').toEqual([]);
      expect((await p.reports()).flatMap((report) => report.actions.map((action) => `${action.action} ${action.item}`)), 'the returns are reported').toEqual(
        expect.arrayContaining([signup, store, rota, menu].map((item) => `returned ${item.identifier}`)),
      );
      const refused = await functionPost(stack, 'coordinator-push', { projectId: p.projectId, action: 'resume' }, p.volunteerBearer);
      expect(refused.status, 'the released volunteer cannot resume the push').toBe(403);
    } finally {
      await p.sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-026.30', 'sut-missing', 'The drill stack has not been configured.'); },
});
