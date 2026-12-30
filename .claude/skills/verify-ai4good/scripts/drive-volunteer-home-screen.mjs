import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';

const input = JSON.parse(readFileSync(0, 'utf8'));
const { stack, baseUrl, outDir, matchId, projects, volunteerId, organizationId } = input;
const [project, laterProject] = projects;
const query = (text) => JSON.parse(execFileSync('psql', [stack.dbUrl, '-At', '-v', 'ON_ERROR_STOP=1', '-c', `select coalesce(json_agg(q), '[]') from (${text}) q`], { encoding: 'utf8' }));
const run = (text) => execFileSync('psql', [stack.dbUrl, '-At', '-v', 'ON_ERROR_STOP=1', '-c', text], { encoding: 'utf8' });
const browser = await chromium.launch({ headless: true });
const rows = [];
const pass = (name) => console.log(`PASS ${name}`);
const id = (testId) => `[data-testid="${testId}"]`;
const KIRITIMATI = 'Pacific/Kiritimati';

async function bearer(account) {
  const login = await fetch(`${stack.apiUrl}/auth/v1/token?grant_type=password`, { method: 'POST',
    headers: { apikey: stack.anonKey, 'content-type': 'application/json' }, body: JSON.stringify(account) });
  return (await login.json()).access_token;
}

