import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const { stack, organizationId, outDir } = input;
const query = (text) => JSON.parse(execFileSync('psql', [stack.dbUrl, '-At', '-v', 'ON_ERROR_STOP=1', '-c', `select coalesce(json_agg(q), '[]') from (${text}) q`], { encoding: 'utf8' }));
const browser = await chromium.launch({ headless: true });
const rows = [];
const pass = (name) => console.log(`PASS ${name}`);
const id = (testId) => `[data-testid="${testId}"]`;
async function needs() {
  return query(`select p.id, p.name, p.deleted_at is not null as deleted, n.stage, n.urgency
    from public.projects p join public.need_intakes n on n.project_id = p.id where p.org_id = '${organizationId}'::uuid order by p.created_at`);
}
async function cards() {
  const response = await fetch(`${stack.apiUrl}/functions/v1/public-projects`, { method: 'POST',
    headers: { apikey: stack.anonKey, 'content-type': 'application/json' }, body: '{}' });
  assert.equal(response.status, 200);
  return (await response.json()).cards;
}
async function record(step, extra = {}) {
  rows.push({ step, needs: await needs(), ...extra });
}
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const page = await context.newPage();
  page.setDefaultTimeout(45_000);
  const shot = (name) => page.screenshot({ path: join(outDir, `${name}.png`) });
  await page.goto(`${input.baseUrl}/projects/${organizationId}`);
  await page.locator(id('header-sign-in')).first().click();
  await page.locator(id('signin-email')).fill(input.email);
  await page.locator(id('signin-password')).fill(input.password);
  await page.locator(id('signin-submit')).click();
  await page.waitForURL(`${input.baseUrl}/home?return=${encodeURIComponent(`/projects/${organizationId}?view=list`)}`);
  await page.locator(id('org-profile-form')).waitFor();
  await page.locator(id('org-mission')).fill('We pack food parcels for families every Friday.');
  await page.locator(id('org-country')).selectOption('Kenya');
  await page.locator(id('org-profile-save')).click();
  await page.waitForURL(`${input.baseUrl}/projects/${organizationId}?view=list`);
  await page.locator(id('nav-public-list')).waitFor();
  pass('sign-in on the list asks for the unfinished profile first, then returns to the list');
  await page.locator(id('nav-projects')).click();
  await page.locator(id('projects-empty')).waitFor();
  await shot('01-your-projects-empty');
  pass('signed in; Your projects is empty');

  await page.locator(id('projects-start-button')).click();
  await page.locator(id('project-title-input')).fill('Shift sign-up');
  await page.locator(id('draft-save-state')).filter({ hasText: 'Draft saved' }).waitFor();
  let state = await needs();
  assert.equal(state.length, 1);
  assert.equal(state[0].stage, 'draft');
  await record('draft saved');
  pass('typing saves one draft row');

  await page.locator(id('project-title-input')).fill('');
  await expectRows(0, 'clearing the form discards the draft');
  await record('draft discarded');

  const title = 'Weekly food parcels';
  await page.locator(id('project-title-input')).fill(title);
  await page.locator(id('problem-description-input')).fill('We pack 120 parcels on paper lists every Friday and lose track of who collected.');
  await page.locator(id('urgency-option')).filter({ hasText: 'Soon' }).click();
  await page.locator(id('draft-save-state')).filter({ hasText: 'Draft saved' }).waitFor();
  await shot('02-form-filled');
  await page.locator(id('intake-review-button')).click();
  await page.locator(id('public-card-preview')).waitFor();
  await shot('03-preview');
  await page.locator(id('intake-confirm-no-personal')).click();
  await page.locator(id('intake-submit-button')).click();
  await page.locator(id('intake-posted-banner')).waitFor();
  state = await needs();
  assert.equal(state[0].stage, 'discovery_in_progress');
  const audit = query(`select count(*)::int as n from public.audit_events where event_kind = 'need_intake_submitted' and detail->>'project_id' = '${state[0].id}'`);
  assert.equal(audit[0].n, 1);
  let listed = await cards();
  assert.equal(listed[0].title, title);
  await record('posted', { auditRows: audit[0].n, firstCard: listed[0] });
  pass('posting submits the need, writes one audit row and leads the public list');
  await page.locator(id('discovery-start')).filter({ hasText: `I have read your request about “${title}”` }).waitFor({ timeout: 180_000 });
  await shot('04-planning-chat-opened');
  pass('the planning chat opens with the AI greeting naming the request');

  await page.locator(id('nav-projects')).click();
  await page.locator(id('project-card')).filter({ hasText: title }).locator(id('project-edit-card')).click();
  await page.locator(id('project-title-input')).fill('Parcels, call 020 7946 0321');
  assert.equal(await page.locator(id('card-edit-save')).isDisabled(), true);
  await shot('05-edit-blocked-by-phone');
  pass('a phone number in the title blocks saving the card');
  const direct = await fetch(`${stack.apiUrl}/functions/v1/project-need`, { method: 'POST',
    headers: { apikey: stack.anonKey, Authorization: `Bearer ${await bearer()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ organizationId, action: 'save', projectId: state[0].id, patch: { title: 'Parcels, call 020 7946 0321' } }) });
  const directBody = await direct.json();
  assert.equal(direct.status, 400);
  assert.equal(directBody.kind, 'personal-details');
  await record('server refuses contact details on a public card', { status: direct.status, kind: directBody.kind });
  pass('the server refuses the same title with personal-details');

  const renamed = 'Food parcel tracking';
  await page.locator(id('project-title-input')).fill(renamed);
  await page.locator(id('card-edit-save')).click();
  await page.locator(id('home-notice')).waitFor();
  listed = await cards();
  assert.equal(listed.filter((card) => card.title === renamed).length, 1);
  await record('card edited', { firstCard: listed[0] });
  await shot('06-card-saved');
  pass('the edited title shows on the public list');

  await page.locator(id('project-card')).filter({ hasText: renamed }).locator(id('project-edit-card')).click();
  await page.locator(id('project-delete')).click();
  await page.locator(id('project-delete-confirm')).waitFor();
  await shot('07-delete-question');
  await page.locator(id('project-delete-yes')).click();
  await page.locator(id('home-notice')).waitFor();
  state = await needs();
  assert.equal(state[0].deleted, true);
  listed = await cards();
  assert.equal(listed.some((card) => card.id === state[0].id), false);
  const conversation = await fetch(`${stack.apiUrl}/functions/v1/discovery-conversation`, { method: 'POST',
    headers: { apikey: stack.anonKey, Authorization: `Bearer ${await bearer()}`, 'content-type': 'application/json' },
    body: JSON.stringify({ organizationId, projectId: state[0].id }) });
  await record('deleted', { publicCards: listed.length, conversationStatus: conversation.status });
  assert.equal(conversation.status, 404);
  await shot('08-after-delete');
  pass('delete hides the project, its card and its planning chat');

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: await context.storageState() });
  const phonePage = await phone.newPage();
  await phonePage.goto(`${input.baseUrl}/projects/${organizationId}`);
  await phonePage.locator(id('projects-start-button')).waitFor();
  await phonePage.screenshot({ path: join(outDir, '09-phone-your-projects.png') });
  await phonePage.locator(id('projects-start-button')).click();
  await phonePage.locator(id('project-title-input')).waitFor();
  await phonePage.screenshot({ path: join(outDir, '10-phone-form.png') });
  pass('phone layout renders on the real app');

  async function bearer() {
    const login = await fetch(`${stack.apiUrl}/auth/v1/token?grant_type=password`, { method: 'POST',
      headers: { apikey: stack.anonKey, 'content-type': 'application/json' }, body: JSON.stringify({ email: input.email, password: input.password }) });
    return (await login.json()).access_token;
  }
} finally {
  writeFileSync(join(outDir, 'rows.json'), JSON.stringify(rows, null, 2));
  await browser.close();
}
async function expectRows(count, name) {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if ((await needs()).length === count) return pass(name);
    await new Promise((resolveWait) => setTimeout(resolveWait, 300));
  }
  throw new Error(`${name}: expected ${count} rows`);
}
