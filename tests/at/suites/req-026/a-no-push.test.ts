import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { coordinatorProject } from './_coordinator.ts';

atTest('AT-026.12', 'without a push or while it is paused, an item that becomes unblocked starts nothing', { timeoutMs: { integration: 180_000 } }, {
  loop: async () => { throw new AtPending('AT-026.12', 'sut-missing', 'The coordinator runs on the database and the edge functions, which the loop tier does not have.'); },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();

    const quiet = await coordinatorProject(stack, sut, (tag) => w.email(`quiet-${tag}`));
    try {
      const first = await quiet.issue('pm', 'Volunteer sign-up', 'started');
      const second = await quiet.issue('pm', 'Shift reminders', 'unstarted');
      await quiet.blocks(first, second);
      const job = await quiet.issue('dev', 'Reminder job', 'unstarted', second);
      await quiet.move(first, 'completed');
      const board = await quiet.board();
      expect(board.get(second.identifier)?.state, 'an unblocked requirement stays where it was without a push').toBe('todo');
      expect(board.get(job.identifier)?.state, 'its dev item stays where it was without a push').toBe('todo');
      expect(await quiet.pulls(), 'no pull is made for the volunteer without a push').toEqual([]);
      expect(await quiet.reports(), 'nothing reaches the volunteer without a push').toEqual([]);
    } finally {
      await quiet.sql.close();
    }

    const paused = await coordinatorProject(stack, sut, (tag) => w.email(`paused-${tag}`));
    try {
      const first = await paused.issue('pm', 'Volunteer sign-up', 'started');
      const second = await paused.issue('pm', 'Shift reminders', 'unstarted');
      await paused.blocks(first, second);
      expect((await paused.push('on')).json).toMatchObject({ ok: true, push: { state: 'on' }, changed: true });
      expect(await paused.pulls(), 'a blocked requirement is not pulled').toEqual([]);
      expect((await paused.push('pause')).json).toMatchObject({ ok: true, push: { state: 'paused' }, changed: true });
      await paused.move(first, 'completed');
      expect((await paused.board()).get(second.identifier)?.state, 'a paused push starts nothing').toBe('todo');
      expect(await paused.pulls(), 'a paused push makes no pull').toEqual([]);
      expect(await paused.reports(), 'nothing reaches the volunteer while the push is paused').toEqual([]);
      expect((await paused.chat()).json).toMatchObject({ ok: true, push: { state: 'paused' } });

      expect((await paused.push('resume')).json).toMatchObject({ ok: true, push: { state: 'on' }, changed: true });
      expect((await paused.board()).get(second.identifier)?.state, 'resuming the push pulls the requirement that was waiting').toBe('in_progress');
    } finally {
      await paused.sql.close();
    }
  },
  default: async () => { throw new AtPending('AT-026.12', 'sut-missing', 'The drill stack has not been configured.'); },
});
