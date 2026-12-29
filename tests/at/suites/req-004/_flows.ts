import { expect } from 'vitest';
import { eventually } from '../../harness/screen.ts';
import { NAME, SCREEN, TEXT } from '../../../../src/components/discovery/a11y.ts';
import { GIVEN } from '../../../../design/astra/src/givens.ts';
import type { DiscoveryPage } from './_screen.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { SAMPLE_DATA_AGREEMENT } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { KEY_TOPICS } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import type { BriefQuestion } from '../../../../src/lib/discovery-stream.ts';

export async function fileReady(screen: DiscoveryPage, name: string): Promise<void> {
  if (!screen.backend) throw new Error('A backend file check needs the real route.');
  await eventually('the stored file finishes reading', () => screen.backend!.read(), (state) => {
    const file = state.files.find((item) => item.name === name);
    if (file?.status.kind === 'failed') throw new Error(file.status.reason);
    return file?.status.kind === 'ready';
  }, 240_000);
  if (!await screen.review.readyVisible()) await eventually('the file row shows Ready', () => screen.files.row(name), (text) => text.includes('Ready'), 10_000);
}

export async function agreeRequiredTopics(screen: DiscoveryPage): Promise<{ endedWithReply: boolean }> {
  let endedWithReply = false;
  for (let round = 0; round < 12; round++) {
    let state = await screen.backend!.read();
    const open = state.brief.topics.filter((topic) => topic.required && (topic.state.kind !== 'agreed' || topic.needsReview));
    if (open.length === 0) return { endedWithReply };
    let questions = state.brief.questions.filter((question) => open.some((topic) => topic.id === question.topicId));
    if (questions.length === 0) {
      await screen.review.open();
      await screen.review.answerInChat(open[0]!.title);
      state = await screen.backend!.read();
      questions = state.brief.questions.filter((question) => open.some((topic) => topic.id === question.topicId));
    }
    const keptAnswer = (question: BriefQuestion) => {
      const topic = open.find((item) => item.id === question.topicId)!;
      return question.options.find((option) => topic.state.kind === 'agreed' && option.label === topic.state.answer)?.label;
    };
    for (const question of questions) await answerWhenAsked(screen, question.text, keptAnswer(question) ?? question.options[0]!.label);
    const before = state.usage.dailyLeft;
    endedWithReply = questions.some((question) => keptAnswer(question) === undefined);
    if (endedWithReply) {
      await screen.composer.send();
      await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 15_000);
    } else {
      await screen.composer.press();
      await eventually('the answers kept unchanged leave review', () => screen.backend!.read(),
        ({ brief }) => questions.every((question) => brief.topics.find((topic) => topic.id === question.topicId)?.needsReview !== true), 30_000);
    }
    const after = await screen.backend!.read();
    expect(after.usage.dailyLeft, 'only an answer that is new or changed uses a reply').toBe(before - (endedWithReply ? 1 : 0));
    for (const question of questions) expect(after.brief.topics.find((topic) => topic.id === question.topicId)?.state.kind).toBe('agreed');
  }
  throw new Error('the required topics did not settle');
}

export async function answerWhenAsked(screen: DiscoveryPage, question: string, label: string): Promise<void> {
  const group = screen.chat.question(question);
  await eventually(`${question} is asked`, () => group.isAsked(), (asked) => asked);
  await group.pick(label);
}

export function sampleFile(name: string, real = false): { name: string; mimeType: string; base64: string } {
  const text = real ? 'The kitchen has 45 volunteers. Last month 38 volunteers booked a shift. Shifts last four hours. Coordinators schedule Sunday shifts by phone.' : name;
  return { name, mimeType: 'application/pdf', base64: Buffer.from(pdfFromText(text)).toString('base64') };
}

export async function addRota(screen: DiscoveryPage): Promise<void> {
  await screen.files.openAdd();
  await screen.files.choose(sampleFile('volunteer-rota.pdf', !!screen.backend));
  await eventually(
    'choosing the file starts the read',
    () => screen.files.row('volunteer-rota.pdf'),
    (text) => /Reading… \d+%/.test(text),
  );
  expect(await screen.chooser.visible(), 'the chooser closes when the read starts').toBe(false);
}

