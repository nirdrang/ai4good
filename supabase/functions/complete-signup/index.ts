import { decideSignupCompletion, withGithubStats } from '../_shared/accounts.ts';
import { readLinkedGithubStats, writeRoute } from '../_shared/edge.ts';
import { refuseWrite } from '../_shared/write-routes.ts';

Deno.serve(writeRoute({
  name: 'complete-signup',
  decide: decideSignupCompletion,
  prepare: async (_caller, args) => {
    if (args.p_github_handle === undefined) return { ok: true, args };
    const read = await readLinkedGithubStats(args.p_github_handle);
    if (!read.ok) {
      console.error(`complete-signup could not read public GitHub stats (${read.kind}): ${read.reason}`);
      return read.kind === 'not-found'
        ? refuseWrite('github-unavailable', 409, 'GitHub has no account with your linked handle any more. Contact us to update your GitHub link.')
        : refuseWrite('github-unavailable', 503, 'We could not read your public GitHub profile just now. Try finishing again in a minute.');
    }
    return { ok: true, args: withGithubStats(args, read.stats) };
  },
  render: (value) => {
    const result = value as { account_id?: string; account_type?: string; organization_id?: string | null } | null;
    return {
      accountId: result?.account_id ?? null,
      accountType: result?.account_type ?? null,
      organizationId: result?.organization_id ?? null,
    };
  },
}));
