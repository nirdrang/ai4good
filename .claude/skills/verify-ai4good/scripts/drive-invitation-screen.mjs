import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const { stack, baseUrl, outDir, matches, projects, volunteerId } = input;
const [startedMatch, declinedMatch, expiredMatch] = matches;
const query = (text) => JSON.parse(execFileSync('psql', [stack.dbUrl, '-At', '-v', 'ON_ERROR_STOP=1', '-c', `select coalesce(json_agg(q), '[]') from (${text}) q`], { encoding: 'utf8' }));
const browser = await chromium.launch({ headless: true });
const rows = [];
const pass = (name) => console.log(`PASS ${name}`);
const id = (testId) => `[data-testid="${testId}"]`;
const matchRow = (matchId) => query(`select state, answer_by is not null as has_answer_by, answered_at is not null as answered,
  decline_reason, decline_note from public.volunteer_matches where id = '${matchId}'::uuid`)[0];
const events = (matchId) => query(`select kind, reason, actor_id is null as no_actor, occurred_at from public.volunteer_match_events
  where match_id = '${matchId}'::uuid order by occurred_at, id`);
const termsAcks = () => query(`select text_version, signer_name from public.acknowledgments
  where account_id = '${volunteerId}'::uuid and kind = 'volunteer_terms' order by acknowledged_at`);
const listList = (locator) => locator.evaluateAll((nodes) => nodes.map((node) => node.textContent ?? ''));

async function bearer(account) {
  const login = await fetch(`${stack.apiUrl}/auth/v1/token?grant_type=password`, { method: 'POST',
    headers: { apikey: stack.anonKey, 'content-type': 'application/json' }, body: JSON.stringify(account) });
  return (await login.json()).access_token;
}

