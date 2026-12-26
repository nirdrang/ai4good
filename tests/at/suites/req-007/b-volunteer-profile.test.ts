import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { authPost, functionPost, sqlClient, stackFromEnv, type Stack } from '../../harness/live-stack.ts';
import type { AccountType } from '../../../../supabase/functions/_shared/accounts.ts';
import { decideVolunteerProfile, type VolunteerProfileArgs } from '../../../../supabase/functions/_shared/volunteer-profile.ts';
import {
  WRITE_ROUTES,
  writePipeline,
  type AccountWriteRouteInput,
  type WriteRouteSpec,
} from '../../../../supabase/functions/_shared/write-routes.ts';

const PASSWORD = 'correct horse battery staple';
const VOLUNTEER = '7c2d9e41-8a3b-4c5d-8e6f-1a2b3c4d5e6f';
const SPEC: WriteRouteSpec<VolunteerProfileArgs, AccountWriteRouteInput> = {
  name: 'set-volunteer-profile', decide: decideVolunteerProfile,
};

function decide(body: Record<string, unknown>, callerType: AccountType = 'volunteer') {
  return writePipeline(SPEC, {
    caller: { id: VOLUNTEER, githubHandle: 'octo', githubUserId: null, emailVerified: true },
    standing: { kind: 'account', accountType: callerType, lifecycle: 'active', orgRole: null, orgExists: false, orgSeatAccountId: null, subject: null },
    body, target: null, subject: null, ip: null,
  });
}

async function bearer(stack: Stack, email: string): Promise<string> {
  const login = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password: PASSWORD });
  if (login.status !== 200) throw new Error(`signing ${email} in answered ${login.status}`);
  return String(login.json.access_token);
}

async function seedCauseLabels(stack: Stack, labels: readonly string[]) {
  const sql = sqlClient(stack);
  try {
    for (const label of labels) await sql`insert into public.cause_labels (label) values (${label}) on conflict do nothing`;
  } finally { await sql.close(); }
}

async function allCauseLabels(stack: Stack): Promise<string[]> {
  const sql = sqlClient(stack);
  try {
    const rows = await sql`select label from public.cause_labels order by label` as { label: string }[];
    return rows.map((row) => row.label);
  } finally { await sql.close(); }
}

async function signedInVolunteer(stack: Stack, sut: { needs: { provisionVolunteer(email: string): Promise<unknown> } }, email: string) {
  await sut.needs.provisionVolunteer(email);
  return bearer(stack, email);
}

atTest('AT-007.02', 'profile saves skills, causes, availability and an optional bio', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    const base = { skills: [' Python ', 'Data analysis'], causes: ['food security'], availabilityHoursPerWeek: 6 };
    expect(decide(base)).toEqual({
      ok: true,
      args: { p_account_id: VOLUNTEER, p_skills: ['Python', 'Data analysis'], p_causes: ['food security'], p_availability_hours_per_week: 6, p_bio: null },
    });
    const bio = '  I build tools\nfor food banks. ';
    expect(decide({ ...base, bio })).toMatchObject({ ok: true, args: { p_bio: bio } });
    expect(decide({ ...base, bio: '' })).toMatchObject({ ok: true, args: { p_bio: null } });
    expect(decide({ ...base, bio: 'x'.repeat(501) })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, skills: [] })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, skills: ['Python', 'python'] })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, skills: ['\u0085\u00a0\v'] })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, skills: ['Python', 'Python\u00a0'] })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, bio: '\u0085\u001c' })).toMatchObject({ ok: true, args: { p_bio: null } });
    expect(decide({ ...base, availabilityHoursPerWeek: 0 })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, availabilityHoursPerWeek: 40 })).toMatchObject({ ok: true, args: { p_availability_hours_per_week: 40 } });
    expect(decide({ ...base, availabilityHoursPerWeek: 41 })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, availabilityHoursPerWeek: '6' })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, githubHandle: 'other' })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide(base, 'ngo')).toMatchObject({ ok: false, kind: 'not-a-volunteer', status: 403 });
    expect(WRITE_ROUTES['set-volunteer-profile'].standing).toEqual({ kind: 'account-required', admits: ['volunteer'] });
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const suffix = crypto.randomUUID().slice(0, 8);
    const education = `education ${suffix}`;
    const food = `food security ${suffix}`;
    await seedCauseLabels(stack, [education, food]);
    const email = w.email('volunteer');
    const volunteerBearer = await signedInVolunteer(stack, sut, email);
    const read = () => functionPost(stack, 'volunteer-profile', {}, volunteerBearer);

    const first = { skills: ['Python', 'Data analysis'], causes: [food, education], availabilityHoursPerWeek: 6 };
    const saved = await functionPost(stack, 'set-volunteer-profile', first, volunteerBearer);
    const expectedFirst = { skills: ['Python', 'Data analysis'], causes: [education, food].sort(), availabilityHoursPerWeek: 6, bio: null };
    expect(saved, JSON.stringify(saved.json)).toMatchObject({ status: 200, json: { ok: true, ...expectedFirst } });
    expect((await read()).json).toMatchObject({ ok: true, ...expectedFirst });

    const bio = 'I build volunteer rota tools\nfor community kitchens.';
    const second = { skills: ['TypeScript'], causes: [food], availabilityHoursPerWeek: 10, bio };
    const savedWithBio = await functionPost(stack, 'set-volunteer-profile', second, volunteerBearer);
    const expectedSecond = { skills: ['TypeScript'], causes: [food], availabilityHoursPerWeek: 10, bio };
    expect(savedWithBio, JSON.stringify(savedWithBio.json)).toMatchObject({ status: 200, json: { ok: true, ...expectedSecond } });
    expect((await read()).json).toMatchObject({ ok: true, ...expectedSecond });

    const tooMany = await functionPost(stack, 'set-volunteer-profile', { ...second, availabilityHoursPerWeek: 41 }, volunteerBearer);
    expect(tooMany.status, JSON.stringify(tooMany.json)).toBe(400);
    const sql = sqlClient(stack);
    try {
      await expect(sql`update public.volunteer_profiles set availability_hours_per_week = 41
        where account_id = (select id from auth.users where email = ${email})`, 'the table holds at most 40 hours').rejects.toThrow();
    } finally { await sql.close(); }
    expect((await read()).json).toMatchObject({ ok: true, ...expectedSecond });
  },
  default: async () => { throw new AtPending('AT-007.02', 'sut-missing', 'The drill stack has not been configured.'); },
});

