import { decideMatchAnswer, renderMatchAnswer } from '../_shared/volunteer-answer.ts';
import { writeRoute } from '../_shared/edge.ts';

Deno.serve(writeRoute({
  name: 'answer-match',
  decide: decideMatchAnswer,
  render: renderMatchAnswer,
}));