export async function expectChooser(screen: DiscoveryPage, finePointer: boolean): Promise<void> {
  await screen.files.openAdd();
  expect(await screen.chooser.chooseCount(), 'the chooser has one Choose a file button').toBe(1);
  expect(await screen.chooser.dropVisible(), 'Drop a file here follows the pointer').toBe(finePointer);
  const text = await screen.chooser.text();
  expect(text, 'the chooser lists the accepted types').toContain(TEXT.acceptedTypes);
  expect(text, 'the chooser shows the sample-data sentence').toContain(TEXT.sampleData);
  expect(await screen.chooser.visible(), 'Add a file names the chooser').toBe(true);
  await screen.files.choose({ name: 'volunteer-rota.csv', mimeType: 'text/csv', base64: Buffer.from('name,shift\nSam,Sunday').toString('base64') });
  await eventually('a spreadsheet is refused with a way to add it', () => screen.chooser.text(), (value) => value.includes(TEXT.fileSpreadsheet));
  await screen.files.choose({ name: 'kitchen-rules.docx', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', base64: Buffer.from('rules').toString('base64') });
  const other = await eventually('another refused type gets the PDF-or-picture message', () => screen.chooser.text(), (value) => value.includes(TEXT.fileType));
  expect(other, 'only a spreadsheet gets the spreadsheet help').not.toContain(TEXT.fileSpreadsheet);
}

export async function expectFilesButtonFits(screen: DiscoveryPage): Promise<void> {
  const boxes = [];
  for (const testId of ['open-questions', 'open-brief', 'open-files', 'header-review']) {
    const box = await screen.header.box(testId);
    await expectFullyVisible(screen, testId, box);
    expect(box.height, `${testId} is at least 44 px high`).toBeGreaterThanOrEqual(43.5);
    boxes.push(box);
  }
  const [, brief, files, review] = boxes;
  const follows = (first: typeof brief, next: typeof brief) => next!.y >= first!.y + first!.height || (next!.y === first!.y && next!.x >= first!.x + first!.width);
  expect(follows(brief, files), 'Your files comes after Your brief').toBe(true);
  expect(follows(files, review), 'Review comes after Your files').toBe(true);
  await screen.filesPage.open();
  await screen.filesPage.close();
}

export async function expectFilesPage(screen: DiscoveryPage): Promise<void> {
  const name = 'volunteer-rota.pdf';
  const draft = 'Our operations';
  await screen.composer.fill(draft);
  const button = await screen.header.box('open-files');
  await screen.chat.scrollToEnd();
  expect(await screen.header.box('open-files'), 'the button stays in place at the end of the chat').toEqual(button);
  await expectFullyVisible(screen, 'Your files', button);

  await screen.filesPage.open();
  const empty = await screen.filesPage.text();
  expect(empty, 'the page counts the files').toContain('0 of 3 added');
  expect(empty, 'the page lists the accepted types').toContain(TEXT.acceptedTypes);
  const warning = await screen.filesPage.warningBox();
  const add = await screen.filesPage.addBox();
  expect(warning.y + warning.height, 'the warning is above Add a file').toBeLessThanOrEqual(add.y);
  expect(await screen.filesPage.warningColor(), 'the warning has the normal text color').toBe(await screen.filesPage.normalColor());

  await screen.filesPage.choose(sampleFile(name, !!screen.backend));
  await eventually('the new file shows on the page', () => screen.filesPage.row(name), (text) => /Reading… \d+%|Ready/.test(text), 30_000);
  expect(await screen.filesPage.visible(), 'the page stays open after a file is added').toBe(true);
  expect(await screen.filesPage.text()).toContain('1 of 3 added');

  const panel = screen.filePanel(name);
  const openFile = async () => {
    await screen.filesPage.openFile(name);
    await eventually('the file opens', () => panel.visible(), (open) => open);
  };
  await openFile();
  await panel.close();
  await eventually('Close returns to the page', () => screen.filesPage.visible(), (open) => open);
  await eventually('the focus returns to the file', () => screen.filesPage.fileFocused(name), (focused) => focused);
  await openFile();
  await screen.browserBack();
  await eventually('Back returns to the page', () => screen.filesPage.visible(), (open) => open);
  expect(await panel.visible(), 'Back closes only the file').toBe(false);
  await screen.browserBack();
  await eventually('a second Back returns to the chat', () => screen.filesPage.visible(), (open) => open === false);
  await eventually('the focus returns to the button', () => screen.filesPage.openerFocused(), (focused) => focused);
  expect(await screen.composer.value(), 'the typed draft is still in the box').toBe(draft);

  await screen.filesPage.open();
  if (screen.backend) await eventually('the stored file finishes reading', () => screen.filesPage.row(name), (text) => text.includes('Ready'), 240_000);
  await openFile();
  await panel.remove();
  await eventually('Remove returns to the page', () => screen.filesPage.visible(), (open) => open);
  expect(await screen.filesPage.text()).toContain('0 of 3 added');
  await screen.filesPage.back();
  expect(await screen.composer.value(), 'Back to chat keeps the draft').toBe(draft);
}

export async function expectAgreementOnFilesPage(screen: DiscoveryPage): Promise<void> {
  const name = 'shift-notes.pdf';
  await screen.review.back();
  await screen.filesPage.open();
  await screen.filesPage.choose(sampleFile(name));
  const text = await eventually('the page asks for the agreement', () => screen.chooser.text(), (value) => value.includes(NAME.beforeAdding(name)));
  for (const statement of SAMPLE_DATA_AGREEMENT.statements) expect(text).toContain(statement);
  await screen.chooser.chooseAnother();
  await eventually('Choose another file returns to the page', () => screen.filesPage.visible(), (open) => open);
  await screen.filesPage.choose(sampleFile(name));
  await eventually('the agreement is asked again', () => screen.chooser.visible(), (open) => open);
  await screen.chooser.tick(SAMPLE_DATA_AGREEMENT.agree);
  await eventually('agreeing turns Add this file on', () => screen.chooser.addHeldDisabled(), (disabled) => !disabled);
  await screen.chooser.addHeld();
  await eventually('Add this file returns to the page with the file', () => screen.filesPage.row(name), (row) => row.length > 0, 30_000);
}

export async function readRotaUntilReady(screen: DiscoveryPage): Promise<void> {
  await addRota(screen);
  if (!screen.backend) expect(await screen.modelCalls(), 'choosing the file is one file-read and no question').toEqual(['file-read']);
  const panel = screen.filePanel('volunteer-rota.pdf');
  await screen.files.reopen('volunteer-rota.pdf');
  await eventually('selecting the file opens its panel', () => panel.visible(), (open) => open);
  const openText = await panel.text();
  expect(openText, 'the panel shows the file name').toContain('volunteer-rota.pdf');
  expect(await panel.answerCount(), 'the file panel has no answer box').toBe(0);
  expect(await panel.sendCount(), 'the file panel has no Send').toBe(0);
  await panel.close();
  if (screen.backend) await fileReady(screen, 'volunteer-rota.pdf');
  else await eventually(
    'closing the panel does not stop the read',
    () => screen.files.row('volunteer-rota.pdf'),
    (text) => text.includes('Ready · 4 facts'),
    8_000,
  );
  expect(await screen.modelCalls(), 'Ready adds no model call').toEqual(['file-read']);
  await screen.files.reopen('volunteer-rota.pdf');
  await eventually('the ready file opens again', () => panel.visible(), (open) => open);
  const readyText = await panel.text();
  if (screen.backend) {
    const file = (await screen.backend.read()).files.find((item) => item.name === 'volunteer-rota.pdf');
    expect(file?.tookFromIt).toBeTruthy();
    expect(readyText).toContain(file!.tookFromIt!);
  } else {
    expect(readyText, 'the ready panel shows Ready · 4 facts').toContain('Ready · 4 facts');
    expect(readyText, 'the ready panel shows the facts').toContain('38 of your 45 volunteers booked at least one shift');
  }
  expect(await panel.answerCount(), 'the ready panel has no answer box').toBe(0);
  await panel.close();
  expect(await screen.files.text(), 'one Discovery file counts as 1 of 3 added').toContain('1 of 3 added');
}

export async function expectFileControlsFit(screen: DiscoveryPage): Promise<void> {
  await screen.chat.scrollToEnd();
  await expectFullyVisible(screen, 'Add a file', await screen.files.addBox());
  await screen.files.openAdd();
  expect(await screen.chooser.dropVisible(), 'at 320 px the drop area stays hidden').toBe(false);
  await expectFullyVisible(screen, 'Choose a file', await screen.chooser.buttonBox(SCREEN.chooseFile.name));
  await expectFullyVisible(screen, 'Cancel adding this file', await screen.chooser.buttonBox(SCREEN.cancelAdding.name));
  await expectFullyVisible(screen, 'the accepted types', await screen.chooser.textBox(TEXT.acceptedTypes));
  await expectFullyVisible(screen, 'the sample-data sentence', await screen.chooser.textBox(TEXT.sampleData));
  await expectFullyVisible(screen, 'Back to chat', await screen.chooser.buttonBox(SCREEN.backToChat.name));
  await screen.files.choose(sampleFile('volunteer-rota.pdf', !!screen.backend));
  await eventually(
    'choosing the file closes the chooser',
    () => screen.chooser.visible(),
    (open) => open === false,
  );
  await screen.files.reopen('volunteer-rota.pdf');
  const panel = screen.filePanel('volunteer-rota.pdf');
  await eventually('the file panel opens at 320 px', () => panel.visible(), (open) => open);
  expect(await panel.answerCount(), 'the file panel has no answer box').toBe(0);
  expect(await panel.sendCount(), 'the file panel has no Send').toBe(0);
  await expectFullyVisible(screen, 'Close', await panel.closeBox());
  await expectFullyVisible(screen, 'the read status', await panel.textBox('Reading…', false));
}

async function expectFullyVisible(
  screen: DiscoveryPage,
  what: string,
  box: { x: number; y: number; width: number; height: number },
): Promise<void> {
  expect(box.width, `${what} has width`).toBeGreaterThan(0);
  expect(box.height, `${what} has height`).toBeGreaterThan(0);
  expect(box.x, `${what} starts inside the viewport`).toBeGreaterThanOrEqual(-1);
  expect(box.y, `${what} starts inside the viewport`).toBeGreaterThanOrEqual(-1);
  expect(box.x + box.width, `${what} ends inside the viewport`).toBeLessThanOrEqual(screen.width + 1);
  expect(box.y + box.height, `${what} ends inside the viewport`).toBeLessThanOrEqual(screen.height + 1);
}

export async function expectUsage(screen: DiscoveryPage): Promise<void> {
  await expectFramePins(screen);
  expect(await screen.usage.inChat(), 'no usage card sits in the chat').toBe(0);
  const line = await screen.usage.line();
  const usage = await screen.usage.text();
  expect(usage, 'Reply limits names no per-reply price').not.toMatch(/per reply|hold/i);
  if (usage.includes('Using project credit')) {
    expect(line, 'in paid mode the usage line says the project credit is in use and shows what is left').toMatch(/^Using project credit · \$\d+\.\d{2} left$/);
    expect(await screen.usage.fuelBarCount(), 'in paid mode the usage line has a small fuel bar').toBe(1);
  } else {
    expect(line, 'in free mode the usage line counts the free replies left').toMatch(/^Free reply · \d+ of \d+ left today$/);
  }
  expect(await screen.usage.barCount(), 'Reply limits has one bar').toBe(1);
  const label = (await screen.usage.barLabel()).toLowerCase();
  const freeAt = label.indexOf('free replies');
  const creditAt = label.indexOf('project credit');
  expect(freeAt, 'the bar names free replies').toBeGreaterThanOrEqual(0);
  expect(creditAt, 'the bar names the project credit after free replies').toBeGreaterThan(freeAt);
  expect(usage, 'the values line names Free today').toContain('Free today');
  expect(usage, 'the values line names the project credit').toContain('Project credit');
  const form = await screen.composer.formText();
  expect(form, 'no dollar amount sits beside Send').not.toContain('$');
  expect(form, 'no reply count sits beside Send').not.toContain('left today');
  expect(form.toLowerCase(), 'no free-reply text sits beside Send').not.toContain('free');
  const lineBox = await screen.usage.lineBox();
  const message = await screen.composer.messageBox();
  expect(lineBox.y + lineBox.height, 'the usage line sits above the message box').toBeLessThanOrEqual(message.y + 1);
  const before = await screen.composer.messageBox();
  const lineLimit = await screen.composer.oneLineLimit();
  expect(before.height, 'the message box starts at one line').toBeLessThan(lineLimit);
  await screen.composer.fill('One\nTwo\nThree\nFour');
  await eventually('the message box grows with the text', () => screen.composer.messageBox(), (box) => box.height > before.height * 2);
  await screen.brief.open();
  expect(await screen.usage.inChat(), 'no usage card appears while the brief is open').toBe(0);
}

async function expectFramePins(screen: DiscoveryPage): Promise<void> {
  await expectInViewport(screen, 'at the initial scroll');
  await screen.chat.scrollToTop();
  await expectInViewport(screen, 'after the chat scrolls to its top');
}

async function expectInViewport(screen: DiscoveryPage, when: string): Promise<void> {
  const finish = await screen.progress.finishBox();
  const send = await screen.sendBox();
  const message = await screen.composer.messageBox();
  const line = await screen.usage.lineBox();
  for (const [what, box] of [
    ['Finish Discovery', finish],
    ['Send', send],
    ['the message box', message],
    ['the usage line', line],
  ] as const) {
    expect(box.width, `${what} has width ${when}`).toBeGreaterThan(0);
    expect(box.height, `${what} has height ${when}`).toBeGreaterThan(0);
    expect(box.x, `${what} starts inside the viewport ${when}`).toBeGreaterThanOrEqual(-1);
    expect(box.y, `${what} starts inside the viewport ${when}`).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, `${what} ends inside the viewport ${when}`).toBeLessThanOrEqual(screen.width + 1);
    expect(box.y + box.height, `${what} ends inside the viewport ${when}`).toBeLessThanOrEqual(screen.height + 1);
  }
}

export async function expectInside(screen: DiscoveryPage): Promise<void> {
  const finish = await screen.progress.finishBox();
  const send = await screen.sendBox();
  const message = await screen.composer.messageBox();
  const line = await screen.usage.lineBox();
  const link = await screen.usage.limitsLinkBox();
  await screen.limits.openFromLine();
  const free = await screen.usage.labelBox('Free today');
  const fuel = await screen.usage.labelBox('Project credit');
  for (const [what, box] of [
    ['Finish Discovery', finish],
    ['Send', send],
    ['the message box', message],
    ['the usage line', line],
    ['Reply limits', link],
    ['Free today', free],
    ['Project credit', fuel],
  ] as const) {
    expect(box.width, `${what} has width`).toBeGreaterThan(0);
    expect(box.height, `${what} has height`).toBeGreaterThan(0);
    expect(box.x, `${what} starts inside the 320 px screen`).toBeGreaterThanOrEqual(-1);
    expect(box.x + box.width, `${what} ends inside the 320 px screen`).toBeLessThanOrEqual(screen.width + 1);
  }
  await screen.limits.back();
}

const OPEN_IMPORTANCE = ['Needed before build', 'A suggestion exists'] as const;

export async function expectFinishFlow(screen: DiscoveryPage, given: (typeof GIVEN)['finish-open']): Promise<void> {
  await screen.review.ready();
  expect(await screen.modelCalls(), 'the review starts with no model call').toEqual([]);
  const pageText = await screen.review.text();
  const needAt = pageText.indexOf('The need');
  expect(needAt, 'the brief is on the review page').toBeGreaterThanOrEqual(0);
  expect(pageText.indexOf(given.open[0].title), 'the open questions are on the review page').toBeGreaterThanOrEqual(0);
  const openBox = await screen.review.openBox();
  const needBox = await screen.review.sectionBox('The need');
  if (screen.viewport === 'desktop') {
    expect(pageText.indexOf(given.open[0].title), 'open questions come before The need').toBeLessThan(needAt);
    expect(openBox.y, 'the open questions sit above the brief').toBeLessThan(needBox.y);
  } else expect(needBox.y, 'on a phone the brief comes before the open questions').toBeLessThan(openBox.y);
  let previous = -1;
  const openText = await screen.review.openText();
  for (let index = 0; index < given.open.length; index += 1) {
    const item = given.open[index];
    const at = openText.indexOf(item.title);
    expect(at, `${item.title} is on the review in importance order`).toBeGreaterThan(previous);
    previous = at;
    const row = await screen.review.openItem(item.title);
    expect(row, `${item.title} shows ${OPEN_IMPORTANCE[index]}`).toContain(OPEN_IMPORTANCE[index]);
    expect(row, `${item.title} shows why it matters`).toContain(item.why);
    expect(row, `${item.title} shows its suggestion`).toContain(`Suggested: ${item.suggested}`);
  }
  const rules = given.open[1];
  await screen.review.useSuggestion(rules.title);
  const section = await eventually(
    'the accepted suggestion becomes a section',
    () => screen.review.sectionText(rules.title),
    (text) => text.includes('Suggestion you accepted') && text.includes(rules.suggested),
  );
  expect(section, 'the source is Suggestion you accepted').toContain('Suggestion you accepted');
  expect(section, 'the accepted words stay the suggestion').toContain(rules.suggested);
  expect(await screen.review.hasEdit(rules.title), 'the accepted section has Edit').toBe(true);
  expect(await screen.modelCalls(), 'Use the suggestion makes no model call').toEqual([]);
  const accepted = await screen.review.text();
  expect(accepted, 'accepting creates the next revision').toContain(`Revision ${given.revision + 1}`);
  expect(accepted, 'accepting lowers the open count').toContain('1 question is still open');
  const line = TEXT.usedSuggestion(rules.title, rules.suggested);
  await screen.review.back();
  await eventually('Use the suggestion adds your line', () => screen.chat.yourText(), (text) => text.includes(line));
  await screen.brief.open();
  expect(await screen.brief.hasEdit(rules.title), 'the live brief section has Edit').toBe(true);
  await screen.brief.edit(rules.title);
  const rulesQuestion = screen.chat.question(rules.question);
  await eventually('Edit reopens the accepted question', () => rulesQuestion.isAsked(), (asked) => asked);
  const rulesText = await rulesQuestion.text();
  expect(rulesText, 'Edit shows the suggestion option').toContain(rules.suggested);
  expect(rulesText, 'Edit shows Save change').toContain(TEXT.saveChange);
  await screen.questions.view(rules.question);
  await eventually(
    'View highlights the suggestion line',
    () => screen.chat.answerCurrent(line),
    (current) => current === 'true',
  );
  await screen.questions.close();
  await screen.review.open();
  const owner = given.open[0];
  await screen.review.answerInChat(owner.title);
  const question = screen.chat.question(owner.question);
  await eventually('Answer in the chat keeps the question in the chat', () => question.isAsked(), (asked) => asked);
  await eventually('Answer in the chat focuses the question', () => question.hasFocus(), (focused) => focused);
  const row = await screen.questions.row(owner.question);
  expect(row, 'the question stays Open').toContain('Open');
  await screen.questions.close();
  const savedUsage = screen.backend ? (await screen.backend.read()).usage : null;
  const callsBefore = await screen.modelCalls();
  await screen.files.openAdd();
  await screen.files.choose(sampleFile('shift-notes.pdf', !!screen.backend));
  await eventually(
    'the new file shows Reading',
    () => screen.files.row('shift-notes.pdf'),
    (text) => /Reading… \d+%/.test(text),
  );
  await screen.review.open();
  expect(await screen.review.text(), 'Finish stays unavailable while a file is reading').toContain(TEXT.fileStillReading);
  expect(await screen.review.finishDisabled(), 'Finish Discovery is unavailable while a file is reading').toBe(true);
  await screen.review.tick(TEXT.ack.reviewed(given.revision + 1));
  await screen.review.tick(TEXT.ack.gaps(given.open.length - 1));
  await screen.review.tick(TEXT.ack.data);
  if (screen.backend) {
    await fileReady(screen, 'shift-notes.pdf');
    await screen.review.back();
    await screen.review.open();
    const current = await screen.backend.read();
    await screen.review.tick(TEXT.ack.reviewed(current.brief.revision));
    await screen.review.tick(TEXT.ack.gaps(given.open.length - 1));
    await screen.review.tick(TEXT.ack.data);
  } else {
    await eventually(
      'the read is ready and the hint is gone',
      () => screen.review.text(),
      (text) => text.includes('Shifts are listed by kitchen and by day.') && !text.includes(TEXT.fileStillReading),
      8_000,
    );
    const landed = TEXT.ack.reviewed(given.revision + 2);
    expect(await screen.review.ticked(landed), 'the facts from the file make a new revision to review').toBe(false);
    await screen.review.tick(landed);
  }
  expect(await screen.review.finishDisabled(), 'Finish Discovery is available when the read is ready').toBe(false);
  const callsAfter = await screen.modelCalls();
  expect(callsAfter, 'the read is one file-read').toEqual([...callsBefore, 'file-read']);
  await screen.review.finish();
  if (screen.backend) expect((await screen.backend.read()).confirmation?.revision).toBe((await screen.backend.read()).brief.revision);
  expect(await screen.review.text(), 'Finish records Discovery finished with open questions').toContain(
    'Planning chat finished with open questions',
  );
  expect(await screen.modelCalls(), 'Finish makes no model call').toEqual(callsAfter);
  await screen.review.back();
  expect(await screen.chat.closedNoteVisible(), 'the finished chat says no further reply is charged').toBe(true);
  if (screen.backend) expect((await screen.backend.read()).usage, 'Finish and the read consume no turn or fuel').toEqual(savedUsage);
  expect(await screen.modelCalls(), 'returning to the chat makes no model call').toEqual(callsAfter);
  await screen.brief.open();
  expect(await screen.brief.hasEdit(rules.title), 'the accepted section has Edit after confirmation').toBe(true);
  await screen.brief.back();
}

export async function expectChangeReopensDiscovery(
  screen: DiscoveryPage,
  given: (typeof GIVEN)['finish-open'],
): Promise<void> {
  const priorityQuestion = 'What should improve first?';
  const nextAnswer = 'Fewer unfilled shifts';
  await screen.review.ready();
  await screen.review.tick(TEXT.ack.reviewed(given.revision));
  await screen.review.tick(TEXT.ack.gaps(given.open.length));
  await screen.review.tick(TEXT.ack.data);
  await screen.review.finish();
  if (screen.backend) expect((await screen.backend.read()).confirmation?.revision).toBe(given.revision);
  else {
    await eventually('the sidebar shows Planning chat done', () => screen.steps.done('Planning chat'), (done) => done);
    expect(await screen.steps.done('Review'), 'the sidebar shows Review done').toBe(true);
  }
  const calls = await screen.modelCalls();
  await screen.review.back();
  await eventually('confirmation replaces the composer', () => screen.composer.formCount(), (count) => count === 0);
  expect(await screen.chat.closedNoteVisible(), 'the finished chat says no further reply is charged').toBe(true);
  expect(await screen.files.addDisabled(), 'a confirmed Discovery disables Add a file').toBe('true');
  expect(await screen.files.text(), 'the files card says why').toContain(TEXT.filesFinished);

  const owner = given.open[0];
  await screen.questions.answer(owner.question);
  const ownerQuestion = screen.chat.question(owner.question);
  await eventually('Answer shows the question after confirmation', () => ownerQuestion.isAsked(), (asked) => asked);
  const ownerText = await ownerQuestion.text();
  expect(ownerText, 'Answer shows an option').toContain(owner.suggested);
  expect(ownerText, 'Answer shows Save change').toContain(TEXT.saveChange);
  await screen.review.open();
  expect(await screen.review.text(), 'Answer does not clear the confirmation').toContain('Planning chat finished');

  await screen.review.back();
  await screen.brief.open();
  await screen.brief.edit(given.agreed[0].title);
  const priority = screen.chat.question(priorityQuestion);
  await eventually('Edit shows the question after confirmation', () => priority.isAsked(), (asked) => asked);
  const priorityText = await priority.text();
  expect(priorityText, 'Edit shows the other option').toContain(nextAnswer);
  expect(priorityText, 'Edit shows Save change').toContain(TEXT.saveChange);
  await screen.brief.open();
  await screen.brief.back();
  await screen.review.open();
  expect(await screen.review.text(), 'Back without Save change keeps the confirmation').toContain('Planning chat finished');
  expect(await screen.modelCalls(), 'Edit and Back make no model call').toEqual(calls);

  await screen.review.back();
  await priority.pick(nextAnswer);
  await priority.saveChange();
  await screen.brief.open();
  const saved = await eventually(
    'the brief shows the saved answer',
    () => screen.brief.text(),
    (text) => text.includes(nextAnswer) && text.includes(`Revision ${given.revision + 1}`),
  );
  expect(saved, 'the brief shows the new answer').toContain(nextAnswer);
  expect(saved, 'the brief records your edit').toContain('Your edit');
  expect(saved, 'the dependent topic needs review').toContain('Needs review');
  const after = await screen.usage.text();
  expect(after, 'Save change leaves Free today at 3 of 10').toContain('3 of 10');
  expect(await screen.modelCalls(), 'Save change makes no model call').toEqual(calls);
  await eventually('the finished composer leaves', () => screen.composer.formCount(), (count) => count === 1);
  expect(await screen.files.addDisabled(), 'a reopened Discovery enables Add a file again').toBeNull();

  await screen.review.open();
  const review = await screen.review.text();
  expect(review, 'the finished state is gone').not.toContain('Planning chat finished');
  expect(review, 'the review asks for the new revision').toContain(TEXT.ack.reviewed(given.revision + 1));
  expect(await screen.review.ticked(TEXT.ack.reviewed(given.revision + 1)), 'the review tick is clear').toBe(false);
  expect(await screen.review.ticked(TEXT.ack.data), 'the data acknowledgment is clear').toBe(false);
  expect(await screen.review.finishDisabled(), 'Finish Discovery needs the acknowledgments again').toBe(true);
  if (screen.backend) expect((await screen.backend.read()).confirmation).toBeNull();
  else {
    await eventually('a change removes the Planning chat check', () => screen.steps.done('Planning chat'), (done) => done === false);
    expect(await screen.steps.done('Review'), 'a change removes the Review check').toBe(false);
  }
}

export async function expectDocument(
  screen: DiscoveryPage,
  given: (typeof GIVEN)['confirmed-tier-2'] | (typeof GIVEN)['confirmed-tier-1'],
): Promise<void> {
  const text = await screen.document.text();
  expect(text, 'the document names the project').toContain('Volunteer scheduling');
  expect(text, 'the document is your Discovery document').toContain('your planning document');
  expect(text, 'the document holds the need in the NGO words').toContain(given.need);
  expect(text, 'the need shows From your intake').toContain('From your request');
  expect(text, 'the document names who uses the tool').toContain('Who uses it, and what they do today');
  for (const line of given.users.split('\n')) {
    expect(text, 'the document holds how they work today').toContain(line);
  }
  for (const item of given.agreed) {
    expect(text, `${item.title} keeps the agreed answer`).toContain(item.answer);
    expect(text, `${item.title} shows From the chat, round ${item.round}`).toContain(`From the chat, round ${item.round}`);
  }
  expect(text, 'the document holds how the NGO will know it works').toContain('How you will know it works');
  expect(text, 'the success measure stays in the NGO words').toContain(given.success);
  expect(text, 'the success measure shows From the chat, round 4').toContain('From the chat, round 4');
  const openImportance = [TEXT.review.neededToFinish, 'A suggestion exists'] as const;
  for (let index = 0; index < given.open.length; index += 1) {
    const item = given.open[index];
    expect(text, `${item.title} stays in the document`).toContain(item.title);
    if (screen.backend && KEY_TOPICS.some((topic) => topic.title === item.title)) {
      expect(text, `the real server confirms only with ${item.title} agreed`).not.toContain(`${item.title}. ${openImportance[index]}`);
      continue;
    }
    expect(text, `${item.title} keeps ${openImportance[index]}`).toContain(`${item.title}. ${openImportance[index]}. ${item.why}`);
  }
  for (const file of given.files) {
    expect(text, `${file.name} is in the document`).toContain(file.name);
    if (screen.backend) {
      const saved = (await screen.backend.read()).files.find((item) => item.name === file.name);
      expect(saved?.tookFromIt).toBeTruthy();
      expect(text).toContain(saved!.tookFromIt);
    } else {
      expect(text, `${file.name} says what the AI took`).toContain('The AI took from it:');
      for (const fact of file.facts) expect(text, `${file.name} keeps what the AI took`).toContain(fact);
    }
  }
  expect(text, 'the document explains the data in plain words').toContain(TEXT.dataTier[given.tier]);
  expect(text, 'the document never says Tier').not.toContain('Tier');
  if (given.tier === 2) expect(text, 'Tier 2 says sample data only').toContain('sample data only');
  else expect(text, 'Tier 1 does not say sample data only').not.toContain('sample data only');
  expect(text, 'the fit verdict says a staff member can look after this tool by chat').toContain(
    'a staff member can look after this tool by chat',
  );
  expect(given.labels.length, 'the document has at most three cause labels').toBeLessThanOrEqual(3);
  if (given.labels.length === 0) expect(text, 'zero cause labels say No cause label.').toContain('No cause label.');
  for (const label of given.labels) expect(text, `the cause label ${label} is in the document`).toContain(label);
  for (const blocked of ['stack', 'complexity', 'Lovable', 'build split', '$']) {
    expect(text, `the document does not contain ${blocked}`).not.toContain(blocked);
  }
}

export async function expectEditClearsReview(screen: DiscoveryPage, given: (typeof GIVEN)['finish-open']): Promise<void> {
  await screen.review.ready();
  expect(await screen.review.backVisible(), 'Back to the chat is available before the edit').toBe(true);
  expect(await screen.modelCalls(), 'the review starts with no model call').toEqual([]);
  await screen.review.back();
  const usageBefore = await screen.usage.text();
  await screen.review.open();
  await screen.review.tick(TEXT.ack.reviewed(given.revision));
  await screen.review.tick(TEXT.ack.gaps(given.open.length));
  await screen.review.tick(TEXT.ack.data);
  expect(await screen.review.finishDisabled(), 'Finish Discovery is available after the three ticks').toBe(false);
  await screen.review.edit('The need');
  expect(await screen.review.finishDisabled(), 'Finish Discovery stays unavailable while an edit is open').toBe(true);
  expect(await screen.review.backVisible(), 'Back to the chat is available while an edit is open').toBe(true);
  await screen.review.fill('The need', given.edit);
  await screen.review.save('The need');
  const section = await eventually(
    'the saved section keeps the new words',
    () => screen.review.sectionText('The need'),
    (text) => text.includes(given.edit),
  );
  expect(section, 'the edit is kept verbatim').toContain(given.edit);
  expect(await screen.review.text(), 'saving creates the next revision').toContain(`Revision ${given.revision + 1}`);
  expect(await screen.review.ticked(TEXT.ack.reviewed(given.revision + 1)), 'the review tick clears for the new revision').toBe(
    false,
  );
  expect(await screen.review.ticked(TEXT.ack.gaps(given.open.length)), 'the open-questions tick stays').toBe(true);
  expect(await screen.review.ticked(TEXT.ack.data), 'the data tick stays').toBe(true);
  expect(await screen.review.finishDisabled(), 'Finish Discovery stays unavailable until the review is ticked again').toBe(true);
  await screen.review.tick(TEXT.ack.reviewed(given.revision + 1));
  expect(await screen.review.finishDisabled(), 'Finish Discovery is available after the review is ticked again').toBe(false);
  expect(await screen.review.backVisible(), 'Back to the chat is available after the save').toBe(true);
  expect(await screen.review.buttonCount('rewrite'), 'no rewrite control').toBe(0);
  expect(await screen.review.buttonCount('regenerate'), 'no regenerate control').toBe(0);
  await screen.review.back();
  expect(await screen.usage.text(), 'the edit consumes no turn or fuel').toBe(usageBefore);
  expect(await screen.modelCalls(), 'the edit makes no model call').toEqual([]);
}

export async function expectReviewFits(screen: DiscoveryPage, given: (typeof GIVEN)['finish-open']): Promise<void> {
  await screen.review.ready();
  expect(await screen.review.jumpVisible(), 'Go to Finish Discovery is on screen before the card is in view').toBe(true);
  await expectFullyVisible(screen, 'Back to the chat', await screen.review.backBox());
  await expectFullyVisible(screen, 'Use the suggestion', await screen.review.suggestionBox());
  await expectFullyVisible(screen, 'Answer in the chat', await screen.review.answerBox());
  await expectFullyVisible(screen, 'Go to Finish Discovery', await screen.review.jumpBox());
  await screen.review.goToFinish();
  await expectFullyVisible(screen, 'Finish Discovery', await screen.review.finishBox());
  await expectFullyVisible(screen, 'the review tick', await screen.review.checkBox(TEXT.ack.reviewed(given.revision)));
  await expectFullyVisible(screen, 'the open-questions tick', await screen.review.checkBox(TEXT.ack.gaps(given.open.length)));
  await expectFullyVisible(screen, 'the data tick', await screen.review.checkBox(TEXT.ack.data));
  await screen.review.edit('The need');
  await expectFullyVisible(screen, 'the edit box', await screen.review.editBox('The need'));
  await expectFullyVisible(screen, 'Cancel', await screen.review.cancelBox('The need'));
  await expectFullyVisible(screen, 'Save', await screen.review.saveBox('The need'));
}

export async function expectExhaustedScreen(screen: DiscoveryPage, grant: number | null): Promise<void> {
  const usage = await screen.usage.text();
  expect(usage, 'no free reply is left today').toMatch(new RegExp(`(?:^|\\D)0 of ${grant ?? '\\d+'}(?!\\d)`));
  expect(usage, 'no fuel is available').toContain('$0.00');
  expect(usage, 'no Add fuel button: top-ups happen in the account').not.toContain('Add fuel');
  expect(usage, 'the card names the next daily reset').toContain('Free replies return at');
  const backend = screen.backend;
  const turnCount = async (): Promise<number | null> => {
    if (!backend) return null;
    const rows = await backend.sql`select count(*)::int as n from public.discovery_turns where project_id = ${backend.projectId}::uuid` as { n: number }[];
    return rows[0]!.n;
  };
  const turnsBefore = await turnCount();
  const callsBefore = await screen.modelCalls();
  const draft = 'We also need reminders before the quarterly report.';
  await screen.composer.fill(draft);
  expect(await screen.composer.value(), 'the typed draft stays in the message box').toBe(draft);
  expect(await screen.composer.sendDisabled(), 'Send cannot send the draft').toBe(true);
  expect(await turnCount(), 'no turn row appears').toBe(turnsBefore);
  expect(await screen.modelCalls(), 'no model call runs').toEqual(callsBefore);
  expect(await screen.composer.value(), 'the draft is still in the message box').toBe(draft);
  if (backend) {
    const state = await backend.read();
    expect(state.usage.nextReply).toBe('unavailable');
    expect(state.usage.dailyLeft).toBe(0);
    if (grant !== null) expect(state.usage.dailyGrant).toBe(grant);
  }
}
