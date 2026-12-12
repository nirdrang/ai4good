import { decideVolunteerMatch, renderVolunteerMatch, volunteerIdField } from '../_shared/volunteer-match.ts';
import { writeRoute } from '../_shared/edge.ts';

Deno.serve(writeRoute({
  name: 'match-volunteer',
  subject: volunteerIdField,
  decide: decideVolunteerMatch,
  render: renderVolunteerMatch,
}));