async function readInvitation(token, matchId) {
  const response = await fetch(`${stack.apiUrl}/functions/v1/volunteer-invitation`, { method: 'POST',
    headers: { apikey: stack.anonKey, Authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify({ matchId }) });
  return { status: response.status, body: await response.text() };
}

async function signIn(page, account, landing) {
  await page.goto(`${baseUrl}/sign-in`);
  await page.locator(id('signin-email')).fill(account.email);
  await page.locator(id('signin-password')).fill(account.password);
  await page.locator(id('signin-submit')).click();
  await landing(page);
}

async function openInvitation(page, matchId) {
  await page.goto(`${baseUrl}/invitations/${matchId}`);
  await page.locator(id('project-title')).waitFor();
}

let page;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const shot = (name) => page.screenshot({ path: join(outDir, `${name}.png`) });

  await signIn(page, input.volunteer, (p) => p.locator(id('signed-in-home')).waitFor());
  await openInvitation(page, startedMatch);
  assert.equal(await page.locator(id('project-title')).innerText(), 'Volunteer scheduling');
  const sections = await listList(page.locator(id('brief-section')));
  assert.ok(sections.some((text) => text.includes('We coordinate 45 volunteers across three kitchens')));
  assert.ok(sections.some((text) => text.includes('Every kitchen shift has enough cooks')));
  assert.equal(await page.locator(id('brief-open-question')).count(), 1);
  await page.locator(id('brief-files-locked')).waitFor();
  assert.match(await page.locator(id('brief-files-locked')).innerText(), /2 reference files/);
  assert.equal(await page.locator(id('reference-file-list')).count(), 0);
  assert.match(await page.locator(id('project-tier')).innerText(), /Small tool/);
  assert.match(await page.locator(id('ngo-name')).innerText(), /Northside Community Kitchen/);
  assert.match(await page.locator(id('ngo-name')).locator('..').innerText(), /United Kingdom/);
  await shot('01-desktop-invited');
  pass(`desktop: the invitation names Northside Community Kitchen in United Kingdom, shows the confirmed brief (${sections.length} sections, 1 open question) and the files stay locked`);

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, storageState: await context.storageState() });
  const phonePage = await phone.newPage();
  phonePage.setDefaultTimeout(30_000);
  await openInvitation(phonePage, startedMatch);
  await phonePage.locator(id('brief-files-locked')).waitFor();
  assert.equal(await phonePage.locator(id('reference-file-list')).count(), 0);
  await phonePage.screenshot({ path: join(outDir, '02-phone-invited.png'), fullPage: true });
  pass('phone: the same invitation renders with the brief and the files locked');

  await page.locator(id('consent-accept-button')).first().click();
  await page.locator(id('terms-dialog')).waitFor();
  assert.ok(await page.locator(id('terms-point')).count() >= 1);
  await shot('03-terms-dialog');
  await page.locator(id('terms-agree-checkbox')).click();
  await page.locator(id('terms-submit-button')).click();
  await page.locator(id('consent-confirmed')).waitFor();
  await page.locator(id('reference-file-list')).waitFor();
  const files = await listList(page.locator(id('reference-file-item')));
  assert.equal(files.length, 2);
  assert.ok(files[0].includes('Current paper rota.jpg'));
  assert.equal(await page.locator(id('brief-files-locked')).count(), 0);
  const accepted = { match: matchRow(startedMatch), termsAcknowledgments: termsAcks(), events: events(startedMatch),
    assigned: query(`select assigned_volunteer_id = '${volunteerId}'::uuid as seated from public.projects where id = '${projects[0]}'::uuid`)[0] };
  assert.equal(accepted.match.state, 'consented');
  assert.deepEqual(accepted.termsAcknowledgments.map((row) => row.text_version), ['1']);
  assert.deepEqual(accepted.events.map((row) => row.kind), ['invited', 'consented']);
  assert.equal(accepted.assigned.seated, true);
  rows.push({ step: 'accepted through the terms dialog', ...accepted });
  await shot('04-desktop-started');
  pass('accept through the terms dialog: the started view lists 2 reference files; row consented, terms version 1 acknowledged, project seated, events invited then consented');

  await phonePage.reload();
  await phonePage.locator(id('reference-file-list')).waitFor();
  await phonePage.screenshot({ path: join(outDir, '05-phone-started.png'), fullPage: true });
  pass('phone: the started view shows the reference files after a reload');

  await openInvitation(page, declinedMatch);
  await page.locator(id('brief-files-locked')).waitFor();
  await page.locator(id('consent-decline-button')).first().click();
  await page.locator(id('decline-dialog')).waitFor();
  await page.locator(`${id('decline-reason')}[data-testkey="skills"]`).click();
  const note = 'I have not worked with stock lists before.';
  await page.locator(id('decline-note')).fill(note);
  await shot('06-decline-dialog');
  await page.locator(id('decline-submit-button')).click();
  await page.locator(id('invitation-declined')).waitFor();
  assert.match(await page.locator(id('declined-note')).innerText(), /stock lists/);
  const declined = { match: matchRow(declinedMatch), events: events(declinedMatch) };
  assert.equal(declined.match.state, 'declined');
  assert.equal(declined.match.decline_reason, 'skills');
  assert.equal(declined.match.decline_note, note);
  assert.deepEqual(declined.events.map((row) => row.kind), ['invited', 'declined']);
  rows.push({ step: 'declined with a reason and a note', ...declined });
  await shot('07-desktop-declined');
  pass('decline with reason skills and a note: the declined view shows; row declined with that reason and note, event declined');

  await phonePage.goto(`${baseUrl}/invitations/${declinedMatch}`);
  await phonePage.locator(id('invitation-declined')).waitFor();
  await phonePage.screenshot({ path: join(outDir, '08-phone-declined.png'), fullPage: true });
  pass('phone: the declined view renders');

  const beforeExpiry = matchRow(expiredMatch);
  rows.push({ step: 'third match before it is opened (operator set answer_by one minute ago)', match: beforeExpiry, events: events(expiredMatch) });
  await page.goto(`${baseUrl}/invitations/${expiredMatch}`);
  await page.locator(id('invitation-expired')).waitFor();
  assert.equal(await page.locator(id('consent-accept-button')).count(), 0);
  const expired = { match: matchRow(expiredMatch), events: events(expiredMatch) };
  assert.equal(expired.match.state, 'expired');
  assert.deepEqual(expired.events.map((row) => row.kind).sort(), ['expired', 'invited']);
  const expiredEvent = expired.events.find((row) => row.kind === 'expired');
  assert.match(expiredEvent.reason, /^no answer by \d{4}-\d{2}-\d{2}$/);
  assert.equal(expiredEvent.no_actor, true);
  rows.push({ step: 'expired after the answer-by passed', ...expired });
  await shot('09-desktop-expired');
  pass(`expired: the expired view shows with no accept button; row expired, event expired with reason "${expiredEvent.reason}" and no actor`);

  await phonePage.goto(`${baseUrl}/invitations/${expiredMatch}`);
  await phonePage.locator(id('invitation-expired')).waitFor();
  await phonePage.screenshot({ path: join(outDir, '10-phone-expired.png'), fullPage: true });
  await phone.close();
  pass('phone: the expired view renders');

  const ngoToken = await bearer(input.ngo);
  const foreign = await readInvitation(ngoToken, startedMatch);
  const missing = await readInvitation(ngoToken, '00000000-0000-4000-8000-000000000000');
  assert.equal(foreign.status, 404);
  assert.equal(foreign.body, missing.body);
  assert.match(foreign.body, /"kind":"no-such-match"/);
  const own = await readInvitation(await bearer(input.volunteer), startedMatch);
  assert.equal(own.status, 200);
  rows.push({ step: 'another account reads the invitation', ngoAdminOnStartedMatch: foreign, ngoAdminOnUnknownMatch: missing, volunteerOwnStatus: own.status });
  const other = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const otherPage = await other.newPage();
  otherPage.setDefaultTimeout(30_000);
  await signIn(otherPage, input.ngo, (p) => p.waitForURL(`${baseUrl}/home`));
  await otherPage.goto(`${baseUrl}/invitations/${startedMatch}`);
  await otherPage.getByText('Your invitation could not be loaded').waitFor();
  assert.equal(await otherPage.locator(id('project-title')).count(), 0);
  await otherPage.screenshot({ path: join(outDir, '11-other-account-not-found.png') });
  await other.close();
  pass('another account (the project NGO admin) gets 404 no-such-match, byte-identical to an unknown match id, and the screen shows no invitation');

  rows.push({ step: 'final', matches: matches.map((matchId) => ({ matchId, ...matchRow(matchId), events: events(matchId) })), termsAcknowledgments: termsAcks() });
} catch (error) {
  console.log(`FAIL at ${page?.url()}`);
  await page?.screenshot({ path: join(outDir, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  writeFileSync(join(outDir, 'rows.json'), JSON.stringify(rows, null, 2));
  await browser.close();
}
