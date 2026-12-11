import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomBytes } from 'node:crypto';
import { crc32, deflateSync } from 'node:zlib';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const { stack, organizationId, outDir, baseUrl } = input;
const query = (text) => JSON.parse(execFileSync('psql', [stack.dbUrl, '-At', '-v', 'ON_ERROR_STOP=1', '-c', `select coalesce(json_agg(q), '[]') from (${text}) q`], { encoding: 'utf8' }));
const browser = await chromium.launch({ headless: true });
const rows = [];
const pass = (name) => console.log(`PASS ${name}`);
const id = (testId) => `[data-testid="${testId}"]`;
const orgRow = () => query(`select name, mission, country, website, left(logo, 22) as logo_head,
  octet_length(decode(split_part(logo, ',', 2), 'base64')) as logo_bytes from public.organizations where id = '${organizationId}'::uuid`)[0];

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const check = Buffer.alloc(4);
  check.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, check]);
}

function largePng(width, height) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  const row = Buffer.alloc(1 + width * 3, 0x2a);
  row[0] = 0;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    pngChunk('IHDR', header),
    pngChunk('IDAT', deflateSync(Buffer.concat(Array.from({ length: height }, () => row)), { level: 0 })),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

async function bearer(email, password) {
  const login = await fetch(`${stack.apiUrl}/auth/v1/token?grant_type=password`, { method: 'POST',
    headers: { apikey: stack.anonKey, 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) });
  return (await login.json()).access_token;
}

async function signIn(page) {
  await page.goto(`${baseUrl}/sign-in`);
  await page.locator(id('signin-email')).fill(input.email);
  await page.locator(id('signin-password')).fill(input.password);
  await page.locator(id('signin-submit')).click();
  await page.waitForURL(`${baseUrl}/home`);
}