atTest('AT-007.31', 'causes come only from existing cause labels', { timeoutMs: { integration: 120_000 } }, {
  loop: async ({ open }) => {
    await open();
    const base = { skills: ['Python'], availabilityHoursPerWeek: 4 };
    expect(decide({ ...base, causes: [] })).toMatchObject({ ok: true, args: { p_causes: [] } });
    expect(decide(base)).toMatchObject({ ok: true, args: { p_causes: [] } });
    expect(decide({ ...base, causes: ['health', 'health'] })).toMatchObject({ ok: true, args: { p_causes: ['health'] } });
    expect(decide({ ...base, causes: 'health' })).toMatchObject({ ok: false, kind: 'invalid-request' });
    expect(decide({ ...base, causes: [7] })).toMatchObject({ ok: false, kind: 'invalid-request' });
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    const stack = stackFromEnv();
    const suffix = crypto.randomUUID().slice(0, 8);
    const seeded = [`climate ${suffix}`, `literacy ${suffix}`];
    await seedCauseLabels(stack, seeded);
    const volunteerBearer = await signedInVolunteer(stack, sut, w.email('volunteer'));

    const picker = await functionPost(stack, 'volunteer-profile', {}, volunteerBearer);
    expect(picker.status, JSON.stringify(picker.json)).toBe(200);
    const options = picker.json.causeOptions as string[];
    expect(options).toEqual(await allCauseLabels(stack));
    expect(options).toEqual(expect.arrayContaining(seeded));

    const invented = `invented cause ${suffix}`;
    const refused = await functionPost(stack, 'set-volunteer-profile', { skills: ['Python'], causes: [seeded[0], invented], availabilityHoursPerWeek: 4 }, volunteerBearer);
    expect(refused).toMatchObject({ status: 409, json: { ok: false, kind: 'unknown-cause' } });
    expect(await allCauseLabels(stack)).not.toContain(invented);
    expect((await functionPost(stack, 'volunteer-profile', {}, volunteerBearer)).json).toMatchObject({ skills: [], causes: [], availabilityHoursPerWeek: null });

    const none = await functionPost(stack, 'set-volunteer-profile', { skills: ['Python'], causes: [], availabilityHoursPerWeek: 4 }, volunteerBearer);
    expect(none, JSON.stringify(none.json)).toMatchObject({ status: 200, json: { ok: true, causes: [], skills: ['Python'], availabilityHoursPerWeek: 4 } });
  },
  default: async () => { throw new AtPending('AT-007.31', 'sut-missing', 'The drill stack has not been configured.'); },
});
