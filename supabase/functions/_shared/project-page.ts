import type { PublicProjectView } from './public-project.ts';
import type { ComplexityTier } from './scope.ts';

export type PageViewer = 'ngo-admin' | 'volunteer' | 'platform-admin' | 'public';
export type PageStage = 'chat' | 'not-going-ahead' | 'brief-written' | 'looking' | 'prd' | 'design';
export type BuildStage = 'building' | 'ngo_trial' | 'online' | 'complete';
export type PageWaiting = { count: number; oldestAskedAt: string } | null;

export type PagePrd =
  | { state: 'not-started' }
  | { state: 'open'; topicsAgreed: number; topicsTotal: number; waiting: PageWaiting }
  | { state: 'closed'; closedAt: string };

export type PageDesign =
  | { state: 'locked' }
  | { state: 'open'; screensSignedOff: number; screensTotal: number; waiting: PageWaiting };

export type PageWorkspaces = { role: 'ngo-admin' | 'volunteer'; adminName: string; prd: PagePrd; design: PageDesign };

export type PageFile = {
  id: string;
  name: string;
  type: string;
  sizeBytes: number;
  addedAt: string;
  description: string;
};

export type PageRequirement = { title: string; priority: 'must' | 'could'; status: 'not-started' };

export type PageProgress = {
  requirements: { done: number; total: number; lastMoveAt: string | null } | null;
  screens: null;
  buildLastMoveAt: string | null;
};

export type ProjectPageView = {
  project: {
    title: string;
    ngo: { name: string; initials: string; country: string; vetted: boolean };
    volunteer: { name: string; github: string; acceptedAt: string } | null;
    repoUrl: string | null;
    size: string;
    causes: string[];
    need: { text: string; postedAt: string; urgency: string };
  };
  stage: PageStage;
  buildStage: BuildStage | null;
  briefPublished: boolean;
  requirements: PageRequirement[] | null;
  progress: PageProgress;
  files: PageFile[];
  canOpenFiles: boolean;
  workspaces: PageWorkspaces | null;
};

export type ProjectPageSnapshot = {
  viewer: PageViewer;
  person: { name: string; email: string; role: string; account: PersonAccount } | null;
  asOf: string;
  page: ProjectPageView;
};

export type ProjectPageFacts = {
  asOf: string;
  organizationId: string;
  organization: { name: string; country: string; vetted: boolean };
  need: { description: string; urgency: string; postedAt: string | null };
  briefPublished: boolean;
  briefConfirmed: boolean;
  declined: boolean;
  volunteerAssignedAt: string | null;
  adminName: string | null;
  caller: {
    name: string;
    email: string;
    accountType: 'ngo' | 'volunteer' | 'platform_admin' | null;
    isOrgAdmin: boolean;
    isAssignedVolunteer: boolean;
    adminOf: string | null;
  } | null;
  prd: {
    state: string;
    topicsTotal: number;
    topicsAgreed: number;
    waitingCount: number;
    oldestAskedAt: string | null;
    closedAt: string | null;
    lastMoveAt: string | null;
  } | null;
  buildLastMoveAt: string | null;
  buildStage: BuildStage | null;
  requirements: { title: string; required: boolean }[];
  files: { id: string; name: string; mediaType: string; sizeBytes: number; addedAt: string; description: string }[];
};

const SIZE_WORDS: Readonly<Record<ComplexityTier, string>> = {
  small: 'Small tool · a few weeks of volunteer time',
  medium: 'Medium tool · one to two months of volunteer time',
  large: 'Large tool · several months of volunteer time',
};

function stageOf(status: PublicProjectView['status'], facts: ProjectPageFacts): PageStage {
  switch (status) {
    case 'planning_chat':
      if (facts.declined) return 'not-going-ahead';
      if (facts.briefPublished) return 'looking';
      return facts.briefConfirmed ? 'brief-written' : 'chat';
    case 'volunteer_matched':
    case 'requirements':
      return 'prd';
    case 'ui_design':
      return 'design';
  }
}

function words(name: string): string[] {
  return name.trim().split(/\s+/).filter((word) => word !== '');
}

function initialsOf(name: string): string {
  return words(name).slice(0, 2).map((word) => word[0]!.toUpperCase()).join('');
}

function firstName(name: string): string {
  return words(name)[0] ?? name;
}

function fileType(mediaType: string): string {
  if (mediaType === 'application/pdf') return 'PDF';
  return mediaType.startsWith('image/') ? 'Picture' : 'File';
}