let page;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  page = await context.newPage();
  page.setDefaultTimeout(45_000);
  const shot = (name) => page.screenshot({ path: join(outDir, `${name}.png`) });
  const signupName = orgRow().name;

  await signIn(page);
  await page.locator(id('org-profile-form')).waitFor();
  assert.equal(await page.locator(id('org-name')).inputValue(), signupName);
  await shot('01-profile-form');
  pass('NGO sign-in lands on /home with the profile form, name prefilled from sign-up');

  await page.locator(id('org-country')).selectOption('Kenya');
  await page.locator(id('org-profile-save')).click();
  await page.locator(id('org-mission-error')).waitFor();
  assert.equal(orgRow().mission, null);
  await shot('02-empty-mission-refused');
  pass('saving with an empty mission is refused on screen and nothing is written');

  const mission = 'We cook and deliver hot meals to older neighbours who live alone.';
  await page.locator(id('org-mission')).fill(mission);
  await page.locator(id('org-logo-input')).setInputFiles({ name: 'big-logo.png', mimeType: 'image/png', buffer: largePng(1400, 700) });
  await page.locator(id('org-logo-remove')).waitFor();
  await page.locator(id('org-profile-save')).click();
  await page.locator(id('profile-saved-banner')).waitFor();
  await page.locator(id('home-heading')).waitFor();
  assert.match(await page.locator(id('org-vetting')).first().innerText(), /Not vetted yet/);
  await page.locator(id('projects-empty')).waitFor();
  const saved = orgRow();
  assert.equal(saved.mission, mission);
  assert.equal(saved.country, 'Kenya');
  assert.equal(saved.website, null);
  assert.ok(saved.logo_head.startsWith('data:image/'));
  assert.ok(saved.logo_bytes > 0 && saved.logo_bytes < 2 * 1024 * 1024);
  rows.push({ step: 'profile saved', organization: saved });
  await shot('03-your-projects-saved');
  pass(`profile saves: Your projects shows the saved banner, Not vetted yet and the empty state; row has mission, country Kenya, website null, logo ${saved.logo_head}... ${saved.logo_bytes} bytes`);

  await page.locator(id('projects-start-button')).first().click();
  await page.waitForURL(`${baseUrl}/projects/${organizationId}?view=form`);
  const title = 'Meal round sign-up';
  await page.locator(id('project-title-input')).fill(title);
  await page.locator(id('problem-description-input')).fill('Our volunteers sign up for meal rounds on a paper sheet and rounds go uncovered every week.');
  await page.locator(id('urgency-option')).filter({ hasText: 'Soon' }).click();
  await page.locator(id('draft-save-state')).filter({ hasText: 'Draft saved' }).waitFor();
  await shot('04-request-form');
  pass('Start a project opens /projects/<org>?view=form and the draft saves');
  await page.locator(id('intake-review-button')).click();
  await page.locator(id('public-card-preview')).waitFor();
  await page.locator(id('intake-confirm-no-personal')).click();
  await page.locator(id('intake-submit-button')).click();
  await page.locator(id('intake-posted-banner')).waitFor();
  const project = query(`select p.id, n.stage from public.projects p join public.need_intakes n on n.project_id = p.id
    where p.org_id = '${organizationId}'::uuid and p.deleted_at is null`);
  assert.equal(project.length, 1);
  assert.equal(project[0].stage, 'discovery_in_progress');
  const projectId = project[0].id;
  rows.push({ step: 'request posted', project: project[0] });
  await page.locator(id('discovery-start')).filter({ hasText: `I have read your request about “${title}”` }).waitFor({ timeout: 180_000 });
  pass('posting the request runs a real Discovery opening and its first AI message shows');

  await page.goto(`${baseUrl}/home`);
  const card = page.locator(id('project-card')).filter({ hasText: title });
  await card.waitFor();
  assert.match(await card.locator(id('project-stage')).innerText(), /Planning chat in progress/);
  await shot('05-home-discovery-card');
  pass('Your projects shows the project in the Discovery stage');

  await card.locator(id('project-continue-discovery')).click();
  await page.waitForURL(`${baseUrl}/discovery/${organizationId}/${projectId}`);
  await page.getByRole('article', { name: 'AI reply', exact: true }).first().waitFor({ timeout: 180_000 });
  await shot('06-planning-chat');
  pass('the project opens /discovery/<org>/<project> and the planning chat shows the first AI message');

  await page.goBack();
  await page.locator(id('home-heading')).waitFor();
  await page.waitForFunction((projectKey) => {
    const active = document.activeElement;
    return active?.getAttribute('data-testid') === 'project-continue-discovery'
      && active.closest(`[data-testkey="${projectKey}"]`) !== null;
  }, projectId);
  await shot('07-back-to-your-projects');
  pass('browser Back returns to Your projects with focus on the pressed button');

  const adminEmail = `verify-org-home-admin-${Date.now()}-${randomBytes(3).toString('hex')}@example.com`;
  const adminPassword = `Admin-${randomBytes(18).toString('base64url')}-Aa1!`;
  const created = await fetch(`${stack.apiUrl}/auth/v1/admin/users`, { method: 'POST',
    headers: { apikey: stack.serviceRoleKey, Authorization: `Bearer ${stack.serviceRoleKey}`, 'content-type': 'application/json' },
    body: JSON.stringify({ email: adminEmail, password: adminPassword, email_confirm: true }) });
  const adminId = (await created.json()).id;
  assert.ok(adminId);
  execFileSync('psql', [stack.dbUrl, '-v', 'ON_ERROR_STOP=1', '-c', `insert into public.accounts (id, account_type) values ('${adminId}'::uuid, 'platform_admin')`]);
  const vet = await fetch(`${stack.apiUrl}/functions/v1/set-organization-vetting`, { method: 'POST',
    headers: { apikey: stack.anonKey, Authorization: `Bearer ${await bearer(adminEmail, adminPassword)}`, 'content-type': 'application/json' },
    body: JSON.stringify({ organizationId, action: 'vet', organizationName: signupName,
      publicReferenceUrl: 'https://example.test/registry/org-home-drive', contactName: 'Dana Okonkwo',
      contactTitle: 'Executive Director', authorityAttestation: input.authorityStatement,
      evidenceType: 'public_registry', note: 'Vetted during the organisation home drive.' }) });
  assert.equal(vet.status, 200);
  const vetting = query(`select vetted, vetted_at is not null as has_time from public.org_vetting where org_id = '${organizationId}'::uuid`);
  rows.push({ step: 'vetted (operator platform admin: admin users API plus accounts insert)', vetting });
  await page.reload();
  await page.locator(id('home-heading')).waitFor();
  assert.match(await page.locator(id('org-vetting')).first().innerText(), /Vetted by ai4good/);
  await shot('08-vetted');
  pass('after a platform admin vets the organisation, a reload shows Vetted by ai4good');

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: await context.storageState() });
  const phonePage = await phone.newPage();
  await phonePage.goto(`${baseUrl}/home`);
  await phonePage.locator(id('home-heading')).waitFor();
  await phonePage.locator(id('project-card')).filter({ hasText: title }).waitFor();
  await phonePage.screenshot({ path: join(outDir, '09-phone-your-projects.png') });
  await phonePage.locator(id('org-details')).getByText('Organisation profile').click();
  await phonePage.locator(id('org-edit')).click();
  await phonePage.locator(id('org-profile-form')).waitFor();
  assert.equal(await phonePage.locator(id('org-mission')).inputValue(), mission);
  await phonePage.screenshot({ path: join(outDir, '09b-phone-profile-form.png') });
  await phonePage.goto(`${baseUrl}/discovery/${organizationId}/${projectId}`);
  await phonePage.getByRole('article', { name: 'AI reply', exact: true }).first().waitFor({ timeout: 180_000 });
  await phonePage.screenshot({ path: join(outDir, '09c-phone-planning-chat.png') });
  await phone.close();
  pass('phone layout renders Your projects, the profile edit form and the planning chat on the real app');

  await page.locator(id('account-button')).click();
  await page.locator(id('account-dialog')).waitFor();
  await shot('10-account-dialog');
  await page.locator(id('account-sign-out')).click();
  await page.locator(id('signed-out-sign-in')).waitFor();
  await shot('11-signed-out');
  await signIn(page);
  await page.locator(id('home-heading')).waitFor();
  await page.locator(id('project-card')).filter({ hasText: title }).waitFor();
  await shot('12-signed-in-again');
  pass('sign out from the Account dialog, then sign in again lands on /home Your projects');

  const final = orgRow();
  rows.push({ step: 'final', organization: final, project: query(`select p.id, n.stage from public.projects p join public.need_intakes n on n.project_id = p.id where p.org_id = '${organizationId}'::uuid`) });
} catch (error) {
  console.log(`FAIL at ${page?.url()}`);
  await page?.screenshot({ path: join(outDir, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  writeFileSync(join(outDir, 'rows.json'), JSON.stringify(rows, null, 2));
  await browser.close();
}
