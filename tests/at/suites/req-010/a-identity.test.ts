import { expect } from 'vitest';
import { REPOSITORY_PENDING_COPY } from '../../../../supabase/functions/_shared/public-project.ts';
import type { NeedsSut, World } from '../req-003/_contract.ts';
import { atTest } from './_bind.ts';

const URL_LIKE = /https?:|www\.|github\.com|:\/\//i;

async function submittedProject(sut: NeedsSut, w: World, label: string) {
  const email = w.email(`ngo-${label}`);
  const ngo = await sut.provisionNgo(email, { emailVerified: true });
  const title = `Kitchen volunteer rota ${label}`;
  const started = await sut.startNeed(ngo.session, {
    organizationId: ngo.organizationId, title, description: 'Coordinate volunteers across three community kitchens.',
  });
  if (!started.ok) throw new Error(started.reason);
  const submitted = await sut.submitNeed(ngo.session, { organizationId: ngo.organizationId, projectId: started.need.projectId });
  if (!submitted.ok) throw new Error(submitted.reason);
  return { projectId: started.need.projectId, title, organizationName: `Riverside ${email}` };
}

async function publicBody(sut: NeedsSut, projectId: string): Promise<{ text: string; value: Record<string, unknown> }> {
  const page = await sut.publicProjectPage(projectId);
  expect(page.answer.status, page.answer.body).toBe(200);
  return { text: page.answer.body, value: JSON.parse(page.answer.body) as Record<string, unknown> };
}

atTest('AT-010.04', 'the page identifies the project with all its attributes', { timeoutMs: { integration: 120_000 } }, async ({ open }) => {
  const { w, sut } = await open();
  const project = await submittedProject(sut, w, 'identity');
  const volunteer = await sut.provisionVolunteer(w.email('vol-identity'));
  const handle = `noa-${crypto.randomUUID().slice(0, 8)}`;
  const repoUrl = 'https://github.com/ai4good-projects/kitchen-rota';
  await sut.seedProjectIdentityAsOperator(project.projectId, {
    volunteer: { accountId: volunteer.accountId, name: 'Noa Ben-David', githubHandle: handle },
    scope: { complexityTier: 'medium', causes: ['food security', 'volunteering'] },
    prd: { state: 'closed', repoUrl },
  });

  const page = await publicBody(sut, project.projectId);
  expect(page.value).toEqual({
    ok: true,
    projectId: project.projectId,
    projectName: project.title,
    organizationName: project.organizationName,
    status: 'ui_design',
    volunteer: { name: 'Noa Ben-David', githubHandle: handle },
    repository: { state: 'ready', url: repoUrl },
    repositoryPolicy: { visibility: 'public', license: 'MIT' },
    complexityTier: 'medium',
    causes: ['food security', 'volunteering'],
  });
  expect(page.text).not.toContain(volunteer.accountId);
});

atTest('AT-010.05', 'a pending repo shows a plain-language empty state', { timeoutMs: { integration: 120_000 } }, async ({ open }) => {
  for (const jargon of ['repo', 'repository', 'github', 'url', 'null', 'undefined', 'http', '404']) {
    expect(REPOSITORY_PENDING_COPY.toLowerCase()).not.toContain(jargon);
  }
  expect(REPOSITORY_PENDING_COPY.trim()).not.toBe('');

  const { w, sut } = await open();
  const fresh = await submittedProject(sut, w, 'no-repo');
  const freshPage = await publicBody(sut, fresh.projectId);
  expect(freshPage.value).toMatchObject({ status: 'planning_chat', volunteer: null });
  expect(freshPage.value.repository).toEqual({ state: 'pending' });
  expect(freshPage.text).not.toMatch(URL_LIKE);

  const insecure = await submittedProject(sut, w, 'insecure-repo');
  const volunteer = await sut.provisionVolunteer(w.email('vol-insecure'));
  const handle = `dev-${crypto.randomUUID().slice(0, 8)}`;
  const insecureUrl = 'http://github.com/ai4good-projects/kitchen-rota';
  await sut.seedProjectIdentityAsOperator(insecure.projectId, {
    volunteer: { accountId: volunteer.accountId, name: null, githubHandle: handle },
    scope: null,
    prd: { state: 'open', repoUrl: insecureUrl },
  });
  const insecurePage = await publicBody(sut, insecure.projectId);
  expect(insecurePage.value).toMatchObject({
    status: 'requirements', volunteer: { name: null, githubHandle: handle }, complexityTier: null, causes: [],
  });
  expect(insecurePage.value.repository).toEqual({ state: 'pending' });
  expect(insecurePage.text).not.toMatch(URL_LIKE);
});
