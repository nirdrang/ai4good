import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

const input = JSON.parse(readFileSync(0, 'utf8'));
const { stack, organizationId, projectId, viewport } = input;
const scope = { organizationId, projectId };
const NOT_SURE = "I'm not sure yet. Keep it open.";
const browser = await chromium.launch({ headless: true });
const calls = [];
let count = 0;
let page = null;
const pass = (name) => { count++; console.log(`PASS ${viewport}: ${name}`); };
const settled = (topic) => topic.state.kind === 'agreed' && topic.needsReview !== true;
const missingKey = (state) => state.brief.topics.filter((topic) => topic.key && !settled(topic));
const topicOf = (state, id) => state.brief.topics.find((topic) => topic.id === id);
try {
  const context = await browser.newContext({ viewport: viewport === 'phone' ? { width: 390, height: 844 } : { width: 1440, height: 1000 } });
  page = await context.newPage();
  page.setDefaultTimeout(45_000);
  const sessions = {
    ngo: { email: input.email, password: input.password, bearer: input.bearer },
    admin: { email: input.admin.email, password: input.admin.password, bearer: null },
  };
  async function bearerOf(who) {
    const session = sessions[who];
    const claims = session.bearer ? JSON.parse(Buffer.from(session.bearer.split('.')[1], 'base64url').toString()) : { exp: 0 };
    if (claims.exp * 1000 < Date.now() + 10_000) {
      const login = await fetch(`${stack.apiUrl}/auth/v1/token?grant_type=password`, { method: 'POST',
        headers: { apikey: stack.anonKey, 'content-type': 'application/json' }, body: JSON.stringify({ email: session.email, password: session.password }) });
      session.bearer = (await login.json()).access_token;
      assert.ok(session.bearer);
    }
    return session.bearer;
  }
  async function post(name, body, who = 'ngo') {
    const response = await fetch(`${stack.apiUrl}/functions/v1/${name}`, { method: 'POST',
      headers: { apikey: stack.anonKey, Authorization: `Bearer ${await bearerOf(who)}`, 'content-type': 'application/json' }, body: JSON.stringify(body) });
    const answer = { status: response.status, body: await response.json() };
    if (name !== 'discovery-conversation') calls.push({ caller: who, name, request: body, status: answer.status, response: answer.body });
    return answer;
  }
  async function read() {
    const answer = await post('discovery-conversation', { projectId });
    assert.equal(answer.status, 200);
    assert.ok(answer.body.state);
    return answer.body.state;
  }
  async function until(name, check) {
    const deadline = Date.now() + 240_000;
    while (Date.now() < deadline) {
      const value = await check();
      if (value) return value;
      await new Promise((resolveWait) => setTimeout(resolveWait, 500));
    }
    throw new Error(`${name} did not finish.`);
  }
  async function refused(name, body, kind, status) {
    const answer = await post(name, body);
    if (status === null) assert.ok(answer.status >= 400, `${kind}: status ${answer.status}`);
    else assert.equal(answer.status, status, `${kind}: status ${answer.status} ${JSON.stringify(answer.body)}`);
    assert.equal(answer.body.kind, kind);
    pass(`refusal ${kind} from ${name}${body.action ? ` ${body.action}` : ''}`);
  }
  const log = page.getByRole('log', { name: 'NGO and AI conversation', exact: true });
  const replies = page.getByRole('article', { name: 'AI reply', exact: true });
  const review = page.getByRole('main', { name: 'Review before you finish', exact: true });
  async function openReview() {
    await page.getByRole('region', { name: 'Planning chat progress', exact: true })
      .getByRole('button', { name: viewport === 'phone' ? 'Review' : 'Finish chat', exact: true }).click();
    await review.waitFor({ timeout: 240_000 });
  }
  async function answerInChat(question, choice) {
    const group = log.getByRole('group', { name: question.text, exact: true });
    const before = await replies.count();
    await group.getByRole('button', { name: choice, exact: true }).click();
    await page.getByRole('button', { name: 'Send', exact: true }).click();
    await until('the AI reply', async () => (await replies.count()) > before);
  }

  await page.goto(`${input.baseUrl}/discovery/${organizationId}/${projectId}`);
  await page.getByTestId('signin-email').fill(input.email);
  await page.getByTestId('signin-password').fill(input.password);
  await page.getByTestId('signin-submit').click();
  await page.waitForURL(`${input.baseUrl}/discovery/${organizationId}/${projectId}`);
  pass('the signed-out chat opened the real sign-in screen and sign-in returned to the chat');
  await replies.first().waitFor({ timeout: 180_000 });
  const first = await until('opening brief', async () => { const state = await read(); return state.brief ? state : null; });
  assert.equal(first.usage.dailyLeft, first.usage.dailyGrant);
  assert.equal(typeof first.usage.spentTodayMicros, 'number');
  assert.equal(typeof first.usage.reservedMicros, 'number');
  pass('signed in and the first reply is free; usage carries the fuel hold and the fuel spent today');
  const intake = first.transcript[0];
  assert.equal(intake?.role, 'user');
  assert.match(intake.parts[0].text, /^From your request\n\nWe coordinate 45 volunteers/);
  await log.getByText(/^From your request/).first().waitFor();
  pass('the transcript starts with the request line "From your request"');

  const question = first.brief.questions[0];
  assert.ok(question);
  const answer = question.options.find((option) => option.id === question.suggestedId);
  await answerInChat(question, `${answer.label} Suggested`);
  const saved = await until('answered question saving', async () => {
    const state = await read();
    return state.brief.revision > first.brief.revision && settled(topicOf(state, question.topicId)) ? state : null;
  });
  assert.equal(saved.usage.dailyLeft, first.usage.dailyLeft - 1);
  pass('answer saved, brief revision rose and one free reply was used');

  const askable = saved.brief.questions.filter((item) => !settled(topicOf(saved, item.topicId)));
  const kept = askable.find((item) => topicOf(saved, item.topicId).key) ?? askable[0];
  assert.ok(kept, 'no open question to keep open');
  await answerInChat(kept, NOT_SURE);
  const keptOpen = await until('kept-open reply', async () => {
    const state = await read();
    return state.brief.revision > saved.brief.revision && topicOf(state, kept.topicId).state.kind === 'not-sure' ? state : null;
  });
  assert.equal(keptOpen.usage.dailyLeft, saved.usage.dailyLeft);
  assert.equal(keptOpen.usage.spentTodayMicros, saved.usage.spentTodayMicros);
  await log.getByText('Kept open · no charge', { exact: true }).first().waitFor();
  pass(`kept "${topicOf(keptOpen, kept.topicId).title}" open: daily replies unchanged at ${keptOpen.usage.dailyLeft}, topic not sure, receipt shown`);

  const phone = viewport === 'phone';
  const filesPage = page.getByRole('dialog', { name: 'Your files', exact: true });
  if (phone) {
    await page.getByRole('button', { name: 'Your files', exact: true }).click();
    await filesPage.getByText('Use sample or redacted data, not real records. ai4good and your volunteer will see it.', { exact: true }).waitFor();
  } else {
    await page.getByRole('button', { name: 'Add a file', exact: true }).click();
  }
  await page.locator('input[type=file]').setInputFiles({ name: 'sample-rota.pdf', mimeType: 'application/pdf', buffer: Buffer.from(input.rotaPdf, 'base64') });
  const agree = page.getByRole('checkbox', { name: 'I understand and agree for our NGO.', exact: true });
  await agree.or(page.getByRole('listitem', { name: 'sample-rota.pdf', exact: true })).first().waitFor();
  if (await agree.count() > 0) {
    await agree.click();
    await page.getByRole('button', { name: 'Add this file', exact: true }).click();
    pass('the brief holds sensitive data, so the file waited for the sample-data agreement');
  }
  const withFile = await until('file read', async () => {
    const state = await read();
    const file = state.files.find((file) => file.name === 'sample-rota.pdf');
    if (file?.status?.kind === 'failed') throw new Error(file.status.reason);
    return file?.status?.kind === 'ready' ? state : null;
  });
  assert.deepEqual(withFile.usage, keptOpen.usage);
  assert.ok(withFile.files.find((file) => file.name === 'sample-rota.pdf').tookFromIt);
  pass('file reached read with facts and unchanged usage');
  if (phone) {
    await filesPage.getByRole('listitem', { name: 'sample-rota.pdf', exact: true }).getByText(/^Ready · /).waitFor();
    await page.screenshot({ path: join(input.outDir, `${viewport}-your-files.png`) });
    await filesPage.getByRole('button', { name: 'Back to chat', exact: true }).click();
    await filesPage.waitFor({ state: 'hidden' });
    pass('the Your files page stayed open, showed the file as Ready, and went back to the chat');
  }

  const report = log.getByRole('article', { name: 'What the AI took from sample-rota.pdf', exact: true });
  await report.getByText('I finished reading sample-rota.pdf. Here is what I took from it:', { exact: true }).waitFor();
  await report.getByText('Anything to add or correct?', { exact: false }).waitFor();
  await report.scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(input.outDir, `${viewport}-file-message.png`) });
  pass('the chat says what the AI took from the file and invites a correction');
  await report.getByRole('button', { name: 'Add or correct what the AI took from sample-rota.pdf', exact: true }).click();
  await page.getByText('About: sample-rota.pdf', { exact: true }).waitFor();
  await page.getByRole('textbox', { name: 'Your message', exact: true }).fill('The number of volunteers is wrong. The right number is 52, not 45.');
  await page.getByRole('button', { name: 'Send', exact: true }).click();
  const corrected = await until('corrected digest', async () => {
    const state = await read();
    const took = state.files.find((file) => file.name === 'sample-rota.pdf').tookFromIt;
    return /\b52\b/.test(JSON.stringify(took)) ? state : null;
  });
  assert.doesNotMatch(JSON.stringify(corrected.files.find((file) => file.name === 'sample-rota.pdf').tookFromIt), /\b45\b/);
  assert.equal(corrected.usage.dailyLeft, withFile.usage.dailyLeft - 1);
  await log.getByText('I corrected what I took from sample-rota.pdf:', { exact: true }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: join(input.outDir, `${viewport}-file-corrected.png`) });
  pass('the correction changed the file facts, the reply lists it, and it used one free reply');

  await page.reload();
  await openReview();
  pass('review page opened');
  let state = await read();
  assert.ok(missingKey(state).length > 0, 'every key topic was already agreed when the review opened');
  await review.getByText('Needed to finish', { exact: true }).first().waitFor();
  pass(`review shows ${missingKey(state).map((topic) => topic.title).join(', ')} as Needed to finish`);
  await refused('discovery-brief', { ...scope, action: 'finish', revision: state.brief.revision, acks: { reviewed: true, openGaps: true, data: true } }, 'key-topics-open', 409);
  await refused('discovery-brief', { ...scope, action: 'publish', revision: state.brief.revision }, 'not-confirmed', 409);
  await refused('discovery-brief', { ...scope, action: 'undo', topicId: missingKey(state)[0].id, revision: state.brief.revision }, 'no-suggestion', 409);

  let undone = false;
  let chatAnswers = 0;
  for (let round = 0; round < 8 && missingKey(state).length > 0; round++) {
    const topic = missingKey(state)[0];
    await review.getByText(`Revision ${state.brief.revision}`, { exact: true }).first().waitFor();
    const item = review.getByRole('listitem', { name: topic.title, exact: true });
    await item.waitFor();
    const use = item.getByRole('button', { name: 'Use the suggestion', exact: true });
    if (await use.count() > 0) {
      await use.click();
      const accepted = await until(`suggestion for ${topic.title}`, async () => {
        const next = await read();
        const now = topicOf(next, topic.id);
        return now.state.kind === 'agreed' && now.state.source.kind === 'accepted-suggestion' ? next : null;
      });
      pass(`Use the suggestion agreed ${topic.title}`);
      if (!undone) {
        await refused('discovery-brief', { ...scope, action: 'undo', topicId: topic.id, revision: accepted.brief.revision - 1 }, 'stale-revision', 409);
        await review.getByRole('button', { name: 'Undo', exact: true }).click();
        state = await until('undo', async () => {
          const next = await read();
          return next.brief.revision > accepted.brief.revision && !settled(topicOf(next, topic.id)) ? next : null;
        });
        assert.deepEqual(topicOf(state, topic.id).state, topic.state);
        assert.deepEqual(state.usage, accepted.usage);
        pass(`Undo returned ${topic.title} to ${topic.state.kind} at revision ${state.brief.revision}, no charge`);
        undone = true;
        continue;
      }
      state = accepted;
      continue;
    }
    await item.getByRole('button', { name: 'Answer in the chat', exact: true }).click();
    const asked = await until(`question for ${topic.title}`, async () => {
      const next = await read();
      return next.brief.questions.find((entry) => entry.topicId === topic.id) ? next : null;
    });
    const ask = asked.brief.questions.find((entry) => entry.topicId === topic.id);
    await answerInChat(ask, `${ask.options.find((option) => option.id === ask.suggestedId).label} Suggested`);
    state = await until(`chat answer for ${topic.title}`, async () => {
      const next = await read();
      return settled(topicOf(next, topic.id)) ? next : null;
    });
    chatAnswers++;
    pass(`answered ${topic.title} in the chat`);
    await openReview();
  }
  assert.equal(missingKey(state).length, 0, 'the key topics did not all reach agreed');
  assert.ok(undone, 'no suggestion was used, so Undo was not proved');
  assert.equal(state.usage.dailyLeft, corrected.usage.dailyLeft - chatAnswers);
  pass('every key topic is agreed');

  await review.getByText(`Revision ${state.brief.revision}`, { exact: true }).first().waitFor();
  const confirm = review.getByRole('region', { name: 'Confirm the planning chat', exact: true });
  const checkboxes = confirm.getByRole('checkbox');
  await checkboxes.first().waitFor();
  for (let index = 0; index < await checkboxes.count(); index++) {
    if (await checkboxes.nth(index).getAttribute('aria-checked') !== 'true') await checkboxes.nth(index).click();
  }
  const finishButton = confirm.getByRole('button', { name: 'Finish chat', exact: true });
  await until('the Finish chat gate', async () => (await finishButton.getAttribute('aria-disabled')) === 'false');
  const beforeFinish = await read();
  await finishButton.click();
  const finished = await until('finish confirmation', async () => { const next = await read(); return next.confirmation ? next : null; });
  assert.equal(finished.confirmation.revision, finished.brief.revision);
  assert.deepEqual(finished.usage, beforeFinish.usage);
  assert.equal(finished.published, false);
  await page.reload();
  const done = page.getByRole('main', { name: 'Your saved brief', exact: true });
  await done.getByRole('region', { name: 'Project status', exact: true }).getByText(/^Planning chat finished/).waitFor();
  pass('finish allowed once the key topics are agreed, recorded, and survived reload without charge');

  await done.getByRole('button', { name: 'Find a volunteer', exact: true }).click();
  await done.getByRole('region', { name: 'What volunteers will see', exact: true }).waitFor();
  await done.getByRole('button', { name: 'Publish brief', exact: true }).click();
  await done.getByRole('alert').waitFor();
  assert.equal((await read()).published, false);
  await refused('discovery-brief', { ...scope, action: 'publish', revision: finished.brief.revision }, 'not-vetted', 409);
  console.log(`OPERATOR ${viewport}: the platform administrator vets the organisation through set-organization-vetting (the administrator account comes from the sanctioned operator bypass)`);
  const vet = await post('set-organization-vetting', {
    organizationId, action: 'vet', organizationName: finished.project.organizationName,
    publicReferenceUrl: 'https://example.test/registry/discovery-screen-drive', contactName: 'Discovery verifier',
    contactTitle: 'Coordinator', authorityAttestation: input.admin.authorityStatement, evidenceType: 'public_registry',
    note: 'Vetted during the Discovery screen drive so Publish can run.',
  }, 'admin');
  assert.equal(vet.status, 200);
  assert.equal(vet.body.vetted, true);
  pass('organisation vetted by the platform administrator');
  await done.getByRole('button', { name: 'Publish brief', exact: true }).click();
  const published = page.getByRole('main', { name: 'Your published brief', exact: true });
  await published.getByText('Published · volunteers can see it', { exact: true }).waitFor();
  const publishedState = await read();
  assert.equal(publishedState.published, true);
  assert.equal(publishedState.publishedBrief.revision, finished.confirmation.revision);
  await page.reload();
  await published.getByRole('heading', { name: 'Your project is published', exact: true }).waitFor();
  pass(`Publish after Finish on the vetted organisation: published revision ${publishedState.publishedBrief.revision}, survives reload`);

  await refused('discovery-message', { ...scope, mode: 'answer', userMessageId: crypto.randomUUID(), expectedCharge: 'free', answers: [], message: 'Continue' }, 'finished', 409);
  await refused('discovery-brief', { ...scope, action: 'undo', topicId: kept.topicId, revision: finished.brief.revision }, 'finished', 409);
  await refused('discovery-brief', { ...scope, action: 'edit', sectionId: 'need', text: 'Changed', baseRevision: Math.max(1, finished.brief.revision - 1) }, 'stale-revision', 409);
  await refused('discovery-brief', { ...scope, action: 'finish', revision: finished.brief.revision, acks: {} }, 'invalid-request', 400);
  await refused('discovery-message', { ...scope, mode: 'answer', userMessageId: crypto.randomUUID(), expectedCharge: 'free', answers: [], message: 'Continue', projectId: crypto.randomUUID() }, 'no-such-project', null);
  await page.screenshot({ path: join(input.outDir, `${viewport}.png`), fullPage: true });
  console.log(`${count} checks passed on ${viewport}.`);
} catch (error) {
  await page?.screenshot({ path: join(input.outDir, `${viewport}-failure.png`), fullPage: true }).catch(() => undefined);
  throw error;
} finally {
  writeFileSync(join(input.outDir, `${viewport}-calls.json`), JSON.stringify(calls, null, 2));
  await browser.close();
}
