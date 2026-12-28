import { REPOSITORY_POLICY, type RepositoryPolicy } from './repository-policy.ts';
import { COMPLEXITY_TIERS, type ComplexityTier } from './scope.ts';
import type { ReadResult } from './tenant-reads.ts';

export const REPOSITORY_PENDING_COPY = 'No code yet. The volunteer sets up the code space when the project starts.';

export type PublicProjectStatus = 'planning_chat' | 'volunteer_matched' | 'requirements' | 'ui_design';
export type PublicProjectVolunteer = { name: string | null; githubHandle: string };
export type PublicProjectRepository = { state: 'pending' } | { state: 'ready'; url: string };

export type PublicProjectView = {
  projectId: string;
  projectName: string;
  organizationName: string;
  status: PublicProjectStatus;
  volunteer: PublicProjectVolunteer | null;
  repository: PublicProjectRepository;
  repositoryPolicy: RepositoryPolicy;
  complexityTier: ComplexityTier | null;
  causes: string[];
};

export type PublicProjectSource = {
  project_id: string;
  project_name: string;
  organization_name: string;
  need_stage: string | null;
  assigned_volunteer_id: string | null;
  volunteer_github_handle: string | null;
  volunteer_name: string | null;
  prd_state: string | null;
  repo_url: string | null;
  complexity_tier: string | null;
  cause_labels: string[] | null;
};

export const PROJECT_NOT_PUBLIC = {
  status: 404,
  body: { ok: false, reason: 'no such project page is public' },
} as const;

export function projectIsPublic(source: PublicProjectSource): boolean {
  return source.need_stage !== 'draft';
}

function publicProjectStatus(source: Pick<PublicProjectSource, 'prd_state' | 'assigned_volunteer_id'>): PublicProjectStatus {
  if (source.prd_state === 'closed') return 'ui_design';
  if (source.prd_state === 'open' || source.prd_state === 'diverged') return 'requirements';
  return source.assigned_volunteer_id === null ? 'planning_chat' : 'volunteer_matched';
}

function publicRepository(repoUrl: string | null): PublicProjectRepository {
  const raw = repoUrl?.trim() ?? '';
  if (!URL.canParse(raw) || new URL(raw).protocol !== 'https:') return { state: 'pending' };
  return { state: 'ready', url: raw };
}

function publicVolunteer(source: PublicProjectSource): PublicProjectVolunteer | null {
  const handle = source.volunteer_github_handle?.trim() ?? '';
  if (source.assigned_volunteer_id === null || handle === '') return null;
  return { name: source.volunteer_name?.trim() || null, githubHandle: handle };
}

function complexityTierOf(tier: string | null): ComplexityTier | null {
  return COMPLEXITY_TIERS.find((known) => known === tier) ?? null;
}

export function publicProjectView(source: PublicProjectSource): PublicProjectView {
  return {
    projectId: source.project_id,
    projectName: source.project_name,
    organizationName: source.organization_name,
    status: publicProjectStatus(source),
    volunteer: publicVolunteer(source),
    repository: publicRepository(source.repo_url),
    repositoryPolicy: REPOSITORY_POLICY,
    complexityTier: complexityTierOf(source.complexity_tier),
    causes: [...(source.cause_labels ?? [])],
  };
}

export type PublicProjectReads = { source(projectId: string): Promise<ReadResult<PublicProjectSource>> };

export const PUBLIC_READ_FAILED = {
  status: 502,
  body: { ok: false, reason: 'the public project page could not be read, so no answer was given' },
} as const;

export type PublicProjectAnswer =
  | { status: 200; body: { ok: true } & PublicProjectView }
  | typeof PROJECT_NOT_PUBLIC
  | typeof PUBLIC_READ_FAILED;

export async function publicProjectAnswer(
  projectId: string,
  reads: PublicProjectReads,
): Promise<PublicProjectAnswer> {
  const read = await reads.source(projectId);
  if (!read.ok) return PUBLIC_READ_FAILED;
  const row = read.rows[0];
  if (row === undefined || !projectIsPublic(row)) return PROJECT_NOT_PUBLIC;
  return { status: 200, body: { ok: true, ...publicProjectView(row) } };
}
