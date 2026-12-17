import { decideVolunteerProfile, renderVolunteerProfile } from '../_shared/volunteer-profile.ts';
import { writeRoute } from '../_shared/edge.ts';

Deno.serve(writeRoute({
  name: 'set-volunteer-profile',
  decide: decideVolunteerProfile,
  render: renderVolunteerProfile,
}));