function viewerOf(caller: ProjectPageFacts['caller']): PageViewer {
  if (caller === null) return 'public';
  if (caller.accountType === 'platform_admin') return 'platform-admin';
  if (caller.isOrgAdmin) return 'ngo-admin';
  return caller.accountType === 'volunteer' ? 'volunteer' : 'public';
}

export type PersonAccount =
  | { kind: 'ngo'; organisation: string }
  | { kind: 'volunteer' }
  | { kind: 'other' };

function accountOf(caller: NonNullable<ProjectPageFacts['caller']>): PersonAccount {
  if (caller.accountType === 'volunteer') return { kind: 'volunteer' };
  if (caller.accountType === 'ngo' && caller.adminOf !== null) return { kind: 'ngo', organisation: caller.adminOf };
  return { kind: 'other' };
}

function personRole(caller: NonNullable<ProjectPageFacts['caller']>): string {
  if (caller.accountType === 'platform_admin') return 'ai4good team';
  if (caller.accountType === 'volunteer') return 'Volunteer developer';
  return caller.adminOf === null ? 'Signed in' : `Admin, ${caller.adminOf}`;
}

function prdWorkspace(facts: ProjectPageFacts, stage: PageStage): PagePrd {
  const prd = facts.prd;
  if (stage !== 'prd' && stage !== 'design') return { state: 'not-started' };
  if (prd?.state === 'closed') return { state: 'closed', closedAt: prd.closedAt ?? facts.asOf };
  return {
    state: 'open',
    topicsAgreed: prd?.topicsAgreed ?? 0,
    topicsTotal: prd?.topicsTotal ?? 0,
    waiting: prd && prd.waitingCount > 0 && prd.oldestAskedAt !== null
      ? { count: prd.waitingCount, oldestAskedAt: prd.oldestAskedAt }
      : null,
  };
}

export function projectPageSnapshot(view: PublicProjectView, facts: ProjectPageFacts): ProjectPageSnapshot {
  const viewer = viewerOf(facts.caller);
  const stage = stageOf(view.status, facts);
  const role = viewer === 'ngo-admin' ? 'ngo-admin' : facts.caller?.isAssignedVolunteer ? 'volunteer' : null;
  const prd = prdWorkspace(facts, stage);
  const volunteer = view.volunteer;
  return {
    viewer,
    person: facts.caller === null
      ? null
      : { name: facts.caller.name, email: facts.caller.email, role: personRole(facts.caller), account: accountOf(facts.caller) },
    asOf: facts.asOf,
    page: {
      project: {
        title: view.projectName,
        ngo: {
          name: view.organizationName,
          initials: initialsOf(view.organizationName),
          country: facts.organization.country,
          vetted: facts.organization.vetted,
        },
        volunteer: volunteer === null ? null : {
          name: volunteer.name ?? volunteer.githubHandle,
          github: volunteer.githubHandle,
          acceptedAt: facts.volunteerAssignedAt ?? facts.asOf,
        },
        repoUrl: view.repository.state === 'ready' ? view.repository.url : null,
        size: view.complexityTier === null ? 'Size not set yet' : SIZE_WORDS[view.complexityTier],
        causes: view.causes,
        need: {
          text: facts.need.description,
          postedAt: facts.need.postedAt ?? facts.asOf,
          urgency: facts.need.urgency,
        },
      },
      stage,
      buildStage: facts.buildStage,
      briefPublished: facts.briefPublished,
      requirements: stage === 'design'
        ? facts.requirements.map((item) => ({
          title: item.title,
          priority: item.required ? 'must' : 'could',
          status: 'not-started',
        }))
        : null,
      progress: {
        requirements: facts.prd === null ? null : {
          done: facts.prd.topicsAgreed,
          total: facts.prd.topicsTotal,
          lastMoveAt: facts.prd.lastMoveAt,
        },
        screens: null,
        buildLastMoveAt: facts.buildLastMoveAt,
      },
      files: facts.files.map((file) => ({
        id: file.id,
        name: file.name,
        type: fileType(file.mediaType),
        sizeBytes: file.sizeBytes,
        addedAt: file.addedAt,
        description: file.description,
      })),
      canOpenFiles: role !== null || viewer === 'platform-admin',
      workspaces: role === null ? null : {
        role,
        adminName: firstName(facts.adminName ?? ''),
        prd,
        design: prd.state === 'closed'
          ? { state: 'open', screensSignedOff: 0, screensTotal: 0, waiting: null }
          : { state: 'locked' },
      },
    },
  };
}