async function call(name, token, body) {
  const headers = { apikey: stack.anonKey, 'content-type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  const response = await fetch(`${stack.apiUrl}/functions/v1/${name}`, { method: 'POST', headers, body: JSON.stringify(body) });
  return { status: response.status, body: await response.json().catch(() => null) };
}

const text = (page, testId) => page.locator(id(testId)).innerText();

let page;
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const shot = (name) => page.screenshot({ path: join(outDir, `${name}.png`), fullPage: true });

  await page.goto(`${baseUrl}/sign-in`);
  await page.locator(id('signin-email')).fill(input.volunteer.email);
  await page.locator(id('signin-password')).fill(input.volunteer.password);
  await page.locator(id('signin-submit')).click();
  await page.waitForURL(`${baseUrl}/volunteer`);
  await page.locator(id('invitation-card')).waitFor();
  const card = await text(page, 'invitation-card');
  assert.ok(card.includes('Volunteer scheduling'));
  assert.ok(card.includes('Northside Community Kitchen'));
  assert.match(await text(page, 'invitation-answer-by'), /^Read the brief and answer by \d{1,2} \w+ \d{4} \(7 days left\)\.$/);
  assert.match(await text(page, 'invitation-cutoff'), /^Answer by 23:59 your time on \d{1,2} \w+\./);
  assert.equal(await page.locator(id('project-card')).count(), 0);
  await shot('01-desktop-invited');
  pass('a volunteer who signs in lands on /volunteer: the invitation card names the project and the NGO, answer by in 7 days, no project yet');

  const ngoToken = await bearer(input.ngo);
  const volunteerToken = await bearer(input.volunteer);
  const reads = {
    noBearer: await call('volunteer-home', null, {}),
    ngoAdmin: await call('volunteer-home', ngoToken, {}),
    volunteer: await call('volunteer-home', volunteerToken, {}),
  };
  assert.equal(reads.noBearer.status, 401);
  assert.equal(reads.ngoAdmin.status, 403);
  assert.equal(reads.ngoAdmin.body.kind, 'not-a-volunteer');
  assert.equal(reads.volunteer.status, 200);
  assert.equal(reads.volunteer.body.invitation.matchId, matchId);
  assert.equal(reads.volunteer.body.project, null);
  rows.push({ step: 'volunteer-home over HTTP', noBearer: reads.noBearer.status, ngoAdmin: reads.ngoAdmin, volunteer: { status: reads.volunteer.status, invitation: reads.volunteer.body.invitation } });
  pass('volunteer-home: 401 with no bearer, 403 not-a-volunteer for the NGO admin, 200 with the invitation for the volunteer');

  await page.locator(id('invitation-open')).click();
  await page.waitForURL(`${baseUrl}/invitations/${matchId}`);
  await page.locator(id('consent-accept-button')).first().click();
  await page.locator(id('terms-agree-checkbox')).click();
  await page.locator(id('terms-submit-button')).click();
  await page.locator(id('consent-confirmed')).waitFor();
  await page.goBack();
  await page.waitForURL(`${baseUrl}/volunteer`);
  await page.locator(id('project-card')).waitFor();
  assert.match(await text(page, 'home-banner'), /^You accepted\. Volunteer scheduling is your project now/);
  assert.equal(await page.locator(id('invitation-card')).count(), 0);
  assert.equal(await page.getAttribute(id('project-stage-prd'), 'aria-current'), 'step');
  assert.match(await text(page, 'project-repo-pending'), /the repository is created when you first open the PRD workspace/);
  assert.equal(await page.getAttribute(id('project-open-design'), 'aria-disabled'), 'true');
  rows.push({ step: 'accepted on the invitation page', match: query(`select state from public.volunteer_matches where id = '${matchId}'::uuid`)[0],
    seated: query(`select assigned_volunteer_id = '${volunteerId}'::uuid as seated from public.projects where id = '${project}'::uuid`)[0] });
  await shot('02-desktop-accepted');
  pass('Read and answer opens /invitations/<match>; accepting there and going Back shows the project at the PRD step, "You accepted.", UI Design locked');

  run(`insert into public.prd_records (project_id, discovery_revision, state, current_revision, snapshot_sequence, repo_name, repo_url)
      values ('${project}'::uuid, 1, 'open', 1, 0, 'northside-volunteer-scheduling', 'https://github.com/ai4good-projects/northside-volunteer-scheduling')`);
  run(`with section as (insert into public.prd_sections (project_id, stable_key, title, ordinal, required, state, file_path)
        values ('${project}'::uuid, 'shifts', 'Shifts', 1, true, 'open', 'shifts.md') returning id),
      chat as (insert into public.prd_chats (project_id, kind) values ('${project}'::uuid, 'main') returning id),
      asked as (insert into public.prd_messages (project_id, chat_id, ordinal, actor_kind, actor_name, parts, created_at)
        select '${project}'::uuid, chat.id, n, 'ai', 'ai4good AI', jsonb_build_array(jsonb_build_object('type', 'text', 'text', 'Question ' || n)),
          timestamptz '2026-12-09 12:00Z' + (n - 1) * interval '1 day'
        from chat, generate_series(1, 4) n returning id, ordinal)
    insert into public.prd_questions (project_id, section_id, audience, status, body, why_now, options, blocking, intro_message)
    select '${project}'::uuid, section.id, 'ngo', case when asked.ordinal <= 2 then 'complete' else 'posted' end,
      case asked.ordinal when 1 then 'How many cooks come on a weekday?' when 2 then 'Who sends the reminders today?'
        when 3 then 'Who approves a shift swap?' else 'Do volunteers sign up for whole evenings?' end,
      'The volunteer needs it to write the topic.', array['Yes', 'No'], false, asked.id
    from section, asked`);
  run(`insert into public.prd_answers (project_id, question_id, version, body, message_id)
      select q.project_id, q.id, 1, 'Answered by the kitchen.', q.intro_message from public.prd_questions q
      where q.project_id = '${project}'::uuid and q.status = 'complete'`);
  rows.push({ step: 'operator: PRD record with its repository, one section, four NGO questions (two answered)',
    why: 'prd-open creates the repository through a GitHub App, which the local stack does not have; the questions come from PRD chat turns that need a model key.' });
  await page.reload();
  await page.locator(id('project-repo-link')).waitFor();
  assert.equal(await page.getAttribute(id('project-repo-link'), 'href'), 'https://github.com/ai4good-projects/northside-volunteer-scheduling');
  assert.equal(await text(page, 'project-ngo-questions-summary'), '2 new answers you have not read · 2 questions still waiting for the NGO. 2 of 4 answered.');
  assert.match(await text(page, 'project-ngo-question-waiting'), /^Waiting since 11 December:/);
  assert.equal(await text(page, 'project-unread-badge'), '2 unread answers');
  await shot('03-desktop-questions');
  pass('with the PRD open: the repository link, "2 new answers you have not read · 2 questions still waiting", the oldest waiting question and the unread badge');

  const questionIds = query(`select id from public.prd_questions where project_id = '${project}'::uuid and status = 'complete'`).map((row) => row.id);
  const marks = {
    ngoAdmin: await call('prd-answers-read', ngoToken, { projectId: project, questionIds }),
    volunteer: await call('prd-answers-read', volunteerToken, { projectId: project, questionIds }),
    again: await call('prd-answers-read', volunteerToken, { projectId: project, questionIds }),
  };
  assert.equal(marks.ngoAdmin.status, 403);
  assert.equal(marks.ngoAdmin.body.kind, 'refused');
  assert.deepEqual(marks.volunteer, { status: 200, body: { ok: true, read: 2 } });
  assert.deepEqual(marks.again, { status: 200, body: { ok: true, read: 0 } });
  const readAt = query(`select count(*) filter (where read_at is not null) as read, count(*) as total from public.prd_answers where project_id = '${project}'::uuid`)[0];
  assert.deepEqual(readAt, { read: 2, total: 2 });
  await page.reload();
  await page.locator(id('project-card')).waitFor();
  assert.equal(await text(page, 'project-ngo-questions-summary'), 'No unread answers · 2 questions still waiting for the NGO. 2 of 4 answered.');
  assert.equal(await page.locator(id('project-unread-badge')).count(), 0);
  rows.push({ step: 'prd-answers-read', ...marks, readAt });
  await shot('04-desktop-answers-read');
  pass('prd-answers-read: 403 refused for the NGO admin, 200 read 2 then read 0 for the volunteer; both answers carry read_at and the home shows no unread answers');

  await page.locator(id('profile-edit')).click();
  await page.locator(id('profile-form')).waitFor();
  await page.locator(id('profile-form-skill-input')).fill('TypeScript');
  await page.locator(id('profile-form-skill-add')).click();
  await page.locator(id('profile-form-hours')).fill('10');
  await page.locator(id('profile-form-bio')).fill('I build booking tools for kitchens.');
  await shot('05-desktop-editor');
  await page.locator(id('profile-form-save')).click();
  await page.locator(id('home-banner')).getByText('Your profile is saved.').waitFor();
  assert.equal(await text(page, 'profile-hours'), '10 hours a week');
  const profile = query(`select availability_hours_per_week as hours, bio, skills, time_zone from public.volunteer_profiles where account_id = '${volunteerId}'::uuid`)[0];
  assert.equal(profile.hours, 10);
  assert.equal(profile.bio, 'I build booking tools for kitchens.');
  assert.deepEqual(profile.skills, ['TypeScript']);
  rows.push({ step: 'profile saved through set-volunteer-profile', profile });
  await shot('06-desktop-saved');
  pass('the profile editor saves a skill, hours 10 and the bio: the home says "Your profile is saved." and the row holds all three');

  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: KIRITIMATI, storageState: await context.storageState() });
  const phonePage = await phone.newPage();
  phonePage.setDefaultTimeout(30_000);
  await phonePage.goto(`${baseUrl}/volunteer`);
  await phonePage.locator(id('project-card')).waitFor();
  await phonePage.screenshot({ path: join(outDir, '07-phone-home.png'), fullPage: true });
  const zone = query(`select time_zone from public.volunteer_profiles where account_id = '${volunteerId}'::uuid`)[0].time_zone;
  assert.equal(zone, KIRITIMATI);
  pass(`phone in ${KIRITIMATI}: the home renders and the volunteer's time zone is stored as ${zone}`);

  const later = await call('match-volunteer', await bearer(input.admin), { projectId: laterProject, volunteerId, reason: 'second pilot match' });
  assert.equal(later.status, 200);
  const laterMatch = later.body.matchId;
  const local = query(`select to_char(answer_by at time zone '${KIRITIMATI}', 'YYYY-MM-DD HH24:MI:SS') as local_answer_by from public.volunteer_matches where id = '${laterMatch}'::uuid`)[0];
  assert.match(local.local_answer_by, / 23:59:59$/);
  await phonePage.reload();
  await phonePage.locator(id('invitation-card')).waitFor();
  const shown = await phonePage.locator(id('invitation-answer-by')).innerText();
  await phonePage.screenshot({ path: join(outDir, '08-phone-second-invitation.png'), fullPage: true });
  run(`update public.volunteer_matches set created_at = now() - interval '7 days 1 minute', answer_by = now() - interval '1 minute', answer_by_date = ((now() - interval '1 minute') at time zone '${KIRITIMATI}')::date where id = '${laterMatch}'::uuid`);
  const expiredHome = await call('volunteer-home', volunteerToken, {});
  assert.equal(expiredHome.body.invitation, null);
  const event = query(`select e.reason, to_char(m.answer_by at time zone '${KIRITIMATI}', 'YYYY-MM-DD') as local_day,
      to_char(m.answer_by at time zone 'UTC', 'YYYY-MM-DD') as utc_day
    from public.volunteer_match_events e join public.volunteer_matches m on m.id = e.match_id
    where e.match_id = '${laterMatch}'::uuid and e.kind = 'expired'`)[0];
  assert.equal(event.reason, `no answer by ${event.local_day}`);
  rows.push({ step: 'second match in the volunteer time zone, then expired', laterMatch, local, shown, event });
  await phone.close();
  pass(`a match made after the zone is stored ends at ${local.local_answer_by} ${KIRITIMATI}; after expiry the home drops it and the match log says "${event.reason}" (UTC day ${event.utc_day})`);
} catch (error) {
  console.log(`FAIL at ${page?.url()}`);
  await page?.screenshot({ path: join(outDir, 'failure.png') }).catch(() => {});
  throw error;
} finally {
  writeFileSync(join(outDir, 'rows.json'), JSON.stringify({ organizationId, matchId, projects, rows }, null, 2));
  await browser.close();
}
