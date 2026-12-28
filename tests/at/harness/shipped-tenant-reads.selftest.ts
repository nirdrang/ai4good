import { describe, expect, it } from 'vitest';

import {
  organizationDashboard,
  projectWorkspace,
  TENANT_NOT_FOUND,
  TENANT_READ_FAILED,
  type TenantReads,
} from '../../../supabase/functions/_shared/tenant-reads.ts';
import {
  PROJECT_NOT_PUBLIC,
  PUBLIC_READ_FAILED,
  projectIsPublic,
  publicProjectAnswer,
  publicProjectView,
  type PublicProjectSource,
} from '../../../supabase/functions/_shared/public-project.ts';

const EMPTY: TenantReads = {
  organization: async () => ({ ok: true, rows: [] }),
  seatsOf: async () => ({ ok: true, rows: [] }),
  projectsOf: async () => ({ ok: true, rows: [] }),
  project: async () => ({ ok: true, rows: [] }),
};

const FAILED: TenantReads = {
  organization: async () => ({ ok: false, detail: 'outage' }),
  seatsOf: async () => ({ ok: false, detail: 'outage' }),
  projectsOf: async () => ({ ok: false, detail: 'outage' }),
  project: async () => ({ ok: false, detail: 'outage' }),
};

const ORG_A = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const ORG_B = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const PROJECT_A = '11111111-1111-4111-8111-111111111111';
const ABSENT = '00000000-0000-4000-8000-000000000000';

const UNSET_PROFILE = { mission: null, country: null, website: null, logo: null } as const;

const PRESENT: TenantReads = {
  organization: async (id) =>
    id === ORG_A
      ? { ok: true, rows: [{ id: ORG_A, name: 'Riverside Shelter', ...UNSET_PROFILE }] }
      : { ok: true, rows: [] },
  seatsOf: async (id) =>
    id === ORG_A
      ? { ok: true, rows: [{ account_id: 'acct-a', role: 'admin' }] }
      : { ok: true, rows: [] },
  projectsOf: async (id) =>
    id === ORG_A
      ? { ok: true, rows: [{ id: PROJECT_A, name: 'Website', assigned_volunteer_id: null }] }
      : { ok: true, rows: [] },
  project: async (id) =>
    id === PROJECT_A
      ? { ok: true, rows: [{ id: PROJECT_A, name: 'Website', org_id: ORG_A, assigned_volunteer_id: null }] }
      : { ok: true, rows: [] },
};

const SOURCE: PublicProjectSource = {
  need_stage: null,
  project_id: PROJECT_A,
  project_name: 'Website',
  organization_name: 'Riverside Shelter',
  assigned_volunteer_id: null,
  volunteer_github_handle: null,
  volunteer_name: null,
  prd_state: null,
  repo_url: null,
  complexity_tier: null,
  cause_labels: null,
};

describe('organizationDashboard and projectWorkspace', () => {
  it('answers the identical TENANT_NOT_FOUND reference for a foreign target and an absent target', async () => {
    const foreignOrg = await organizationDashboard(EMPTY, ORG_B);
    const absentOrg = await organizationDashboard(EMPTY, ABSENT);
    expect(foreignOrg).toBe(TENANT_NOT_FOUND);
    expect(absentOrg).toBe(TENANT_NOT_FOUND);
    expect(JSON.stringify(foreignOrg)).toBe(JSON.stringify(absentOrg));

    const foreignProject = await projectWorkspace(EMPTY, PROJECT_A);
    const absentProject = await projectWorkspace(EMPTY, ABSENT);
    expect(foreignProject).toBe(TENANT_NOT_FOUND);
    expect(absentProject).toBe(TENANT_NOT_FOUND);
    expect(JSON.stringify(foreignProject)).toBe(JSON.stringify(absentProject));
  });

  it('answers TENANT_READ_FAILED for a failed read, naming no identifier', async () => {
    const org = await organizationDashboard(FAILED, ORG_A);
    const project = await projectWorkspace(FAILED, PROJECT_A);
    expect(org).toBe(TENANT_READ_FAILED);
    expect(project).toBe(TENANT_READ_FAILED);
    expect(JSON.stringify(org.body)).not.toContain(ORG_A);
    expect(JSON.stringify(project.body)).not.toContain(PROJECT_A);
  });

  it('projects the named fields for rows the reads return', async () => {
    const dash = await organizationDashboard(PRESENT, ORG_A);
    expect(dash).toEqual({
      status: 200,
      body: {
        ok: true,
        organizationId: ORG_A,
        organizationName: 'Riverside Shelter',
        mission: null,
        country: null,
        website: null,
        logo: null,
        seats: [{ accountId: 'acct-a', role: 'admin' }],
        projects: [{ projectId: PROJECT_A, projectName: 'Website', assignedVolunteerId: null, decline: null }],
      },
    });

    const workspace = await projectWorkspace(PRESENT, PROJECT_A);
    expect(workspace).toEqual({
      status: 200,
      body: {
        ok: true,
        projectId: PROJECT_A,
        projectName: 'Website',
        organizationId: ORG_A,
        assignedVolunteerId: null,
      },
    });
  });
});

describe('publicProjectAnswer', () => {
  it('answers PROJECT_NOT_PUBLIC for a missing source and for a source the predicate refuses, the same value', async () => {
    const missing = await publicProjectAnswer(ABSENT, { source: async () => ({ ok: true, rows: [] }) });
    expect(missing).toBe(PROJECT_NOT_PUBLIC);
    expect(projectIsPublic(SOURCE)).toBe(true);
    const draft = await publicProjectAnswer(PROJECT_A, {
      source: async () => ({ ok: true, rows: [{ ...SOURCE, need_stage: 'draft' }] }),
    });
    expect(draft).toBe(PROJECT_NOT_PUBLIC);
    expect(JSON.stringify(missing)).toBe(JSON.stringify(PROJECT_NOT_PUBLIC));
  });

  it('answers PUBLIC_READ_FAILED for a failed source read, naming nothing', async () => {
    const failed = await publicProjectAnswer(PROJECT_A, { source: async () => ({ ok: false, detail: 'outage' }) });
    expect(failed).toBe(PUBLIC_READ_FAILED);
    expect(JSON.stringify(failed.body)).not.toContain(PROJECT_A);
  });

  it('projects the public identity fields for a public source, with organizationId and assignedVolunteerId absent by name', async () => {
    const page = publicProjectView(SOURCE);
    expect(page).toEqual({
      projectId: PROJECT_A,
      projectName: 'Website',
      organizationName: 'Riverside Shelter',
      status: 'planning_chat',
      volunteer: null,
      repository: { state: 'pending' },
      repositoryPolicy: { visibility: 'public', license: 'MIT' },
      complexityTier: null,
      causes: [],
    });
    expect(Object.keys(page).sort()).toEqual([
      'causes', 'complexityTier', 'organizationName', 'projectId', 'projectName', 'repository', 'repositoryPolicy', 'status', 'volunteer',
    ]);
    expect('organizationId' in page).toBe(false);
    expect('assignedVolunteerId' in page).toBe(false);

    const answer = await publicProjectAnswer(PROJECT_A, { source: async () => ({ ok: true, rows: [SOURCE] }) });
    expect(answer.status).toBe(200);
    if (answer.status !== 200) return;
    expect(answer.body).toEqual({ ok: true, ...page });
    const serialized = JSON.stringify(answer.body);
    expect(serialized).not.toContain('organizationId');
    expect(serialized).not.toContain('assignedVolunteerId');
  });
});
