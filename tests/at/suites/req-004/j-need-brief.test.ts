import { expect } from 'vitest';
import { eventually, type LocatorStep } from '../../harness/screen.ts';
import { BRIEF_STATUS, IMPORTANCE, NAME, QUESTION_STATUS, SCREEN, TEXT } from '../../../../src/components/discovery/a11y.ts';
import { GIVEN, SAMPLE_ACCOUNT, SAMPLE_PROJECT } from '../../../../design/astra/src/givens.ts';
import { atTest, AtPending, CapabilityPending, TIER } from './_bind.ts';
import { AWAITED, notYet } from './_pending.ts';
import { discoveryScreens, type DiscoveryPage } from './_screen.ts';
import {
  addRota,
  sampleFile,
  agreeRequiredTopics,
  fileReady,
  answerWhenAsked,
  expectChangeReopensDiscovery,
  expectAgreementOnFilesPage,
  expectChooser,
  expectDocument,
  expectEditClearsReview,
  expectFileControlsFit,
  expectFilesButtonFits,
  expectFilesPage,
  expectFinishFlow,
  expectInside,
  expectReviewFits,
  expectUsage,
  readRotaUntilReady,
} from './_flows.ts';
import { fileDigestContext, type FileRow } from '../../../../supabase/functions/_shared/discovery-files.ts';
import { parseReplyInput, screenUsage } from '../../../../supabase/functions/_shared/discovery-reply.ts';
import { latestAsks, mergeTranscript, reviewReadiness, usageLine } from '../../../../src/components/discovery/model.ts';
import type { BriefQuestion, DiscoveryUIMessage } from '../../../../src/lib/discovery-stream.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { applyReplyTurn, evolveBrief, KEY_TOPICS, requiredAgreement, snapshotOf, type BriefVersion, type ReplyQuestionUpdate } from '../../../../supabase/functions/_shared/discovery-brief.ts';
import { testOpening, TEST_TOPIC_IDS } from '../../harness/discovery-topic-plan.ts';
import { agreeKeyTopics, liveBrief } from './_brief.ts';
import { keyTopicPromptProblems } from './_source-pins.ts';

const withDiscovery = discoveryScreens();
const SCHEMES = ['light', 'dark'] as const;
const SIZES = ['desktop', 'phone'] as const;
const SAMPLE_DATA_REQUEST = 'Use sample or redacted data, not real records. Your volunteer will see it.';
const fuelIn = (line: string): string => /\$\d+\.\d{2}/.exec(line)?.[0] ?? '';

atTest('AT-004.61', 'the live brief updates from each reply with importance', { surface: 'ui', timeoutMs: { loop: 120_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const given = GIVEN['mid-interview'];
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop' }, async (screen) => {
      const before = await screen.modelCalls();
      const info = screen.chat.question(given.open[1].question);
      if (!screen.backend) {
        const card = await info.text();
        expect(card, 'a key question shows Needed to finish in the chat').toContain(TEXT.review.neededToFinish);
        expect(card, 'a key question never shows Can wait').not.toContain(IMPORTANCE.later);
        await screen.brief.open();
        const keyBrief = await screen.brief.text();
        const infoAt = keyBrief.indexOf(given.open[1].title);
        expect(keyBrief.slice(infoAt, keyBrief.indexOf('Question:', infoAt)), 'the brief shows Needed to finish for the key topic').toContain(TEXT.review.neededToFinish);
        await screen.brief.back();
      }
      await info.pick(given.open[1].suggested);
      await screen.composer.send();
      const calls = await screen.modelCalls();
      expect(calls, 'the reply is one model call').toEqual([...before, 'chat-turn']);
      await screen.brief.open();
      const brief = await eventually(
        'the brief shows the source of the new answer',
        () => screen.brief.text(),
        (text) => text.includes('From the chat, round 5'),
      );
      if (screen.backend) {
        const state = await screen.backend.read();
        expect(state.brief.topics.find((topic) => topic.id === 'info')?.state).toMatchObject({ kind: 'agreed', answer: given.open[1].suggested });
        expect(state.brief.revision).toBeGreaterThan(4);
        expect(state.usage.dailyLeft).toBe(2);
      } else {
        expect(brief, 'an open question shows Needed before build').toContain('Needed before build');
        expect(brief, 'an open question shows A suggestion exists').toContain('A suggestion exists');
        expect(brief, 'an open question shows Can wait').toContain('Can wait');
      }
      const owner = screen.chat.question(given.open[0].question);
      const measure = screen.chat.question(given.notSure.question);
      expect(await owner.isAsked(), 'the unanswered question stays in the chat').toBe(true);
      expect(await measure.isAsked(), 'the unsure question stays in the chat').toBe(true);
      expect(await owner.suggestedCount(), 'the owner question has one Suggested option').toBe(1);
      expect(await measure.suggestedCount(), 'the measure question has one Suggested option').toBe(1);
      if (!screen.backend) {
        expect(await owner.text(), 'the key owner question shows Needed to finish').toContain(TEXT.review.neededToFinish);
        expect(await measure.text(), 'the measure question shows A suggestion exists').toContain('A suggestion exists');
      }
      expect(await screen.modelCalls(), 'opening the brief makes no model call').toEqual(calls);
      await screen.review.open();
      expect(await screen.modelCalls(), 'opening Finish makes no model call').toEqual(calls);
      if (!screen.backend) {
        const row = await screen.review.openItem(given.open[0].title);
        expect(row, 'the review shows the key topic as Needed to finish').toContain(TEXT.review.neededToFinish);
        expect(row, 'the review shows one importance for a key topic').not.toContain(IMPORTANCE.needed);
      }
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'desktop' }, async (screen) => {
      const first = GIVEN['first-reply'];
      const mid = GIVEN['mid-interview'];
      if (screen.backend) {
        expect(await screen.modelCalls(), 'the real opening is one model call').toEqual(['chat-turn']);
        expect((await screen.backend.read()).usage.dailyLeft, 'the opening uses no reply credit').toBe(10);
      } else expect(await screen.modelCalls(), 'the opening transcript makes no model call').toEqual([]);
      let endedWithReply = true;
      if (screen.backend) ({ endedWithReply } = await agreeRequiredTopics(screen));
      else {
      await screen.chat.question(first.questions.priority).pick(first.suggested);
      await screen.chat.question(first.questions.booking).pick(mid.agreed[1].answer);
      await screen.composer.send();
      await answerWhenAsked(screen, mid.notSure.question, 'Two hours a week');
      await answerWhenAsked(screen, mid.open[0].question, mid.open[0].suggested);
      await screen.composer.send();
      await answerWhenAsked(screen, mid.open[1].question, mid.open[1].suggested);
      await answerWhenAsked(screen, mid.next.question, 'Weekly shift limit');
      await screen.composer.send();
      }
      await eventually('the finish invitation replaces the composer', () => screen.ready.visible(), (open) => open);
      if (endedWithReply) expect(await screen.chat.lastAssistantText(), 'the reply says Discovery is ready for review').toContain(TEXT.readyReply);
      expect((await screen.ready.text()).trim(), 'the invitation points to Finish Discovery').toBe(TEXT.readyInvite(SCREEN.finish.name));
      expect(await screen.composer.formCount(), 'the message form is gone').toBe(0);
      expect(await screen.composer.messageCount(), 'the message box is gone').toBe(0);
      expect(await screen.composer.sendCount(), 'Send is gone').toBe(0);
      const calls = await screen.modelCalls();
      if (screen.backend) {
        expect(calls.length).toBeGreaterThan(0);
        expect(calls.every((kind) => kind === 'chat-turn')).toBe(true);
      } else expect(calls, 'three replies are three model calls').toEqual(['chat-turn', 'chat-turn', 'chat-turn']);
      expect(await screen.modelCalls(), 'the ready state adds no model call').toEqual(calls);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'desktop', pace: 'demo' }, async (screen) => {
      const first = GIVEN['first-reply'];
      let chosen: string = first.suggested;
      if (screen.backend) {
        const question = (await screen.backend.read()).brief.questions[0]!;
        chosen = question.options[0]!.label;
        await screen.chat.question(question.text).pick(chosen);
      } else await screen.chat.question(first.questions.priority).pick(first.suggested);
      expect(await screen.composer.value(), 'on desktop a choice stays in its card, and the box is for a note').toBe('');
      await screen.composer.fill('note before send');
      const pending = screen.composer.send();
      const sent = await eventually(
        'the sent note is in the chat',
        () => screen.chat.yourText(),
        (text) => text.includes('note before send'),
      );
      expect(sent, 'the note travels beside the chosen answer, not instead of it').toContain(chosen);
      await screen.composer.fill('typed while the reply streams');
      await pending;
      expect(await screen.composer.value(), 'text typed during the reply stays').toBe('typed while the reply streams');
      if (!screen.backend) {
        await screen.brief.open();
        const brief = await eventually('the brief takes the chosen answer', () => screen.brief.text(), (text) => text.includes(chosen));
        expect(brief, 'the note does not replace the answer in the brief').not.toContain('note before send');
      }
    });
  },
  drill: async () => {
    throw new CapabilityPending([AWAITED.discoverySurface]);
  },
});
atTest(
  'AT-004.62',
  'Finish groups open questions by importance without a model call',
  { surface: 'ui', timeoutMs: { loop: 240_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      const given = GIVEN['finish-open'];
      for (const colorScheme of SCHEMES) {
        for (const viewport of SIZES) {
          await withDiscovery(ctx, { scenario: 'finish-open', viewport, colorScheme }, async (screen) => {
            await expectFinishFlow(screen, given);
          });
        }
      }
      await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'narrow' }, async (screen) => {
        await expectReviewFits(screen, given);
      });
      await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'desktop' }, async (screen) => {
        await expectChangeReopensDiscovery(screen, given);
      });
      await withDiscovery(ctx, { scenario: 'finish-tier-0', viewport: 'desktop' }, async (screen) => {
        const tier0 = GIVEN['finish-tier-0'];
        await screen.review.ready();
        if (!screen.backend) {
          expect(await screen.steps.text('discovery'), 'the menu names step 2 Planning chat').toMatch(/^2\s*Planning chat$/);
          expect(await screen.steps.text('discovery-review'), 'the menu names step 3 Review').toMatch(/^3\s*Review$/);
          expect(await screen.steps.text('publish'), 'Volunteer match is step 4').toMatch(/^4\s*Volunteer match$/);
        }
        const text = await screen.review.text();
        expect(text, 'Tier 0 shows no ordinary data box').not.toContain(TEXT.ack.data);
        expect(text, 'Tier 0 shows no sensitive data box').not.toContain(TEXT.ack.dataSensitive);
        expect(text, 'What happens next names the detailed plan').toContain('the detailed plan');
        expect(text, 'the review never says PRD').not.toContain('PRD');
        expect(text, 'the review never says Discovery').not.toContain('Discovery');
        await screen.review.tick(TEXT.ack.reviewed(tier0.revision));
        await screen.review.tick(TEXT.ack.gaps(tier0.open.length));
        expect(await screen.review.finishDisabled(), 'Tier 0 can finish without a data box').toBe(false);
        await screen.review.finish();
        expect(await screen.review.text(), 'Tier 0 finishes').toContain('Planning chat finished');
      });
      await withDiscovery(ctx, { scenario: 'finish-tier-2', viewport: 'desktop' }, async (screen) => {
        await screen.review.ready();
        const text = await screen.review.text();
        expect(text, 'Tier 2 shows the fake-records sentence').toContain(TEXT.ack.dataSensitive);
        expect(text, 'Tier 2 keeps the In practice line').toContain('In practice:');
      });
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
atTest(
  'AT-004.63',
  'the Discovery document holds the need and no technical scope',
  { surface: 'ui', timeoutMs: { loop: 240_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      for (const colorScheme of SCHEMES) {
        for (const viewport of SIZES) {
          await withDiscovery(ctx, { scenario: 'confirmed-tier-2', viewport, colorScheme }, async (screen) => {
            await expectDocument(screen, GIVEN['confirmed-tier-2']);
          });
          await withDiscovery(ctx, { scenario: 'confirmed-tier-1', viewport, colorScheme }, async (screen) => {
            await expectDocument(screen, GIVEN['confirmed-tier-1']);
          });
        }
      }
      await withDiscovery(ctx, { scenario: 'confirmed-tier-2', viewport: 'narrow' }, async (screen) => {
        await screen.review.ready();
        const box = await screen.document.box();
        expect(box.x, 'the document starts inside the 320 px viewport').toBeGreaterThanOrEqual(-1);
        expect(box.x + box.width, 'the document ends inside the 320 px viewport').toBeLessThanOrEqual(screen.width + 1);
      });
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
atTest(
  'AT-004.64',
  'the review offers the chat and brief edits, never an AI rewrite',
  { surface: 'ui', timeoutMs: { loop: 240_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      const given = GIVEN['finish-open'];
      for (const colorScheme of SCHEMES) {
        for (const viewport of SIZES) {
          await withDiscovery(ctx, { scenario: 'finish-open', viewport, colorScheme }, async (screen) => {
            await expectEditClearsReview(screen, given);
          });
        }
      }
      await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'narrow' }, async (screen) => {
        await expectReviewFits(screen, given);
      });
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
atTest('AT-004.65', 'the first reply asks for files while fewer than three exist', { surface: 'ui', timeoutMs: { integration: 600_000 } }, {
  default: async (ctx) => {
    const given = GIVEN['first-reply'];
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'desktop' }, async (screen) => {
      const text = await screen.chat.lastAssistantText();
      expect(text, 'the first reply asks for files that show how you work today').toContain(given.filePhrase);
      if (screen.backend) expect(text, 'the first reply names files that fit this need').toMatch(/Files that would help this need: \S/);
      else for (const kind of given.fileKinds) expect(text, `the first reply names ${kind}`).toContain(kind);
      expect(text, 'the first reply points to Add a file').toContain('Add a file');
      expect(text, 'the first reply says to add it as a PDF or a picture').toContain(given.fileFormat);
      expect(text, 'the first reply asks for sample or redacted data').toContain(SAMPLE_DATA_REQUEST);
      expect(await screen.files.addVisible(), 'Add a file is on the screen').toBe(true);
      if (screen.backend) {
        const before = await screen.backend.read();
        const question = before.brief.questions[0]!;
        expect(before.brief.questions.length).toBeGreaterThan(0);
        await screen.chat.question(question.text).pick(question.options[0]!.label);
        await screen.composer.send();
        const after = await screen.backend.read();
        expect(after.brief.topics.find((topic) => topic.id === question.topicId)?.state).toMatchObject({ kind: 'agreed', answer: question.options[0]!.answer });
        expect(after.brief.revision).toBeGreaterThan(before.brief.revision);
        expect(after.usage.dailyLeft).toBe(before.usage.dailyLeft - 1);
        expect(after.files).toHaveLength(0);
        return;
      }
      const priority = given.questions.priority;
      const question = screen.chat.question(priority);
      expect(await question.isAsked(), 'the first question is in the chat').toBe(true);
      expect(await screen.progress.text(), 'the interview starts with no topic agreed').toContain('0%');
      await question.pick(given.suggested);
      expect(await question.isPressed(given.suggested), 'the question can be answered without a file').toBe(true);
      const reply = await screen.composer.send();
      expect(reply, 'Send works with no file').not.toBe(text);
      expect(await screen.chat.yourText(), 'the sent answer is in the chat').toContain(given.suggested);
      await eventually('the answered question leaves the chat', () => question.isAsked(), (asked) => asked === false);
      expect(await screen.chat.question(given.questions.booking).isAsked(), 'the other question stays open').toBe(true);
      const progress = await eventually(
        'the percent rises after the first answer',
        () => screen.progress.text(),
        (value) => value.includes('16%') && value.includes('1 of 6'),
      );
      expect(progress, 'one topic agreed is 16 percent').toContain('16%');
      expect(progress, 'the desktop strip says topics answered, as the phone does').toContain(TEXT.topicsAnswered(1, 6));
      expect(progress, 'the desktop strip no longer says agreed').not.toContain('agreed');
      expect(
        await screen.chat.question('What weekly scheduling time would count as success?').isAsked(),
        'the next open topic is asked',
      ).toBe(true);
    });
    await withDiscovery(ctx, { scenario: 'first-reply-three-files', viewport: 'desktop' }, async (screen) => {
      const text = await screen.chat.lastAssistantText();
      expect(text, 'three Discovery files: the first reply does not point to Add a file').not.toContain('Add a file');
      expect(text, 'three Discovery files: the first reply does not ask for sample data').not.toContain(SAMPLE_DATA_REQUEST);
      expect(text, 'three Discovery files: the first reply does not ask for files that show how you work today').not.toContain(
        given.filePhrase,
      );
      if (!screen.backend) {
        for (const kind of given.fileKinds) {
          expect(text, `three Discovery files: the first reply does not name ${kind}`).not.toContain(kind);
        }
      }
      for (const name of GIVEN['first-reply-three-files'].files) {
        expect(await screen.files.has(name), `${name} is listed`).toBe(true);
      }
    });
  },
  drill: async () => {
    throw new CapabilityPending([AWAITED.discoverySurface]);
  },
});
atTest(
  'AT-004.66',
  'choosing a file starts the read and the file panel is read-only',
  { surface: 'ui', timeoutMs: { loop: 240_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
          await expectChooser(screen, viewport === 'desktop');
          if (viewport === 'desktop') {
            for (const name of ['rota.xlsb', 'rota.xltx', 'rota.xlsm', 'rota.xltm', 'rota.xlt']) {
              for (const mimeType of ['application/octet-stream', '']) {
                await screen.files.choose({ name: 'kitchen-rules.docx', mimeType: 'application/octet-stream', base64: Buffer.from('rules').toString('base64') });
                await eventually('another refused type gets the PDF-or-picture message', () => screen.chooser.text(), (value) => value.includes(TEXT.fileType));
                await screen.files.choose({ name, mimeType, base64: Buffer.from('fixture file body').toString('base64') });
                await eventually(`${name} sent as "${mimeType}" is refused with the spreadsheet help`, () => screen.chooser.text(), (value) => value.includes(TEXT.fileSpreadsheet));
              }
            }
          }
          await screen.chooser.cancel();
          expect(await screen.files.text(), 'Cancel adds nothing: the count stays 0 of 3 added').toContain('0 of 3 added');
          expect(await screen.files.has('volunteer-rota.pdf'), 'Cancel adds nothing: volunteer-rota.pdf is not listed').toBe(false);
          if (viewport === 'desktop') {
            await screen.files.openAdd();
            await screen.chooser.escape();
          }
          await readRotaUntilReady(screen);
          if (viewport === 'desktop') {
            await screen.files.reopen('volunteer-rota.pdf');
            await screen.filePanel('volunteer-rota.pdf').escape();
          }
        });
      }
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'narrow' }, async (screen) => {
        await expectFileControlsFit(screen);
      });
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
atTest(
  'AT-004.67',
  'a file read consumes no turn and no fuel',
  { surface: 'ui', timeoutMs: { loop: 180_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      for (const viewport of SIZES) {
        await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
          const before = await screen.usage.text();
          const saved = screen.backend ? await screen.backend.read() : null;
          expect(before, 'Free today starts at 3 left today').toContain('3 left today');
          await addRota(screen);
          if (screen.backend) await fileReady(screen, 'volunteer-rota.pdf');
          else await eventually(
            'the read reaches Ready · 4 facts',
            () => screen.files.row('volunteer-rota.pdf'),
            (text) => text.includes('Ready · 4 facts'),
            8_000,
          );
          expect(await screen.usage.text(), 'adding and reading a file leaves the usage card unchanged').toBe(before);
          expect(await screen.modelCalls(), 'the read is one file-read and no turn').toEqual(['file-read']);
          if (screen.backend) {
            await screen.files.openAdd();
            await screen.files.choose({ name: 'second-rota.pdf', mimeType: 'application/pdf', base64: Buffer.from(pdfFromText('Kitchen coordinators fill Sunday shifts by phone.')).toString('base64') });
            await fileReady(screen, 'second-rota.pdf');
            expect((await screen.backend.read()).usage).toEqual(saved!.usage);
            const turns = await screen.backend.sql`select charged_credits, actual_micros from public.discovery_turns where project_id = ${screen.backend.projectId}::uuid` as { charged_credits: number; actual_micros: number }[];
            expect(turns).toHaveLength(4);
            expect(turns.reduce((total, row) => total + Number(row.actual_micros), 0)).toBe(0);
            expect(await screen.modelCalls()).toEqual(['file-read', 'file-read']);
          }
        });
        if (TIER === 'loop') await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport }, async (screen) => {
          await screen.fuelNotice.go();
          const before = await screen.usage.text();
          expect(before, 'the paid balance starts at $1.60').toContain('$1.60');
          await addRota(screen);
          await eventually(
            'the paid read reaches Ready · 4 facts',
            () => screen.files.row('volunteer-rota.pdf'),
            (text) => text.includes('Ready · 4 facts'),
            8_000,
          );
          const usage = await screen.usage.text();
          expect(usage, 'the read adds no fuel charge').toBe(before);
          expect(usage, 'the paid display stays $1.60').toContain('$1.60');
          expect(usage, 'the read does not charge one hold').not.toContain('$1.10');
          expect(usage, 'the read does not charge two holds').not.toContain('$0.85');
          expect(await screen.modelCalls(), 'the paid read is one file-read and no turn').toEqual(['file-read']);
        });
      }
    },
    drill: async () => {
      throw new AtPending('AT-004.67', 'sut-missing', 'The drill stack is not configured.');
    },
  },
);
atTest(
  'AT-004.68',
  'the file is read in the background into a digest',
  { surface: 'ui', timeoutMs: { loop: 240_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      const fact = '38 of your 45 volunteers booked at least one shift';
      const name = 'volunteer-rota.pdf';
      const line = (id: string, role: 'user' | 'assistant'): DiscoveryUIMessage => ({ id, role, parts: [] });
      expect(
        mergeTranscript([line('a1', 'assistant'), line('u2', 'user'), line('a2', 'assistant')], [line('a1', 'assistant'), line('report', 'assistant')], 'u2').map((message) => message.id),
        'a file message that arrives during a reply goes before the message being answered',
      ).toEqual(['a1', 'report', 'u2', 'a2']);
      for (const viewport of SIZES) {
        await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
          const usage = await screen.usage.text();
          await addRota(screen);
          if (screen.backend) await fileReady(screen, name);
          const report = await eventually('the chat says what the AI took from the file', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
          expect(report, 'the file message names the file').toContain(TEXT.fileReport.lead(name));
          const facts = screen.backend
            ? (await screen.backend.sql`select digest from public.discovery_files where project_id = ${screen.backend.projectId}::uuid` as Pick<FileRow, 'digest'>[])[0]!.digest!.facts.map((item) => item.text)
            : [fact, 'Shifts are 4 hours long.'];
          expect(facts.length).toBeGreaterThan(0);
          for (const item of facts) expect(report, 'the file message lists the facts').toContain(item);
          for (const part of [TEXT.fileReport.invite, TEXT.fileReport.cost.free, TEXT.fileReport.orAnswer]) {
            expect(report, 'the file message invites the NGO to add or correct, and says the cost').toContain(part);
          }
          expect(await screen.chat.fileReportSmallControls(name), 'Add or correct is at least 44 px high').toEqual([]);
          const log = await screen.conversationBox();
          const message = await screen.chat.fileReportBox(name);
          expect(message.y >= log.y - 1 && message.y < log.y + log.height, 'the file message scrolls into view').toBe(true);
          expect(await screen.modelCalls(), 'the file message makes no model call beyond the read').toEqual(['file-read']);
          expect(await screen.usage.text(), 'the file message uses no reply').toBe(usage);
          await screen.composer.fill('What did the file show?');
          const reply = await screen.composer.send();
          expect(reply, 'the next reply does not repeat the report').not.toContain('I finished reading');
          if (!screen.backend) expect(reply, 'the next reply does not repeat the facts').not.toContain(fact);
          await screen.brief.open();
          const brief = await screen.brief.text();
          if (screen.backend) {
            const rows = await screen.backend.sql`select * from public.discovery_files where project_id = ${screen.backend.projectId}::uuid` as FileRow[];
            expect(rows[0]!.digest?.facts.length).toBeGreaterThan(0);
            const context = fileDigestContext(rows);
            expect(context).toHaveLength(1);
            expect(context[0]!.content).toContain(JSON.stringify(rows[0]!.digest));
            const state = await screen.backend.read();
            expect(state.brief.revision).toBeGreaterThan(4);
            expect(state.files[0]!.tookFromIt).toBeTruthy();
            expect(brief).toContain(state.files[0]!.tookFromIt!);
            expect(await screen.modelCalls()).toEqual(['file-read', 'chat-turn']);
          } else {
          const fromAt = brief.indexOf(TEXT.source.file('volunteer-rota.pdf'));
          const tookAt = brief.indexOf('The AI took from it:');
          const factAt = brief.indexOf(fact);
          expect(fromAt, 'the brief marks the fact as from the file').toBeGreaterThan(-1);
          expect(tookAt, 'the brief says what the AI took from the file').toBeGreaterThan(fromAt);
          expect(factAt, 'the fact follows the took line').toBeGreaterThan(tookAt);
          expect(brief, 'a file fact is not waiting for agreement').not.toContain('Suggestion · waiting for you');
          }
        });
      }
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
        const owner = GIVEN['mid-interview'].open[0];
        await addRota(screen);
        await screen.chat.question(owner.question).pick(owner.suggested);
        const during = await screen.composer.send();
        if (!screen.backend) expect(during, 'a main-chat reply during the read does not report the facts').not.toContain(fact);
        if (screen.backend) await fileReady(screen, name);
        await eventually('the file message follows a reply sent during the read', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
      });
      if (TIER === 'loop') await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
        const typed = 'Our operations lead, with help from';
        await addRota(screen);
        await screen.chat.scrollToTop();
        await screen.composer.fill(typed);
        const before = await screen.firstReplyBox();
        await eventually('the file message arrives while the NGO types', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
        expect((await screen.firstReplyBox()).y, 'the chat does not move while text is in the box').toBeCloseTo(before.y, 0);
        expect(await screen.composer.value(), 'the typed text stays').toBe(typed);
        await screen.files.openAdd();
        await screen.files.choose({ name: 'kitchen-photo.pdf', mimeType: 'application/pdf', base64: Buffer.from('photo').toString('base64') });
        const empty = await eventually('a file with no facts gets a message too', () => screen.chat.fileReport('kitchen-photo.pdf'), (text) => text.length > 0, 10_000);
        expect(empty, 'the message says nothing was found').toContain(TEXT.fileReport.nothing('kitchen-photo.pdf'));
      });
    },
    drill: async () => {
      throw new AtPending('AT-004.68', 'sut-missing', 'The drill stack is not configured.');
    },
  },
);
atTest('AT-004.82', 'a reply about a file corrects what the AI took from it', { surface: 'ui', timeoutMs: { loop: 240_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const name = 'volunteer-rota.pdf';
    const owner = GIVEN['mid-interview'].open[0];
    const wrong = /\b45\b/;
    const right = /\b52\b/;
    const correction = 'The number of volunteers in this file is wrong. The right number is 52.';
    for (const viewport of SIZES) {
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
        await addRota(screen);
        if (screen.backend) await fileReady(screen, name);
        const report = await eventually('the file message shows', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
        expect(report, 'the file message holds the fact to correct').toMatch(wrong);
        const half = 'Our operations';
        await screen.composer.fill(half);
        const answering = await screen.composer.answering();
        await screen.chat.addOrCorrect(name);
        expect(await screen.composer.about(), 'the box names the file').toBe(TEXT.aboutFile.line(name));
        expect(await screen.composer.focused(), 'Add or correct moves to the box').toBe(true);
        expect(await screen.composer.value(), 'the box is empty for the correction').toBe('');
        expect(await screen.composer.sendDisabled(), 'an empty correction cannot be sent').toBe(true);
        expect(await screen.smallControls([screen.chatRoot()]), 'every control is at least 44 px high').toEqual([]);
        await screen.composer.fill('Not this');
        await screen.composer.cancelAbout(name);
        expect(await screen.composer.about(), 'Cancel ends the correction').toBe('');
        expect(await screen.composer.value(), 'Cancel gives back the half-typed answer').toBe(half);
        expect(await screen.composer.answering(), 'the box answers the same question again').toBe(answering);
        await screen.chat.addOrCorrect(name);
        await screen.composer.fill(correction);
        expect(await screen.usage.line()).toBe(TEXT.usageLine.free(3, 10));
        await screen.composer.send();
        const reply = await eventually('the reply shows what it cost', () => screen.chat.lastAssistantText(), (text) => text.includes(TEXT.freeReceipt), 15_000);
        expect(reply, 'the reply lists the corrected fact').toContain(TEXT.fileCorrected.changed(name));
        const [now, before] = reply.slice(reply.indexOf(TEXT.fileCorrected.changed(name))).split(TEXT.fileCorrected.dropped);
        expect(now, 'the reply shows the new number').toMatch(right);
        expect(before, 'the reply shows what it no longer says').toMatch(wrong);
        const sent = await screen.chat.yourText();
        expect(sent, 'the message is headed with the file').toContain(TEXT.aboutFile.heading(name));
        expect(sent).toContain(correction);
        await eventually('the correction used exactly one free reply', () => screen.usage.line(), (line) => line === TEXT.usageLine.free(2, 10));
        expect(await screen.composer.about()).toBe('');
        expect(await screen.composer.value(), 'the half-typed answer is still in the box').toBe(half);
        expect(await screen.chat.question(owner.question).isAsked(), 'the pending question is still open').toBe(true);
        await screen.files.reopen(name);
        const panel = screen.filePanel(name);
        const took = await eventually('the file panel shows the new fact', () => panel.text(), (text) => right.test(text));
        expect(took, 'the file panel no longer shows the old fact').not.toMatch(wrong);
        await panel.close();
        await screen.brief.open();
        const brief = await screen.brief.text();
        const fromFile = brief.slice(brief.indexOf(TEXT.source.file(name)));
        expect(fromFile, 'the brief shows the new fact').toMatch(right);
        expect(fromFile, 'the brief no longer shows the old fact').not.toMatch(wrong);
        await screen.brief.back();
        if (screen.backend) {
          const { sql, projectId } = screen.backend;
          const [file] = await sql`select id, digest from public.discovery_files where project_id = ${projectId}::uuid` as Pick<FileRow, 'id' | 'digest'>[];
          expect(JSON.stringify(file!.digest)).toMatch(right);
          expect(JSON.stringify(file!.digest)).not.toMatch(wrong);
          const [revision] = await sql`select document from public.brief_revisions where project_id = ${projectId}::uuid order by revision desc limit 1` as { document: BriefVersion['document'] }[];
          const listed = (facts: readonly { sectionId: string; text: string }[]) => [...new Set(facts.map((item) => `${item.sectionId}: ${item.text}`))].sort();
          expect(listed((revision!.document.fileFacts ?? []).filter((item) => item.source.fileId === file!.id)), 'the brief holds the corrected facts; it never records a fact about the need')
            .toEqual(listed(file!.digest!.facts.filter((item) => item.sectionId !== 'need')));
          const [turn] = await sql`select charged_credits from public.discovery_turns where project_id = ${projectId}::uuid order by seq desc limit 1` as { charged_credits: number }[];
          expect(Number(turn!.charged_credits)).toBe(1);
        }
        await screen.reload();
        const kept = await eventually('the file message is back after a reload', () => screen.chat.fileReport(name), (text) => text.length > 0, 15_000);
        expect(kept, 'the file message still shows what the AI first took').toMatch(wrong);
        expect(await screen.chat.yourText(), 'the heading is still there').toContain(TEXT.aboutFile.heading(name));
        await screen.files.reopen(name);
        await panel.remove();
        await eventually('the message of a removed file is gone', () => screen.chat.fileReportShown(name), (shown) => shown === false, 15_000);
      });
      if (TIER !== 'loop') continue;
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
        await addRota(screen);
        await eventually('the file message shows', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
        const card = screen.chat.question(owner.question);
        await screen.chat.addOrCorrect(name);
        await card.pick(owner.suggested);
        expect(await screen.composer.about(), 'an answer ends an empty correction').toBe('');
        await screen.chat.addOrCorrect(name);
        await screen.composer.fill(correction);
        await screen.questions.answer(GIVEN['mid-interview'].open[1].question);
        expect(await screen.composer.value(), 'another question keeps a typed correction').toBe(correction);
        await screen.reload();
        expect(await screen.composer.about(), 'the correction is saved as a draft').toBe(TEXT.aboutFile.line(name));
        expect(await screen.composer.value()).toBe(correction);
        const other = 'sunday-rota.pdf';
        await screen.files.openAdd();
        await screen.files.choose(sampleFile(other, false));
        await eventually('the second file message shows', () => screen.chat.fileReport(other), (text) => text.length > 0, 10_000);
        await screen.chat.addOrCorrect(other);
        expect(await screen.composer.value(), 'a correction never moves to another file').toBe('');
        await screen.chat.addOrCorrect(name);
        expect(await screen.composer.value(), 'the first file keeps its own correction').toBe(correction);
        await screen.composer.send();
        expect(await screen.chat.yourText(), 'Send sends only the correction').not.toContain(owner.suggested);
        await screen.chat.addOrCorrect(name);
        await screen.files.reopen(name);
        await screen.filePanel(name).remove();
        await eventually('removing the file ends its correction', () => screen.composer.about(), (text) => text === '');
        await addRota(screen);
        expect(await screen.composer.about(), 'adding the file again does not bring the correction back').toBe('');
      });
      await withDiscovery(ctx, { scenario: 'daily-empty', viewport }, async (screen) => {
        await addRota(screen);
        const report = await eventually('the file message shows', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
        expect(report, 'with no reply available the message names no cost').not.toContain('It uses');
        await screen.chat.addOrCorrect(name);
        await screen.composer.fill(correction);
        expect(await screen.composer.sendDisabled(), 'with no reply available a correction cannot be sent').toBe(true);
        expect(await screen.usage.line(), 'the usage line says why').toContain('No free replies left today');
      });
    }
    if (TIER === 'loop') await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop' }, async (screen) => {
      const mid = GIVEN['mid-interview'];
      await addRota(screen);
      await eventually('the file message shows', () => screen.chat.fileReport(name), (text) => text.length > 0, 10_000);
      for (const item of mid.open) await answerWhenAsked(screen, item.question, item.suggested);
      await answerWhenAsked(screen, mid.notSure.question, 'Two hours a week');
      await screen.composer.send();
      await answerWhenAsked(screen, mid.next.question, 'Weekly shift limit');
      await screen.composer.send();
      await eventually('the ready invitation replaces the box', () => screen.ready.visible(), (open) => open);
      expect(await screen.chat.fileReport(name), 'with no open question the message does not point to one').not.toContain(TEXT.fileReport.orAnswer);
      await screen.chat.addOrCorrect(name);
      expect(await screen.composer.formCount(), 'Add or correct shows the box').toBe(1);
      await screen.composer.cancelAbout(name);
      await eventually('Cancel hides the box again', () => screen.composer.formCount(), (count) => count === 0);
      await screen.chat.addOrCorrect(name);
      await screen.composer.fill(correction);
      expect(await screen.composer.send(), 'a correction is taken after every topic is agreed').toContain(TEXT.fileCorrected.changed(name));
      await eventually('the ready invitation is back', () => screen.ready.visible(), (open) => open);
    });
  },
  drill: async () => {
    throw new AtPending('AT-004.82', 'sut-missing', 'The drill stack is not configured.');
  },
});
atTest('AT-004.83', 'on a phone Your files stays in the header and opens the files page', { surface: 'ui', timeoutMs: { loop: 180_000, integration: 900_000 } }, {
  default: async (ctx) => {
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, expectFilesPage);
    await withDiscovery(ctx, { scenario: 'finish-tier-2', viewport: 'phone' }, expectAgreementOnFilesPage);
    await withDiscovery(ctx, { scenario: 'three-files-unfunded', viewport: 'phone' }, async (screen) => {
      await screen.filesPage.open();
      const text = await screen.filesPage.text();
      for (const name of GIVEN['three-files-unfunded'].files) expect(text, `${name} is listed`).toContain(name);
      expect(text, 'the page explains the limit').toContain(TEXT.fileLimitFull);
      expect(await screen.filesPage.addDisabled(), 'Add a file is unavailable').toBe('true');
    });
    for (const viewport of ['phone', 'narrow'] as const) {
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, expectFilesButtonFits);
    }
  },
  drill: async () => {
    throw new CapabilityPending([AWAITED.discoverySurface]);
  },
});
atTest('AT-004.69', 'a long PDF is read whole into one digest', { surface: 'ui', timeoutMs: { integration: 600_000 } }, {
  integration: async (ctx) => {
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop' }, async (screen) => {
      const before = await screen.backend!.read();
      await screen.files.openAdd();
      await screen.files.choose({ name: 'long-rota.pdf', mimeType: 'application/pdf', base64: Buffer.from(pdfFromText('Kitchen volunteers cover Sunday shifts. '.repeat(450))).toString('base64') });
      await fileReady(screen, 'long-rota.pdf');
      const rows = await screen.backend!.sql`select f.total_parts, f.completed_parts, f.digest, count(p.*)::integer as parts
        from public.discovery_files f join public.discovery_file_parts p on p.file_id = f.id
        where f.project_id = ${screen.backend!.projectId}::uuid group by f.id` as { total_parts: number; completed_parts: number; digest: { facts: unknown[] }; parts: number }[];
      expect(rows[0]).toMatchObject({ total_parts: 1, completed_parts: 1, parts: 1 });
      expect(rows[0]!.digest.facts.length).toBeGreaterThan(0);
      expect((await screen.backend!.read()).usage).toEqual(before.usage);
      expect(await screen.modelCalls()).toEqual(['file-read']);
    });
  },
  default: async () => { throw new AtPending('AT-004.69', 'sut-missing', 'Only the real reader sends a PDF whole to the model; the loop tier has no reader.'); },
  drill: notYet('AT-004.69'),
});
atTest(
  'AT-004.70',
  'three Discovery files while the project is not funded',
  { surface: 'ui', timeoutMs: { loop: 120_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      const given = GIVEN['first-reply'];
      for (const viewport of SIZES) {
        await withDiscovery(ctx, { scenario: 'three-files-unfunded', viewport }, async (screen) => {
          const unfunded = GIVEN['three-files-unfunded'];
          expect(await screen.files.addDisabled(), 'Add a file is unavailable').toBe('true');
          expect(await screen.files.text(), 'the screen explains the limit of three files for free projects').toContain(
            'Free projects can add 3 files in the planning chat.',
          );
          for (const name of unfunded.files) {
            expect(await screen.files.has(name), `${name} is listed`).toBe(true);
          }
          expect(await screen.files.text(), 'the count says 3 of 3 added').toContain('3 of 3 added');
          if (viewport === 'phone') {
            expect(await screen.files.attachDisabled(), 'the paperclip beside the message box is unavailable too').toBe('true');
            expect(await screen.files.attachDescription(), 'the paperclip explains the same limit').toBe(TEXT.fileLimitFull);
          }
          const opening = await screen.chat.lastAssistantText();
          expect(opening, 'three Discovery files: the first reply does not point to Add a file').not.toContain('Add a file');
          expect(opening, 'three Discovery files: the first reply does not ask for files that show how you work today').not.toContain(
            given.filePhrase,
          );
        });
        await withDiscovery(ctx, { scenario: 'three-files-funded', viewport }, async (screen) => {
          const before = await screen.modelCalls();
          expect(await screen.files.addDisabled(), 'a funded project can add a file').not.toBe('true');
          expect(await screen.files.text(), 'a funded project does not show the limit of three').not.toContain(
            'Free projects can add 3 files in the planning chat.',
          );
          expect(await screen.files.text(), 'the count says 3 added').toContain('3 added');
          expect(await screen.files.text(), 'the count does not say 3 of 3').not.toContain('3 of 3');
          if (viewport === 'phone') {
            expect(await screen.files.attachDisabled(), 'a funded project can attach with the paperclip').toBeNull();
          }
          await screen.files.openAdd();
          expect(await screen.chooser.visible(), 'Add a file opens the chooser').toBe(true);
          expect(await screen.modelCalls(), 'opening the chooser makes no model call').toEqual(before);
        });
      }
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
atTest('AT-004.71', 'the Questions card shows states and jumps to the chat', { surface: 'ui', timeoutMs: { loop: 120_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const given = GIVEN['mid-interview'];
    for (const viewport of SIZES) {
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
        expect(await screen.questions.row(given.agreed[0].question), 'an agreed question shows Answered').toContain('Answered');
        expect(await screen.questions.row(given.notSure.question), 'an unsure question shows Not sure').toContain('Not sure');
        expect(await screen.questions.viewCount(given.notSure.question), 'a Not sure row has no View').toBe(0);
        expect(await screen.questions.row(given.open[0].question), 'an open question shows Open').toContain('Open');
        expect(await screen.questions.row(given.next.question), 'a later question shows Coming next').toContain('Coming next');
        await screen.questions.close();
        const info = screen.chat.question(given.open[1].question);
        await info.pick(given.open[1].suggested);
        expect(await screen.questions.row(given.open[1].question), 'a chosen option shows Ready to send').toContain('Ready to send');
        expect(await screen.questions.row(given.open[0].question), 'the other question stays Open').toContain('Open');
        await screen.questions.close();
        const owner = screen.chat.question(given.open[0].question);
        await owner.writeOwn();
        if (viewport === 'phone') {
          expect(await screen.composer.answering(), 'Write my own points the message box at that question').toBe(TEXT.answering(given.open[0].question));
          expect(await screen.composer.focused(), 'Write my own focuses the message box').toBe(true);
          expect(await owner.ownVisible(), 'a phone has one message box, so the card opens no text box').toBe(false);
        } else {
          expect(await owner.ownVisible(), 'Write my own opens a text box').toBe(true);
        }
        expect(await screen.questions.row(given.open[0].question), 'an empty own answer stays Open').toContain('Open');
        await screen.questions.answer(given.open[0].question);
        await eventually('Answer focuses the question in the chat', () => owner.hasFocus(), (focused) => focused);
        await screen.questions.view(given.agreed[0].question);
        await eventually(
          'View highlights the answer in the chat',
          () => screen.chat.answerCurrent(given.agreed[0].answer),
          (current) => current === 'true',
        );
        const outline = await screen.chat.answerStyle(given.agreed[0].answer, 'outline-style');
        const background = await screen.chat.answerStyle(given.agreed[0].answer, 'background-color');
        expect(outline, 'View draws an outline on the answer').not.toBe('none');
        expect(background, 'View fills the answer').not.toBe('rgba(0, 0, 0, 0)');
        expect(background, 'View fills the answer').not.toBe('transparent');
        if (viewport === 'phone') {
          expect(await info.text(), 'the chosen option waits on its own card').toContain(TEXT.heldDraft(given.open[1].suggested));
          await screen.questions.answer(given.open[1].question);
          expect(await screen.composer.value(), 'Answer brings the waiting choice back to the message box').toBe(given.open[1].suggested);
        }
        await screen.composer.send();
        await eventually(
          'the unanswered question is still open from last round',
          () => owner.tag(),
          (tag) => tag === TEXT.carried,
        );
        const measure = screen.chat.question(given.notSure.question);
        expect(await measure.isAsked(), 'a question the AI asked again stays until it is answered or kept open').toBe(true);
        await measure.pick(NAME.notSure);
        await screen.composer.send();
        await eventually('keeping it open again moves the chat on', () => measure.isAsked(), (asked) => asked === false);
        expect(await screen.questions.row(given.notSure.question), 'it stays in Questions as Not sure').toContain('Not sure');
        await screen.questions.answer(given.notSure.question);
        await eventually('Answer on a Not sure row brings its question back', () => measure.isAsked(), (asked) => asked);
      });
    }
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'desktop' }, async (screen) => {
      const first = GIVEN['first-reply'];
      const mid = GIVEN['mid-interview'];
      if (screen.backend) {
        let questions = (await screen.backend.read()).brief.questions;
        for (let attempt = 0; attempt < 3 && questions.length < 2; attempt++) {
          const next = (await screen.backend.read()).brief.topics.find((topic) => !questions.some((question) => question.topicId === topic.id))!;
          await screen.review.open();
          await screen.review.answerInChat(next.title);
          questions = (await screen.backend.read()).brief.questions;
        }
        await screen.chat.oneAtATime();
        expect(await screen.chat.question(questions[0]!.text).isAsked()).toBe(true);
        expect(await screen.chat.question(questions[1]!.text).isAsked()).toBe(false);
        await screen.chat.question(questions[0]!.text).pick(questions[0]!.options[0]!.label);
        await screen.chat.nextQuestion();
        expect(await screen.chat.question(questions[1]!.text).isAsked()).toBe(true);
        await screen.chat.question(questions[1]!.text).pick(questions[1]!.options[0]!.label);
        await screen.composer.send();
        const state = await screen.backend.read();
        for (const question of questions.slice(0, 2)) expect(state.brief.topics.find((topic) => topic.id === question.topicId)?.state.kind).toBe('agreed');
        return;
      }
      await screen.chat.oneAtATime();
      const priority = screen.chat.question(first.questions.priority);
      const booking = screen.chat.question(first.questions.booking);
      expect(await priority.isAsked(), 'one question at a time starts at the first question').toBe(true);
      expect(await booking.isAsked(), 'the second question waits').toBe(false);
      expect(await screen.chat.showTogetherVisible(), 'Show questions together is the way back').toBe(true);
      await priority.pick(first.suggested);
      await screen.chat.nextQuestion();
      await eventually('Next question shows who books shifts', () => booking.isAsked(), (asked) => asked);
      expect(await priority.isAsked(), 'Next question leaves the first question').toBe(false);
      await screen.chat.previousQuestion();
      await eventually('Previous question goes back to the first question', () => priority.isAsked(), (asked) => asked);
      expect(await booking.isAsked(), 'Previous question leaves the second question').toBe(false);
      await screen.chat.nextQuestion();
      await eventually('Next question shows who books shifts again', () => booking.isAsked(), (asked) => asked);
      await booking.pick(mid.agreed[1].answer);
      await screen.composer.send();
      const measure = screen.chat.question(mid.notSure.question);
      const owner = screen.chat.question(mid.open[0].question);
      await eventually('the next round starts at Success measure', () => measure.isAsked(), (asked) => asked);
      expect(await owner.isAsked(), 'the next round does not skip to Maintenance owner').toBe(false);
      await screen.chat.nextQuestion();
      await eventually('Next question shows Maintenance owner', () => owner.isAsked(), (asked) => asked);
      expect(await measure.isAsked(), 'Next question leaves Success measure').toBe(false);
      await screen.chat.showTogether();
      await eventually('Show questions together shows Success measure', () => measure.isAsked(), (asked) => asked);
      expect(await owner.isAsked(), 'Show questions together keeps Maintenance owner').toBe(true);
      await screen.chat.oneAtATime();
      await screen.questions.answer(mid.open[0].question);
      await eventually('Answer steps to that question', () => owner.isAsked(), (asked) => asked);
      expect(await measure.isAsked(), 'Answer shows only that question').toBe(false);
      expect(await screen.chat.showTogetherVisible(), 'Answer keeps one question at a time').toBe(true);
      await screen.chat.previousQuestion();
      await eventually('Previous question shows Success measure', () => measure.isAsked(), (asked) => asked);
      await measure.pick(NAME.notSure);
      await screen.composer.send();
      await eventually('after a send the card moves to the next unanswered question', () => owner.isAsked(), (asked) => asked);
      expect(await measure.isAsked(), 'the kept-open question gives way').toBe(false);
      expect(await screen.chat.showTogetherVisible(), 'a send keeps one question at a time').toBe(true);
    });
  },
  drill: async () => {
    throw new CapabilityPending([AWAITED.discoverySurface]);
  },
});
atTest(
  'AT-004.72',
  'one usage bar and a growing message box',
  { surface: 'ui', timeoutMs: { loop: 180_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      for (const scenario of ['mid-interview', 'mid-interview-paid'] as const) {
        if (TIER !== 'loop' && scenario === 'mid-interview-paid') continue;
        for (const colorScheme of SCHEMES) {
          for (const viewport of SIZES) {
            await withDiscovery(ctx, { scenario, viewport, colorScheme }, async (screen) => {
              if (scenario === 'mid-interview-paid') await screen.fuelNotice.go();
              await expectUsage(screen);
            });
          }
        }
        await withDiscovery(ctx, { scenario, viewport: 'narrow' }, async (screen) => {
          if (scenario === 'mid-interview-paid') await screen.fuelNotice.go();
          await expectUsage(screen);
          await screen.brief.back();
          await expectInside(screen);
        });
      }
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop' }, async (screen) => {
        const before = await screen.usage.text();
        expect(before, 'Free today starts at 3 of 10').toContain('3 of 10');
        const given = GIVEN['mid-interview'];
        await screen.chat.question(given.open[1].question).pick(given.open[1].suggested);
        await screen.composer.send();
        const after = await eventually(
          'one free send drops the daily free turns',
          () => screen.usage.text(),
          (text) => text.includes('2 of 10'),
        );
        expect(after, 'Free today drops by one').toContain('2 of 10');
      });
      await withDiscovery(ctx, { scenario: 'daily-empty', viewport: 'desktop' }, async (screen) => {
        const text = await screen.usage.text();
        expect(text, 'Free today is used up').toContain('0 of 10');
        expect(text, 'no fuel is available').toContain('$0.00');
        expect(text, 'no Add fuel button: top-ups happen in the account').not.toContain('Add fuel');
        if (TIER !== 'loop') {
          const state = await screen.backend!.read();
          expect(state.usage.nextReply).toBe('unavailable');
          expect(state.usage.dailyLeft).toBe(0);
        }
      });
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
atTest(
  'AT-004.73',
  'the brief opens as a side panel on desktop and a full-screen panel on phone',
  { surface: 'ui', timeoutMs: { loop: 120_000, integration: 900_000 } },
  {
    default: async (ctx) => {
      const given = GIVEN['mid-interview'];
      for (const colorScheme of SCHEMES) {
        for (const viewport of SIZES) {
          await withDiscovery(ctx, { scenario: 'mid-interview', viewport, colorScheme }, async (screen) => {
            if (viewport === 'desktop') {
              await screen.brief.open();
              const panel = await screen.brief.box();
              const chat = await screen.conversationBox();
              expect(panel.x, 'the brief sits to the right of the conversation').toBeGreaterThanOrEqual(chat.x + chat.width - 1);
              expect(chat.width, 'the conversation stays visible').toBeGreaterThan(40);
              expect(await screen.brief.text(), 'a section shows Agreed').toContain('Agreed');
              expect(await screen.brief.text(), 'a section shows Not sure yet').toContain('Not sure yet');
              expect(await screen.brief.text(), 'a section shows To be discussed').toContain('To be discussed');
              for (const title of [given.agreed[0].title, given.notSure.title, given.open[0].title, given.next.title]) {
                expect(await screen.brief.hasEdit(title), `${title} has Edit`).toBe(true);
              }
              await screen.brief.back();
              await eventually(
                'focus returns to Open your live brief',
                () => screen.brief.openerFocused(),
                (focused) => focused,
              );
              await screen.brief.open();
              await screen.brief.edit(given.agreed[0].title);
              await eventually('Edit closes the brief', () => screen.brief.openVisible(), (open) => open === false);
              const question = screen.chat.question(given.agreed[0].question);
              await eventually('Edit focuses that question', () => question.hasFocus(), (focused) => focused);
              expect(await question.tag(), 'Edit says you are changing your earlier answer').toBe(TEXT.changing);
              expect(await question.text(), 'Save change sits with the question').toContain(TEXT.saveChange);
              const calls = await screen.modelCalls();
              const usage = await screen.usage.text();
              expect(usage, 'Free today starts at 3 of 10').toContain('3 of 10');
              await question.pick('Fewer unfilled shifts');
              await question.saveChange();
              await screen.brief.open();
              const saved = await eventually(
                'the brief shows the saved answer',
                () => screen.brief.text(),
                (text) => text.includes('Fewer unfilled shifts') && text.includes('Revision 5'),
              );
              expect(saved, 'the brief shows the new answer').toContain('Fewer unfilled shifts');
              expect(saved, 'the brief records your edit').toContain('Your edit');
              expect(saved, 'the dependent topic needs review').toContain('Needs review');
              expect(await screen.modelCalls(), 'Save change makes no model call').toEqual(calls);
              const line = TEXT.changedAnswer(given.agreed[0].title, 'Fewer unfilled shifts');
              await eventually('Save change adds your line', () => screen.chat.yourText(), (text) => text.includes(line));
              await screen.brief.back();
              const after = await screen.usage.text();
              expect(after, 'Free today stays 3 of 10').toContain('3 of 10');
              expect(after, 'the edit leaves the usage card unchanged').toBe(usage);
              await screen.questions.view(given.agreed[0].question);
              await eventually(
                'View highlights the saved change',
                () => screen.chat.answerCurrent(line),
                (current) => current === 'true',
              );
              const savedOutline = await screen.chat.answerStyle(line, 'outline-style');
              const savedBackground = await screen.chat.answerStyle(line, 'background-color');
              expect(savedOutline, 'View draws an outline on the saved change').not.toBe('none');
              expect(savedBackground, 'View fills the saved change').not.toBe('rgba(0, 0, 0, 0)');
              expect(savedBackground, 'View fills the saved change').not.toBe('transparent');
              await screen.reload();
              await eventually('the saved line survives a reload', () => screen.chat.yourText(), (text) => text.includes(line));
              await screen.questions.view(given.agreed[0].question);
              await eventually(
                'View highlights the saved line after a reload',
                () => screen.chat.answerCurrent(line),
                (current) => current === 'true',
              );
            } else {
              const log = await screen.conversationBox();
              expect(log.height, 'the chat log is at least 450 px at 390 by 844').toBeGreaterThanOrEqual(450);
              const draft = 'Keep this note';
              await screen.composer.fill(draft);
              await screen.brief.open();
              const panel = await eventually(
                'the phone brief covers the screen',
                () => screen.brief.box(),
                (box) => box.x <= 1 && box.y <= 1 && box.x + box.width >= screen.width - 1 && box.y + box.height >= screen.height - 1,
              );
              expect(panel.width, 'the phone brief has width').toBeGreaterThan(0);
              await screen.brief.back();
              await eventually(
                'focus returns to Open your live brief',
                () => screen.brief.openerFocused(),
                (focused) => focused,
              );
              expect(await screen.composer.value(), 'Back to chat keeps the message draft').toBe(draft);
              await screen.brief.open();
              for (const title of [given.open[0].title, given.next.title]) {
                expect(await screen.brief.hasEdit(title), `${title}, still open, has Edit`).toBe(true);
              }
              const calls = await screen.modelCalls();
              const line = await screen.usage.line();
              const answer = 'Our operations lead, with Sam as backup';
              await screen.brief.edit(given.open[0].title);
              expect(await screen.brief.openVisible(), 'Edit on an open topic edits in the brief').toBe(true);
              await screen.brief.fill(given.open[0].title, answer);
              await screen.brief.save();
              const saved = await eventually(
                'the edit makes a new revision',
                () => screen.brief.text(),
                (text) => text.includes(answer) && text.includes('Revision 5'),
              );
              expect(saved, 'the brief records your edit').toContain('Your edit');
              expect(await screen.modelCalls(), 'an edit in the brief makes no model call').toEqual(calls);
              await screen.brief.back();
              expect(await screen.usage.line(), 'an edit in the brief uses no free reply').toBe(line);
              const chatUrl = await screen.url();
              await screen.brief.open();
              await screen.browserBack();
              await eventually('the phone Back closes the brief', () => screen.brief.openVisible(), (open) => open === false);
              expect(await screen.url(), 'Back keeps the chat page').toBe(chatUrl);
              expect((await screen.conversationBox()).height, 'the chat shows after Back').toBeGreaterThan(0);
              await screen.browserBack();
              await eventually('closing the brief left no extra Back step', () => screen.url(), (url) => url !== chatUrl);
            }
          });
        }
      }
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'short' }, async (screen) => {
        const log = await screen.conversationBox();
        expect(log.height, 'the chat log is at least 250 px at 320 by 700').toBeGreaterThanOrEqual(250);
      });
    },
    drill: async () => {
      throw new CapabilityPending([AWAITED.discoverySurface]);
    },
  },
);
async function replyWithAnswerSettles(screen: DiscoveryPage, questionId: string | null, what: string): Promise<void> {
  const { sql, projectId } = screen.backend!;
  await eventually(`${what}: the reply with the answer settles`, async () => (await sql`select status, answers from public.discovery_turns
    where project_id = ${projectId}::uuid order by seq desc limit 1` as { status: string; answers: { questionId: string }[] | null }[])[0],
  (turn) => turn !== undefined && turn.status !== 'open' && (turn.answers ?? []).some((answer) => answer.questionId === questionId), 30_000);
}

async function expectAnswerLeaves(screen: DiscoveryPage, question: { text: string; topicId: string | null }, what: string, timeoutMs?: number): Promise<void> {
  let reopened = false;
  if (screen.backend) {
    await replyWithAnswerSettles(screen, question.topicId, what);
    const topic = (await screen.backend.read()).brief.topics.find((item) => item.id === question.topicId);
    expect(topic?.state.kind, `${what}: the server keeps the answer`).toBe('agreed');
    reopened = topic?.needsReview === true;
  }
  await eventually(what, () => screen.chat.question(question.text).isAsked(), (asked) => asked === reopened, timeoutMs);
}

async function settledCount(screen: DiscoveryPage, topicId: string, answer: string): Promise<number> {
  const { brief } = await screen.backend!.read();
  expect(brief.topics.find((topic) => topic.id === topicId)?.state, 'the typed words are the answer').toMatchObject({ kind: 'agreed', answer });
  return brief.topics.filter((topic) => topic.state.kind === 'agreed' && topic.needsReview !== true).length;
}

async function twoAsked(screen: DiscoveryPage): Promise<BriefQuestion[]> {
  const openNow = async () => {
    const { brief } = await screen.backend!.read();
    const open = brief.topics.filter((topic) => topic.state.kind === 'open');
    return { open, questions: brief.questions.filter((question) => open.some((topic) => topic.id === question.topicId)) };
  };
  let { open, questions } = await openNow();
  for (let attempt = 0; attempt < 3 && questions.length < 2; attempt++) {
    const next = open.find((topic) => !questions.some((question) => question.topicId === topic.id))!;
    await screen.review.open();
    await screen.review.answerInChat(next.title);
    ({ open, questions } = await eventually(`${next.title} is asked`, openNow, (now) => now.questions.some((question) => question.topicId === next.id)));
    const added = questions.find((question) => question.topicId === next.id)!;
    await eventually(`${next.title} is asked in the chat`, () => screen.chat.question(added.text).isAsked(), (asked) => asked);
  }
  return questions.slice(0, 2);
}

async function topicQuestion(screen: DiscoveryPage, topicId: string): Promise<BriefQuestion> {
  const { brief } = await screen.backend!.read();
  const question = brief.questions.find((item) => item.topicId === topicId);
  if (question === undefined) throw new Error(`the brief asks no question about ${topicId}`);
  return question;
}

async function cardQuestion(screen: DiscoveryPage): Promise<BriefQuestion> {
  const state = await screen.backend!.read();
  const card = await screen.card.text();
  const question = state.brief.questions.find((item) => card.includes(item.text));
  if (question === undefined) throw new Error('the answer card shows no question of the real brief');
  expect(latestAsks(state.transcript), 'the card shows a question the AI just asked').toContain(question.id);
  expect(state.lastTurn, 'the chat names its newest turn, which is over').toEqual({ messageId: expect.any(String), running: false });
  return question;
}

async function firstCard(screen: DiscoveryPage): Promise<{ text: string; title: string; choices: string[] }> {
  if (!screen.backend) {
    const { questions, suggested } = GIVEN['first-reply'];
    return { text: questions.priority, title: GIVEN['mid-interview'].agreed[0].title, choices: [suggested, 'Fewer unfilled shifts'] };
  }
  const question = await cardQuestion(screen);
  const { brief } = await screen.backend.read();
  return {
    text: question.text,
    title: brief.topics.find((topic) => topic.id === question.topicId)!.title,
    choices: question.options.map((option) => option.label),
  };
}

function inView(box: { y: number; height: number }, bottom: number): boolean {
  return box.y >= 0 && box.y + box.height <= bottom + 0.5;
}

function revisionOf(text: string): number {
  const match = /Revision (\d+)/.exec(text);
  if (!match) throw new Error('the review shows no revision');
  return Number(match[1]);
}

async function expectQuestionShown(screen: DiscoveryPage, question: string, what: string): Promise<void> {
  await eventually(
    what,
    async () => {
      const log = await screen.conversationBox();
      const heading = await screen.chat.question(question).headingBox();
      return heading.y >= log.y - 0.5 && heading.y + heading.height <= log.y + log.height + 0.5;
    },
    (shown) => shown,
  );
}

atTest('AT-004.76', 'the phone chat shows the first question and one message box', { surface: 'ui', timeoutMs: { loop: 120_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const given = GIVEN['first-reply'];
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', pace: 'demo' }, async (screen) => {
      const header = await screen.progress.text();
      const project = screen.backend ? (await screen.backend.read()).project : SAMPLE_PROJECT;
      for (const part of [project.title, project.organizationName, TEXT.saveState.saved]) {
        expect(header, `the header shows ${part}`).toContain(part);
      }
      for (const testId of ['account-button', 'progress-label', 'open-questions', 'open-brief', 'header-review']) {
        expect(await screen.header.visible(testId), `${testId} is in the header`).toBe(true);
      }
      const topics = screen.backend ? (await screen.backend.read()).brief.topics.length : 6;
      expect(await screen.header.text('progress-label')).toBe(TEXT.topicsAnswered(0, topics));
      const secondary = await screen.header.style('open-brief', 'background-color');
      expect(await screen.header.style('header-review', 'background-color'), 'Review starts secondary').toBe(secondary);
      const first = await eventually('the first AI message', () => screen.chat.lastAssistantText(), (text) => text.length > 0);
      expect(first).toContain(given.filePhrase);
      const reply = await screen.composer.messageBox();
      expect(inView(reply, screen.height), 'the message box is on the first screen').toBe(true);
      expect(inView(await screen.firstReplyBox(), screen.height), 'the first AI message is on the first screen').toBe(true);
      const log = await screen.conversationBox();
      const intro = await screen.introBox();
      expect(
        intro.y >= log.y - 0.5 && intro.y + intro.height <= log.y + log.height + 0.5,
        'the intro line is in the chat on the first screen',
      ).toBe(true);
      const asked = screen.backend ? await cardQuestion(screen) : null;
      expect(await screen.card.text(), 'the first card shows the question the AI asked').toContain(asked?.text ?? given.questions.priority);
      const choices = asked ? Math.min(asked.options.length, 3) : 3;
      for (const testId of ['option-1', 'option-2', 'option-3'].slice(0, choices)) {
        expect(inView(await screen.card.choiceBox(testId), reply.y), `${testId} is above the message box without scrolling`).toBe(true);
      }
      if (!asked) expect(inView(await screen.card.choiceBox('option-1'), log.y + log.height), 'the first choice is fully inside the chat area').toBe(true);
      const firstChoice = asked?.options[0]!.label ?? given.suggested;
      await screen.card.tap('option-1');
      expect(await screen.composer.value(), 'a choice fills the message box').toBe(firstChoice);
      await screen.card.tap('not-sure');
      expect(await screen.composer.value(), 'I am not sure fills the message box').toBe(NAME.notSure);
      await screen.card.tap('option-1');
      const own = `${firstChoice}, mostly on Sundays`;
      await screen.composer.fill(own);
      expect(await screen.composer.value(), 'the NGO can edit the filled text').toBe(own);
      const before = await screen.chat.lastAssistantText();
      await screen.composer.press();
      await eventually('Send shows the answer in the chat', () => screen.chat.yourText(), (text) => text.includes(own));
      const waiting = await eventually('a waiting line shows', () => screen.thinking.text(), (text) => text.length > 0);
      expect([TEXT.thinking.next, TEXT.thinking.brief], 'the waiting line says what the AI is doing').toContain(waiting.trim());
      await eventually('the reply arrives', () => screen.chat.lastAssistantText(), (text) => text !== before, 15_000);
      await eventually('the waiting line goes', () => screen.thinking.visible(), (visible) => visible === false, 15_000);
      await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 15_000);
      const next = screen.backend ? await cardQuestion(screen) : null;
      const nextText = next?.text ?? given.questions.booking;
      expect(await screen.card.text(), 'the card shows the question the AI asked next').toContain(nextText);
      await screen.card.tap('not-sure');
      await screen.composer.press();
      const kept = await eventually('the kept-open answer shows', () => screen.chat.yourText(), (text) => text.includes(NAME.notSure));
      expect(kept, 'an unchanged not-sure send says it is free').toContain(TEXT.keptOpenReceipt);
      await eventually('the reply to the kept-open answer finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 15_000);
      const keptCard = screen.chat.question(nextText);
      expect(await keptCard.isAsked(), 'the kept-open question leaves the chat, so it cannot be sent again').toBe(false);
      if (!screen.backend) {
        const keptTitle = GIVEN['mid-interview'].agreed[1].title;
        expect(await screen.chat.lastAssistantText(), 'the reply names the question it kept open').toContain(`kept “${keptTitle}” open`);
        expect(
          await screen.chat.question(GIVEN['mid-interview'].next.question).isAsked(),
          'the booking rules question waits while who books shifts is kept open',
        ).toBe(false);
      }
      expect(await screen.composer.answering(), 'the message box moves on from the kept-open question').not.toBe(TEXT.answering(nextText));
      expect(await screen.questions.row(nextText), 'Questions lists the kept-open question as Not sure').toContain(QUESTION_STATUS.notSure);
      await screen.questions.answer(nextText);
      await eventually('Answer brings the kept-open question back', () => keptCard.isAsked(), (asked) => asked);
      expect(await screen.composer.answering(), 'the message box answers the question brought back').toBe(TEXT.answering(nextText));
      if (!screen.backend) {
        await screen.review.open();
        const rulesRow = await screen.review.openItem(GIVEN['mid-interview'].next.title);
        expect(rulesRow, 'the review does not say the NGO answered who books shifts').not.toContain('You said');
        expect(rulesRow, 'the booking rules reason assumes no answer about who books shifts').not.toMatch(/book themselves/i);
      }
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone' }, async (screen) => {
      const { choices } = await firstCard(screen);
      const typed = 'We mostly need Sunday evenings covered';
      await screen.composer.fill(typed);
      await screen.card.tap('option-1');
      expect(await screen.composer.value(), 'after a live first reply a suggestion keeps the typed words').toBe(`${choices[0]}. ${typed}`);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', storedOpening: true }, async (screen) => {
      const { text, choices } = await firstCard(screen);
      const typed = 'We mostly need Sunday evenings covered';
      await screen.composer.fill(typed);
      await screen.card.tap('option-2');
      expect(await screen.composer.value(), 'a suggestion goes first and the typed words stay after it').toBe(`${choices[1]}. ${typed}`);
      expect(await screen.chat.question(text).isPressed(choices[1]!), 'the tapped suggestion shows as chosen').toBe(true);
      await screen.card.tap('option-1');
      expect(await screen.composer.value(), 'another suggestion replaces the first and keeps the typed words').toBe(`${choices[0]}. ${typed}`);
      const edited = `${choices[0]}. Sunday evenings only`;
      await screen.composer.fill(edited);
      await screen.composer.press();
      await eventually('the edited words are sent as the answer', () => screen.chat.yourText(), (text) => text.includes(edited));
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', storedOpening: true }, async (screen) => {
      const [first, second] = screen.backend ? await twoAsked(screen) : [null, null];
      const firstText = first?.text ?? given.questions.priority;
      const [one, two] = first?.options.map((option) => option.label) ?? [given.suggested, 'Fewer unfilled shifts'];
      if (first) await screen.questions.answer(firstText);
      const typed = `${two} matter most on Sundays`;
      await screen.composer.fill(typed);
      await screen.chat.question(firstText).pick(one!);
      expect(await screen.composer.value(), 'typed words that start like a suggestion stay whole').toBe(`${one}. ${typed}`);
      await screen.chat.question(second?.text ?? given.questions.booking).pick(second?.options[0]!.label ?? 'Coordinators book shifts');
      await screen.chat.question(firstText).pick(two!);
      expect(await screen.composer.value(), 'the words typed for a question come back with its suggestion').toBe(`${two}. ${typed}`);
    });
    for (const viewport of SIZES) {
      await withDiscovery(ctx, { scenario: 'first-reply', viewport }, async (screen) => {
        expect(await screen.chat.logText(), 'the chat shows the request').toContain(TEXT.source.intake);
        expect(await screen.chat.requestChangedCount(), 'no pointer while The need is as requested').toBe(0);
        const edited = 'We coordinate 60 volunteers across four kitchens.';
        await screen.brief.open();
        await screen.brief.edit(TEXT.review.need);
        await screen.brief.fill(TEXT.review.need, edited);
        await screen.brief.save();
        await eventually('the brief saves the new need', () => screen.brief.text(), (text) => text.includes(edited));
        await screen.brief.back();
        const pointer = await eventually('the request points to the brief', () => screen.chat.requestChanged(), (text) => text.includes(TEXT.requestChanged));
        expect(pointer, 'the pointer offers Open your brief').toContain(TEXT.openYourBrief);
        const log = await screen.chat.logText();
        const request = log.slice(log.indexOf(TEXT.source.intake), log.indexOf(TEXT.requestChanged));
        expect(request, 'the request keeps its original words').toContain('We coordinate 45 volunteers');
        expect(request, 'the chat does not rewrite the request').not.toContain(edited);
        await screen.chat.openBriefFromRequest();
        await eventually('Open your brief opens the live brief', () => screen.brief.openVisible(), (open) => open);
        expect(await screen.brief.text(), 'the live brief shows the edited need').toContain(edited);
        await screen.brief.back();
        const later = 'Sunday evenings are the priority.';
        await screen.composer.fill(`${TEXT.source.intake}\n\n${later}`);
        await screen.composer.press();
        await eventually('the later reply shows', () => screen.chat.yourText(), (text) => text.includes(later));
        expect(await screen.chat.requestChangedCount(), 'only the original request points to the brief').toBe(1);
      });
    }
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone' }, async (screen) => {
      const { text } = await firstCard(screen);
      const note = 'check with the Saturday coordinator';
      expect(await screen.usage.line(), 'an empty box shows the usual free count').toBe(TEXT.usageLine.free(10, 10));
      await screen.composer.fill(note);
      await screen.card.tap('not-sure');
      expect(await screen.composer.value(), 'I am not sure goes first and the typed words stay as a note').toBe(`${NAME.notSure} ${note}`);
      expect(await screen.usage.line(), 'the usage line says the kept-open send has no charge').toBe(TEXT.usageLine.freeNoCharge(10, 10));
      await screen.composer.press();
      const kept = await eventually('the kept-open answer and its note show', () => screen.chat.yourText(), (text) => text.includes(note));
      expect(kept, 'a kept-open send with a note says it is free').toContain(TEXT.keptOpenReceipt);
      await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 15_000);
      expect(await screen.usage.line(), 'the kept-open send with a note used no free reply').toBe(TEXT.usageLine.free(10, 10));
      const row = await screen.questions.row(text);
      expect(row, 'the topic stays open as Not sure').toContain(QUESTION_STATUS.notSure);
      expect(row, 'Questions shows the note').toContain(`Note: ${note}`);
      await screen.questions.close();
      await screen.brief.open();
      expect(await screen.brief.text(), 'the brief shows Not sure yet with the note').toContain(TEXT.withNote(BRIEF_STATUS.notSure, note));
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone' }, async (screen) => {
      const { text: asked, title } = await firstCard(screen);
      await screen.card.tap('not-sure');
      await screen.composer.fill(`${NAME.notSure}Ask the board in March.\n\nAlso check with Sam.`);
      expect(await screen.usage.line(), 'a note typed straight after the tapped words keeps the send free').toBe(TEXT.usageLine.freeNoCharge(10, 10));
      await screen.composer.press();
      const kept = await eventually('the kept-open answer and its note show', () => screen.chat.yourText(), (text) => text.includes('Also check with Sam.'));
      expect(kept, 'a kept-open send with a two-paragraph note says it is free').toContain(TEXT.keptOpenReceipt);
      await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 15_000);
      await screen.brief.open();
      await screen.brief.edit(title);
      await screen.chat.question(asked).pick(NAME.notSure);
      expect(await screen.composer.sendDisabled(), 'clearing the note is a change that can be saved').toBe(false);
      await screen.composer.fill(`${NAME.notSure} Ask the board in March.\nAlso check with Sam.`);
      expect(await screen.composer.sendDisabled(), 'the same note again is no change').toBe(true);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', storedOpening: true }, async (screen) => {
      const { choices } = await firstCard(screen);
      await screen.card.tap('option-1');
      await screen.card.tap('option-2');
      expect(await screen.composer.value(), 'with no typed words, a suggestion replaces the earlier suggestion').toBe(choices[1]);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', pace: 'demo' }, async (screen) => {
      await screen.card.tap('option-1');
      await screen.composer.press();
      await screen.review.tapOpener();
      await eventually('a Review tap during the reply opens the review when the reply finishes', () => screen.review.readyVisible(), (open) => open, 15_000);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', pace: 'demo' }, async (screen) => {
      await screen.card.tap('option-1');
      await screen.composer.press();
      await screen.review.tapOpener();
      await screen.brief.open();
      await eventually('the review opens when the reply finishes', () => screen.review.readyVisible(), (open) => open, 15_000);
      expect(await screen.brief.openVisible(), 'no chat panel stays open over the review').toBe(false);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', pace: 'demo' }, async (screen) => {
      const first = screen.backend ? await cardQuestion(screen) : null;
      const priority = screen.chat.question(first?.text ?? given.questions.priority);
      await priority.pick(first?.options[0]!.label ?? given.suggested);
      await screen.composer.press();
      const typed = 'We also need a Sunday rota';
      await screen.composer.fill(typed);
      await expectAnswerLeaves(screen, { text: first?.text ?? given.questions.priority, topicId: first?.topicId ?? null }, 'the answered question leaves the chat', 15_000);
      await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.unsent), 15_000);
      expect(await screen.composer.value(), 'words typed during the reply stay in the box').toBe(typed);
      expect(await screen.composer.answering(), 'they answer an open question, not the one just answered').not.toBe(
        TEXT.answering(first?.text ?? given.questions.priority),
      );
      expect(await screen.composer.sendDisabled(), 'words typed during the reply can be sent').toBe(false);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone', pace: 'demo' }, async (screen) => {
      const title = GIVEN['mid-interview'].agreed[0].title;
      const edited = 'Cut the hours coordinators spend on the rota';
      await screen.card.tap(screen.backend ? 'option-1' : 'option-2');
      await screen.composer.press();
      await screen.brief.open();
      await screen.brief.edit(title);
      await screen.brief.fill(title, edited);
      await screen.brief.save();
      const answer = await eventually('the save answers', () => screen.brief.text(), (text) => text.includes(edited) || text.includes(TEXT.editDuringReply));
      await screen.brief.back();
      await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 15_000);
      await screen.brief.open();
      expect(
        answer.includes(TEXT.editDuringReply) || (await screen.brief.text()).includes(edited),
        'an edit saved during a reply survives it, or the NGO is told it was not saved',
      ).toBe(true);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone' }, async (screen) => {
      const real = screen.backend ? await twoAsked(screen) : null;
      const [firstText, secondText] = real ? real.map((question) => question.text) : [given.questions.priority, given.questions.booking];
      const priority = screen.chat.question(firstText!);
      const booking = screen.chat.question(secondText!);
      if (screen.backend) await screen.questions.answer(firstText!);
      await screen.composer.fill('Less paperwork');
      await screen.questions.answer(secondText!);
      expect(await screen.composer.answering(), 'Answer moves the message box to that question').toBe(TEXT.answering(secondText!));
      expect(await screen.composer.value(), 'the message box shows the draft of the question it answers').toBe('');
      await priority.writeOwn();
      expect(await screen.composer.answering(), 'Write my own moves the message box to its question').toBe(TEXT.answering(firstText!));
      expect(await screen.composer.value(), 'the earlier draft comes back with its question').toBe('Less paperwork');
      expect(await screen.composer.focused(), 'Write my own focuses the message box').toBe(true);
      expect(await priority.ownVisible(), 'the card opens no second text box').toBe(false);
      await screen.composer.fill('');
      await booking.writeOwn();
      expect(await screen.composer.answering()).toBe(TEXT.answering(secondText!));
      const typed = real?.[1]!.options[0]!.label ?? 'Volunteers book, the coordinator approves';
      await screen.composer.fill(typed);
      await screen.composer.send();
      await expectAnswerLeaves(screen, { text: secondText!, topicId: real?.[1]!.topicId ?? null }, 'typed words answer the question the message box names');
      expect(await priority.isAsked(), 'the question the box no longer names stays open').toBe(true);
    });
    await withDiscovery(ctx, { scenario: 'first-reply', viewport: 'phone' }, async (screen) => {
      const [first, second] = screen.backend ? await twoAsked(screen) : [null, null];
      const firstText = first?.text ?? given.questions.priority;
      const secondText = second?.text ?? given.questions.booking;
      const firstChoice = first?.options[0]!.label ?? given.suggested;
      const priority = screen.chat.question(firstText);
      await priority.pick(firstChoice);
      await screen.chat.question(secondText).pick(second?.options.at(-1)!.label ?? 'Coordinators book shifts');
      await priority.pick(firstChoice);
      await screen.composer.send();
      await expectAnswerLeaves(screen, { text: firstText, topicId: first?.topicId ?? null }, 'the answered question leaves the chat');
      expect(await screen.composer.answering(), 'the message box moves to the held answer').toBe(TEXT.answering(secondText));
      await expectQuestionShown(screen, secondText, 'after a reply the chat shows the held question the message box answers');
    });
    const mid = GIVEN['mid-interview'];
    for (const scenario of ['mid-interview', 'mid-interview-paid', 'daily-empty'] as const) {
      await withDiscovery(ctx, { scenario, viewport: 'phone' }, async (screen) => {
        expect(await screen.composer.answering(), `${scenario}: the message box names the question it answers`).toBe(TEXT.answering(mid.open[0].question));
        await expectQuestionShown(screen, mid.open[0].question, `${scenario}: the chat opens on the question the message box answers`);
      });
    }
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      const [rules, measure] = GIVEN['finish-open'].open;
      await screen.review.ready();
      await screen.review.back();
      await screen.chat.question(rules.question).pick(rules.suggested);
      expect(await screen.composer.answering()).toBe(TEXT.answering(rules.question));
      await screen.review.open();
      await screen.review.useSuggestion(rules.title);
      await eventually('Use the suggestion settles the question', () => screen.phoneReview.toastText(), (text) => text.length > 0);
      await screen.review.back();
      expect(await screen.composer.answering(), 'the message box leaves a question settled in the review').toBe(TEXT.answering(measure.question));
      await screen.composer.fill('Two hours a week');
      expect(await screen.composer.sendDisabled(), 'an answer to the open question can be sent').toBe(false);
      await screen.reload();
      const reloaded = await eventually('the message box names a question after a reload', () => screen.composer.answering(), (text) => text.length > 0, 15_000);
      expect(reloaded, 'after a reload the message box still names the open question').toBe(TEXT.answering(measure.question));
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      const typed = screen.backend ? mid.open[0].suggested : 'Our operations lead, with help from Sam';
      expect(await screen.composer.answering(), 'the message box names the question it answers').toBe(TEXT.answering(mid.open[0].question));
      await screen.composer.fill(typed);
      await screen.composer.send();
      const agreed = screen.backend ? await settledCount(screen, 'owner', typed) : 3;
      await eventually(
        'typed words answer the question the AI asked, as a tap does',
        () => screen.header.text('progress-label'),
        (label) => label === TEXT.topicsAnswered(agreed, 6),
      );
      const answering = await eventually('the message box moves to the next question', () => screen.composer.answering(), (text) => text !== TEXT.answering(mid.open[0].question));
      const next = [mid.open[1].question, mid.next.question].find((question) => TEXT.answering(question) === answering);
      expect(next, 'the message box answers a question the AI asked').toBeDefined();
      await expectQuestionShown(screen, next!, 'after a reply the chat shows the question the message box answers');
      await expectAnswerLeaves(screen, { text: mid.open[0].question, topicId: screen.backend ? 'owner' : null }, 'the answered question leaves the chat');
      await screen.brief.open();
      expect(await screen.brief.text(), 'the typed answer is in the brief').toContain(typed);
      await screen.brief.edit(mid.agreed[0].title);
      const priority = screen.chat.question(mid.agreed[0].question);
      await eventually('Edit shows the question to change', () => priority.isAsked(), (asked) => asked);
      const calls = await screen.modelCalls();
      await priority.pick('Fewer unfilled shifts');
      expect(await screen.composer.value(), 'the new choice fills the message box').toBe('Fewer unfilled shifts');
      await screen.composer.press();
      await screen.brief.open();
      await eventually(
        'Send saves the changed answer',
        () => screen.brief.text(),
        (text) => text.includes('Fewer unfilled shifts') && text.includes(TEXT.source.edit),
      );
      expect(await screen.modelCalls(), 'saving a change makes no model call').toEqual(calls);
      await screen.brief.back();
      expect(await screen.composer.value(), 'the message box empties after the change is saved').toBe('');
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      const rules = mid.next.title;
      await screen.brief.open();
      await screen.brief.edit(rules);
      await screen.brief.fill(rules, 'At most two shifts a week');
      await screen.brief.save();
      await eventually('the edit of a topic not asked yet is saved', () => screen.brief.text(), (text) => text.includes('At most two shifts a week'));
      expect(await screen.brief.hasEdit(rules), 'the edited topic can be edited again').toBe(true);
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      const [owner, info] = mid.open;
      await screen.questions.answer(info.question);
      expect(await screen.composer.answering(), 'Answer points the message box at that question').toBe(TEXT.answering(info.question));
      const typed = 'Name and phone, and an emergency contact';
      await screen.composer.fill(typed);
      await screen.composer.send();
      await expectAnswerLeaves(screen, { text: info.question, topicId: screen.backend ? 'info' : null }, 'typed words answer the question the NGO is on');
      expect(await screen.chat.question(owner.question).isAsked(), 'the other open question stays open').toBe(true);
      await screen.brief.open();
      expect(await screen.brief.text(), 'the typed answer is in the brief').toContain(typed);
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      const [owner, info] = mid.open;
      const infoCard = screen.chat.question(info.question);
      await infoCard.pick(NAME.notSure);
      await screen.chat.question(owner.question).pick(owner.other);
      expect(await screen.composer.answering(), 'the last choice moves the message box to its question').toBe(TEXT.answering(owner.question));
      expect(await screen.composer.value(), 'the message box shows only that choice').toBe(owner.other);
      expect(await infoCard.text(), 'the earlier choice stays on its own card').toContain(TEXT.heldDraft(NAME.notSure));
      expect(await infoCard.isPressed(NAME.notSure), 'a held choice Send will not send does not look chosen').toBe(false);
      expect(await screen.chat.question(owner.question).isPressed(owner.other), 'the choice in the message box looks chosen').toBe(true);
      const heldRow = await screen.questions.row(info.question);
      expect(heldRow, 'Questions does not call a held choice ready to send').not.toContain(QUESTION_STATUS.ready);
      expect(heldRow, 'Questions says the held choice is not sent yet').toContain(TEXT.heldDraft(NAME.notSure));
      expect(await screen.questions.row(owner.question), 'Questions calls the message box answer ready to send').toContain(QUESTION_STATUS.ready);
      await screen.questions.close();
      await screen.composer.send();
      const sent = await screen.chat.yourText();
      expect(sent, 'Send sends the answer the message box shows').toContain(owner.other);
      expect(sent, 'Send sends no answer the message box did not show').not.toContain(NAME.notSure);
      expect(await infoCard.isAsked(), 'the held question stays open').toBe(true);
      expect(await screen.composer.answering(), 'the message box moves to the held answer').toBe(TEXT.answering(info.question));
      expect(await screen.composer.value(), 'the held answer comes back to the message box').toBe(NAME.notSure);
      expect(await infoCard.isPressed(NAME.notSure), 'the answer in the message box looks chosen again').toBe(true);
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone', vetted: TIER !== 'loop' }, async (screen) => {
      const secondary = await screen.header.style('open-brief', 'background-color');
      expect(await screen.header.style('header-review', 'background-color'), 'Review is secondary while topics are open').toBe(secondary);
      for (const [index, open] of mid.open.entries()) {
        const asked = screen.backend ? await topicQuestion(screen, (['owner', 'info'] as const)[index]!) : null;
        const suggested = asked?.options.find((option) => option.id === asked.suggestedId) ?? asked?.options[0];
        await screen.chat.question(asked?.text ?? open.question).pick(suggested?.label ?? open.suggested);
        await screen.composer.send();
      }
      if (!screen.backend) await eventually('the next question is asked', () => screen.chat.question(mid.next.question).isAsked(), (asked) => asked);
      expect(await screen.header.style('header-review', 'background-color'), 'Review stays secondary with Booking rules open').toBe(secondary);
      for (let round = 0; screen.backend && round < 8 && (await screen.card.count()) > 0; round += 1) {
        await screen.card.tap('option-1');
        await screen.composer.press();
        await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.saved), 30_000);
      }
      const left = screen.backend ? 0 : await screen.card.count();
      for (let index = 0; index < left; index += 1) {
        await screen.card.tap('option-1');
        if (index === 1) {
          await eventually('the last free reply brings the notice', () => screen.fuelNotice.visible(), (open) => open);
          await screen.fuelNotice.go();
        }
        await screen.composer.send();
      }
      await eventually(
        'Review becomes primary once every topic is answered or kept open and the key topics are agreed',
        () => screen.header.style('header-review', 'background-color'),
        (color) => color !== secondary,
      );
      expect(await screen.progress.text()).toContain(TEXT.readyToReview);
      await eventually('the ready invitation replaces the message box', () => screen.ready.visible(), (open) => open);
      expect((await screen.ready.text()).trim(), 'the invitation names the Review button a phone shows').toBe(TEXT.readyInvite(TEXT.headerReview));
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      await screen.review.back();
      const left = await screen.card.count();
      for (let index = left; index > 0; index -= 1) {
        await screen.card.tap('not-sure');
        await screen.composer.press();
        await eventually('the kept-open question leaves the chat', () => screen.card.count(), (count) => count < index, 15_000);
      }
      await eventually('with no question left in the chat the ready invitation shows', () => screen.ready.visible(), (open) => open);
      expect(await screen.composer.messageCount(), 'no message box is left without a question to answer').toBe(0);
    });
  },
});

atTest('AT-004.77', 'the usage line always counts the free replies left and Reply limits stays one tap away', { surface: 'ui', timeoutMs: { loop: 120_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const fuelBar = (fields: { available: number; allocation: number; settled: number }): number => {
      const usage = screenUsage({
        daily_left: 0, daily_grant: 10, available_micros: fields.available, reserved_micros: 0, allocation_micros: fields.allocation,
        settled_micros: fields.settled, hold_micros: 100_000, next_reply: 'paid', next_reset_at: '2026-12-11T00:00:00.000Z',
      });
      const line = usage === null ? null : usageLine(usage, true, false);
      return line?.kind === 'fuel' ? line.fill : -1;
    };
    expect(fuelBar({ available: 1_600_000, allocation: 0, settled: 0 }), 'with no allocation reported, $1.60 left fills the fuel bar').toBe(1);
    expect(fuelBar({ available: 1_600_000, allocation: 10_000_000, settled: 8_400_000 }), 'the bar shows the share of fuel left').toBeCloseTo(0.16, 5);
    expect(fuelBar({ available: 100_000, allocation: 50_000_000, settled: 49_900_000 }), 'with little fuel left a sliver of the bar stays filled').toBeGreaterThanOrEqual(0.05);
    for (const viewport of SIZES) {
      await withDiscovery(ctx, { scenario: 'first-reply', viewport }, async (screen) => {
        expect(await screen.usage.inChat(), 'no usage card sits in the chat').toBe(0);
        expect(await screen.usage.line(), 'with all 10 free replies left the line still counts them').toBe(TEXT.usageLine.free(10, 10));
        expect(await screen.usage.lineCount(), 'one usage line shows').toBe(1);
        expect(await screen.chat.logText(), 'no usage text shows in the conversation').not.toContain('left today');
        await screen.limits.openFromLine();
        expect(await screen.usage.freeShare(), 'with 10 of 10 free replies left the free part is full').toBeCloseTo(1, 1);
        expect(await screen.usage.partsGap(), 'the free part and the fuel part read as two parts').toBeGreaterThan(2);
        await screen.limits.back();
      });
      await withDiscovery(ctx, { scenario: 'mid-interview', viewport }, async (screen) => {
        expect(await screen.usage.inChat(), 'no usage card sits above the message box').toBe(0);
        expect(await screen.usage.line(), 'the usage line gives the free replies left').toBe(TEXT.usageLine.free(3, 10));
        const line = await screen.usage.lineBox();
        const box = await screen.composer.messageBox();
        expect(line.y + line.height, 'the usage line sits above the message box').toBeLessThanOrEqual(box.y + 0.5);
        const draft = 'Our operations lead, with help from Sam';
        await screen.composer.fill(draft);
        await screen.limits.openFromLine();
        const panel = await screen.limits.box();
        if (viewport === 'phone') {
          await eventually(
            'Reply limits is full screen on a phone',
            () => screen.limits.box(),
            (box) => box.width >= screen.width - 1 && box.height >= screen.height - 1,
          );
        } else {
          const chat = await screen.conversationBox();
          expect(panel.x, 'Reply limits sits beside the chat on desktop').toBeGreaterThanOrEqual(chat.x + chat.width - 1);
        }
        const values = await screen.limits.text();
        for (const part of [TEXT.limitsHeadline(3), 'Free today', '3 of 10', 'Project credit', TEXT.limitsFuel, 'Free replies reset at midnight UTC']) {
          expect(values, `Reply limits shows ${part}`).toContain(part);
        }
        expect(await screen.usage.barCount(), 'Reply limits shows the usage bar').toBe(1);
        expect(await screen.usage.freeShare(), 'with 3 of 10 free replies left the free part is three tenths full').toBeCloseTo(0.3, 1);
        await screen.limits.back();
        expect(await screen.composer.value(), 'Back to chat keeps the draft').toBe(draft);
        await screen.account.open();
        expect(await screen.account.offersLimits(), 'Settings holds no Reply limits row').toBe(false);
        await screen.account.close();
        await screen.review.open();
        await screen.account.open();
        expect(await screen.account.offersLimits(), 'Settings on the review holds no Reply limits row').toBe(false);
        await screen.account.close();
        await screen.review.back();
        expect(await screen.composer.value(), 'the chat keeps the draft').toBe(draft);
      });
      await withDiscovery(ctx, { scenario: 'daily-empty', viewport }, async (screen) => {
        expect(await screen.usage.line(), 'with no free replies left the line says so').toContain('No free replies left today');
        expect(await screen.usage.inChat()).toBe(0);
        const mid = GIVEN['mid-interview'];
        const held = screen.chat.question(mid.open[0].question);
        await held.pick(mid.open[0].suggested);
        expect(await screen.composer.sendDisabled(), 'with no free replies and no fuel an answer cannot be sent').toBe(true);
        await screen.chat.question(mid.open[1].question).pick(NAME.notSure);
        expect(await screen.composer.sendDisabled(), 'keeping a question open is free, even beside an answer that must wait').toBe(false);
        if (viewport === 'desktop') {
          expect(await screen.composer.sendNote(), 'the reply box says only the kept-open answer goes').toBe(TEXT.keptOpenOnly(1));
        } else {
          expect(await screen.composer.sendNote(), 'the phone box sends only the kept-open answer it shows, so it needs no note').toBe('');
        }
        await screen.composer.press();
        const kept = await eventually('the kept-open answer shows', () => screen.chat.yourText(), (text) => text.includes(TEXT.keptOpenReceipt));
        expect(kept, 'the answer that must wait is not sent').not.toContain(mid.open[0].suggested);
        if (screen.backend) {
          const keptId = (await screen.backend.read()).brief.questions.find((question) => question.text === mid.open[1].question)?.id ?? null;
          await replyWithAnswerSettles(screen, keptId, 'the kept-open answer');
        }
        await eventually('the reply finishes', () => held.isAsked(), (asked) => asked);
        expect(await held.isPressed(mid.open[0].suggested), 'the answer that must wait stays as a draft').toBe(true);
        expect(await screen.composer.sendDisabled(), 'the waiting answer still cannot be sent').toBe(true);
      });
      if (viewport === 'phone') {
        await withDiscovery(ctx, { scenario: 'daily-empty', viewport }, async (screen) => {
          const mid = GIVEN['mid-interview'];
          const draft = 'Our operations lead, with help from Sam';
          await screen.composer.fill(draft);
          await screen.chat.question(mid.open[1].question).pick(NAME.notSure);
          await screen.composer.press();
          await eventually('the kept-open answer shows', () => screen.chat.yourText(), (text) => text.includes(TEXT.keptOpenReceipt));
          await eventually('the typed draft returns to the message box', () => screen.composer.value(), (value) => value === draft);
          expect(await screen.composer.answering(), 'the draft still answers its question').toBe(TEXT.answering(mid.open[0].question));
        });
      }
    }
    if (TIER !== 'loop') throw new CapabilityPending([AWAITED.projectFuelCheckout]);
    for (const viewport of SIZES) {
      if (viewport === 'phone') {
        await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport }, async (screen) => {
          await screen.fuelNotice.go();
          const fuel = fuelIn(await screen.usage.line());
          const [owner, info] = GIVEN['mid-interview-paid'].open;
          await screen.chat.question(owner.question).pick(owner.other);
          expect(await screen.usage.line(), 'an answer in the box uses fuel').toBe(TEXT.usageLine.fuel(fuel));
          await screen.chat.question(info.question).pick(NAME.notSure);
          expect(await screen.usage.line(), 'on a fresh load the line follows the kept-open send').toBe(TEXT.usageLine.fuelFree(fuel));
          await screen.composer.press();
          const kept = await eventually('the kept-open answer shows', () => screen.chat.yourText(), (text) => text.includes(TEXT.keptOpenReceipt));
          expect(kept, 'the answer held on its card is not sent').not.toContain(owner.other);
          await eventually('the reply finishes', () => screen.progress.text(), (text) => text.includes(TEXT.saveState.unsent), 15_000);
          expect(await screen.usage.line(), 'keeping a question open spends no fuel').toBe(TEXT.usageLine.fuel(fuel));
          expect(await screen.composer.value(), 'the held answer comes back to the message box').toBe(owner.other);
          expect(await screen.composer.sendText(), 'Send names no price').toBe(TEXT.send);
        });
        await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport, pace: 'demo' }, async (screen) => {
          const [owner] = GIVEN['mid-interview-paid'].open;
          const keptOpen = async () => Number(/(\d+) kept open/.exec(await screen.progress.text())?.[1] ?? 0);
          const keptBefore = await keptOpen();
          await screen.chat.question(owner.question).pick(NAME.notSure);
          await screen.composer.press();
          expect(await screen.composer.value(), 'a sent answer does not come back as a draft').toBe('');
          await eventually('the sent answer keeps its question open', keptOpen, (count) => count === keptBefore + 1);
          await screen.reload();
          await eventually('the kept-open answer is in the chat', () => screen.chat.yourText(), (text) => text.includes(TEXT.keptOpenReceipt));
          expect(await screen.composer.value(), 'after a reload the sent answer is still not a draft').toBe('');
        });
        await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport, pace: 'demo' }, async (screen) => {
          const [owner] = GIVEN['mid-interview-paid'].open;
          const dollars = (text: string, pattern = /\$(\d+\.\d\d)/) => Number(pattern.exec(text)?.[1]);
          await screen.fuelNotice.go();
          const before = dollars(await screen.usage.line());
          await screen.chat.question(owner.question).pick(owner.other);
          await screen.composer.press();
          await screen.limits.openFromLine();
          const during = await screen.limits.text();
          const sampleHold = 0.25;
          expect(during, 'Reply limits names no per-reply price').not.toMatch(/per reply|hold/i);
          expect(dollars(during), 'while a paid reply is in flight the shown fuel excludes its hold').toBeCloseTo(before - sampleHold, 2);
        });
      }
      await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport }, async (screen) => {
        await screen.fuelNotice.go();
        const [owner, info] = GIVEN['mid-interview-paid'].open;
        const infoCard = screen.chat.question(info.question);
        await screen.chat.question(owner.question).pick(owner.other);
        await screen.composer.send();
        await infoCard.pick(info.suggested);
        await screen.composer.send();
        await screen.brief.open();
        await screen.brief.edit(owner.title);
        const ownerCard = screen.chat.question(owner.question);
        await ownerCard.pick(owner.suggested);
        await ownerCard.saveChange();
        const card = await eventually('the dependent answer needs review', () => infoCard.text(), (text) => text.includes(BRIEF_STATUS.needsReview));
        expect(card, 'the card says which change it depends on').toContain(TEXT.review.reopenedBy(owner.title));
        const fuel = fuelIn(await screen.usage.line());
        const calls = await screen.modelCalls();
        await infoCard.pick(info.suggested);
        expect(await screen.usage.line(), 'the line says keeping the answer costs nothing').toBe(TEXT.usageLine.fuelFree(fuel));
        await screen.composer.press();
        await eventually('the kept answer shows', () => screen.chat.yourText(), (text) => text.includes(TEXT.keptAnswer(info.title, info.suggested)));
        await eventually('the reviewed answer leaves the chat', () => infoCard.isAsked(), (asked) => !asked);
        expect(await screen.modelCalls(), 'keeping the answer makes no model call').toEqual(calls);
        expect(await screen.usage.line(), 'keeping the answer spends no fuel').toBe(TEXT.usageLine.fuel(fuel));
      });
      await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport }, async (screen) => {
        const notice = await screen.fuelNotice.text();
        expect(notice, 'with the free replies used, one notice says so').toContain(TEXT.fuelSwitch.title(10));
        expect(notice, 'the notice names the fuel left and that free replies come back').toContain(TEXT.fuelSwitch.body('$1.60'));
        expect(await screen.usage.lineCount(), 'the notice stands in for the usage line').toBe(0);
        expect(await screen.composer.sendText(), 'Send names no price').toBe(TEXT.send);
        await screen.fuelNotice.go();
        expect(await screen.fuelNotice.visible(), 'Continue with project credit hides the notice').toBe(false);
        const line = await screen.usage.line();
        expect(line, 'in paid mode the line says fuel is in use and shows the fuel left').toBe(TEXT.usageLine.fuel('$1.60'));
        expect(await screen.usage.fuelBarCount(), 'a small fuel bar sits on the line').toBe(1);
        expect(await screen.usage.fuelBarLabel(), 'the bar names the fuel left').toBe(TEXT.fuelBar('$1.60'));
        const lineBox = await screen.usage.lineBox();
        expect(lineBox.y + lineBox.height, 'the fuel line sits above the message box').toBeLessThanOrEqual((await screen.composer.messageBox()).y + 0.5);
        await screen.reload();
        expect(await screen.usage.line(), 'after a reload the fuel line is back').toBe(line);
        expect(await screen.fuelNotice.visible(), 'the notice shows once a day').toBe(false);
        expect(await screen.usage.inChat()).toBe(0);
        await screen.limits.openFromLine();
        const values = await screen.limits.text();
        expect(values, 'Reply limits shows the project credit').toContain('Project credit');
        expect(values, 'Reply limits offers no Add fuel button: top-ups happen in the account').not.toContain('Add fuel');
        expect(values, 'Reply limits says in plain words how fuel is used').toContain(TEXT.limitsFuel);
        expect(values, 'Reply limits names the clock the free replies reset on').toContain(TEXT.limitsReset(''));
        expect(values, 'Reply limits names no per-reply price').not.toMatch(/per reply|hold/i);
        await screen.limits.back();
        const mid = GIVEN['mid-interview-paid'];
        await screen.chat.question(mid.open[0].question).pick(NAME.notSure);
        expect(await screen.usage.line(), 'the line follows the free send').toBe(TEXT.usageLine.fuelFree('$1.60'));
        await screen.chat.question(mid.open[1].question).pick(mid.open[1].suggested);
        expect(await screen.composer.sendText(), 'with an answer in it Send still names no price').toBe(TEXT.send);
        expect(await screen.usage.line(), 'the line follows the paid send').toBe(TEXT.usageLine.fuel('$1.60'));
        const draft = 'Name and phone, and an emergency contact';
        await screen.composer.fill(draft);
        await screen.limits.openFromLine();
        await screen.limits.back();
        expect(await screen.composer.value(), 'Reply limits and Back to chat keep the draft').toBe(draft);
      });
      await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport }, async (screen) => {
        const [owner] = GIVEN['mid-interview-paid'].open;
        await screen.chat.question(owner.question).pick(owner.suggested);
        expect(await screen.fuelNotice.visible(), 'the notice asks before fuel is used').toBe(true);
        expect(await screen.composer.sendDisabled(), 'while the notice is open a paid reply waits for a choice').toBe(true);
        await screen.fuelNotice.wait();
        expect(await screen.usage.line(), 'Wait until tomorrow says free replies come back and the draft stays').toBe(TEXT.usageLine.fuelWait(''));
        expect(await screen.composer.sendDisabled(), 'after Wait until tomorrow a paid reply stays blocked').toBe(true);
        await screen.reload();
        expect(await screen.fuelNotice.visible(), 'the choice holds for the rest of the day').toBe(false);
        expect(await screen.usage.line(), 'after a reload the line still waits for tomorrow').toBe(TEXT.usageLine.fuelWait(''));
        expect(await screen.composer.sendDisabled(), 'after a reload a paid reply stays blocked').toBe(true);
        await screen.usage.useFuel();
        expect(await screen.usage.line(), 'Use project credit instead switches to project credit').toBe(TEXT.usageLine.fuel('$1.60'));
        expect(await screen.composer.sendDisabled(), 'after Use project credit instead the reply can be sent').toBe(false);
        const reply = await screen.composer.send();
        expect(reply, 'a paid reply ends with no cost line').not.toMatch(/\$\d|AI usage|platform fee/);
        expect(reply, 'a paid reply does not say it was free').not.toContain(TEXT.freeReceipt);
        await eventually('the fuel line drops by what the reply used', () => screen.usage.line(), (line) => line === TEXT.usageLine.fuel('$1.35'));
        expect(await screen.fuelNotice.visible(), 'a paid reply does not bring the notice back').toBe(false);
        await screen.limits.openFromLine();
        expect(await screen.limits.text(), 'Reply limits shows the fuel used today').toContain(TEXT.usedToday('$0.25'));
        await screen.limits.back();
      });
    }
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'desktop' }, async (screen) => {
      for (const [index, note] of ['Sundays are the hardest', 'Most volunteers are retired', 'Coordinators work part time'].entries()) {
        expect(await screen.fuelNotice.visible(), 'no notice while free replies are left').toBe(false);
        await screen.composer.fill(note);
        await screen.composer.press();
        if (index < 2) await eventually('the free count drops', () => screen.usage.line(), (line) => line === TEXT.usageLine.free(2 - index, 10));
      }
      await eventually('using the last free reply brings the notice', () => screen.fuelNotice.visible(), (open) => open);
      expect(await screen.fuelNotice.text(), 'the notice names the fuel left').toContain(TEXT.fuelSwitch.body('$10.00'));
      expect(await screen.composer.sendText(), 'Send names no price').toBe(TEXT.send);
      await screen.composer.fill('Sundays need two drivers');
      expect(await screen.composer.sendDisabled(), 'a paid reply waits until the NGO chooses').toBe(true);
      await screen.fuelNotice.go();
      expect(await screen.composer.sendDisabled(), 'Continue with project credit lets the reply go').toBe(false);
    });
    await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport: 'phone' }, async (screen) => {
      await screen.fuelNotice.go();
      const [owner] = GIVEN['mid-interview-paid'].open;
      await screen.chat.question(owner.question).pick(owner.suggested);
      await screen.composer.send();
      await eventually('the paid reply is counted', () => screen.usage.line(), (line) => line === TEXT.usageLine.fuel('$1.35'));
      await screen.nextUtcDay();
      await screen.reload();
      await screen.fuelNotice.go();
      await screen.limits.openFromLine();
      expect(await screen.limits.text(), 'a new UTC day starts with no fuel used').toContain(TEXT.usedToday('$0.00'));
    });
    await withDiscovery(ctx, { scenario: 'mid-interview-paid', viewport: 'phone' }, async (screen) => {
      const [owner] = GIVEN['mid-interview-paid'].open;
      await screen.chat.question(owner.question).pick(NAME.notSure);
      expect(await screen.fuelNotice.visible(), 'the notice is still open').toBe(true);
      expect(await screen.composer.sendNote(), 'before sending, the kept-open answer reads as free').toContain('no charge');
      expect(await screen.composer.sendDisabled(), 'a free answer can go while the notice is open').toBe(false);
      await screen.composer.press();
      await eventually('the kept-open answer is sent', () => screen.chat.yourText(), (text) => text.includes(TEXT.keptOpenReceipt));
      expect(await screen.fuelNotice.text(), 'keeping a question open spends no fuel').toContain(TEXT.fuelSwitch.body('$1.60'));
    });
  },
});

atTest('AT-004.78', 'the phone review shows the brief first and keeps the status', { surface: 'ui', timeoutMs: { loop: 180_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const given = GIVEN['finish-open'];
    const [rules, measure] = given.open;
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      for (const open of GIVEN['mid-interview'].open) {
        await screen.chat.question(open.question).writeOwn();
        await screen.composer.fill(open.suggested);
        await screen.composer.send();
      }
      await screen.review.open();
      const text = await screen.review.text();
      expect(text, 'the contact details answer asks for the data acknowledgment').toContain(TEXT.ack.data);
      await screen.review.tick(TEXT.ack.reviewed(revisionOf(text)));
      await screen.review.tick(TEXT.ack.gaps(2));
      expect(await screen.review.finishDisabled(), 'Finish chat waits for the data acknowledgment').toBe(true);
      await screen.review.tick(TEXT.ack.data);
      expect(await screen.review.finishDisabled(), 'the data acknowledgment completes the review').toBe(false);
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      expect(await screen.review.title(), 'before finishing the title asks for a review').toBe(TEXT.review.heading.open);
      const need = await screen.review.sectionBox('The need');
      expect(need.y, 'the brief comes before the open questions').toBeLessThan((await screen.review.openBox()).y);
      for (const title of ['The need', ...given.agreed.map((item) => item.title)]) {
        expect(await screen.review.hasEdit(title), `${title} has Edit`).toBe(true);
      }
      expect(await screen.phoneReview.jumpText()).toBe(TEXT.review.openJump(2));
      await screen.phoneReview.jump();
      await eventually(
        'the jump shows the open questions with their heading',
        () => screen.phoneReview.openHeadingBox(),
        (box) => inView(box, screen.height),
      );
      for (const [item, importance] of [[rules, IMPORTANCE.needed], [measure, IMPORTANCE.suggested]] as const) {
        const row = await screen.review.openItem(item.title);
        expect(row, `${item.title} says Still to decide`).toContain(TEXT.review.stillToDecide);
        expect(row, `${item.title} shows its importance`).toContain(importance);
        expect(row, `${item.title} shows why it matters`).toContain(item.why);
        expect(row, `${item.title} shows its suggestion`).toContain(`Suggested: ${item.suggested}`);
      }
      await screen.review.tick(TEXT.ack.reviewed(given.revision));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.useSuggestion(measure.title);
      expect(
        await eventually('Use the suggestion confirms it', () => screen.phoneReview.toastText(), (text) => text.length > 0),
      ).toBe(TEXT.review.added(measure.title));
      for (const ack of [TEXT.ack.reviewed(given.revision + 1), TEXT.ack.gaps(1), TEXT.ack.data]) {
        expect(await screen.review.ticked(ack), `Use the suggestion clears: ${ack}`).toBe(false);
      }
      await screen.review.tick(TEXT.ack.reviewed(given.revision + 1));
      await screen.review.tick(TEXT.ack.data);
      await screen.phoneReview.undo();
      await eventually('Undo returns the question to the open list', () => screen.review.openItem(measure.title), (row) => row.includes(TEXT.review.stillToDecide));
      expect(await screen.phoneReview.toastText(), 'Undo removes the confirmation').toBe('');
      const undone = revisionOf(await screen.review.text());
      expect(undone, 'Undo makes a new revision and reuses no number').toBeGreaterThan(given.revision + 1);
      for (const ack of [TEXT.ack.reviewed(undone), TEXT.ack.gaps(2), TEXT.ack.data]) {
        expect(await screen.review.ticked(ack), `Undo back to the content reviewed before the suggestion keeps: ${ack}`).toBe(true);
      }
      expect(await screen.modelCalls(), 'the review makes no model call').toEqual([]);
      await screen.review.answerInChat(rules.title);
      const question = screen.chat.question(rules.question);
      await eventually('Answer in chat opens the chat on that question', () => question.isAsked(), (asked) => asked);
      await eventually('Answer in chat focuses the question', () => question.hasFocus(), (focused) => focused);
      expect(await screen.composer.answering(), 'the message box answers the question from the review').toBe(TEXT.answering(rules.question));
      await screen.review.open();
      const revision = revisionOf(await screen.review.text());
      await screen.review.tick(TEXT.ack.reviewed(revision));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.finish();
      await eventually('the status screen shows', () => screen.status.visible(), (visible) => visible);
      expect(await screen.status.text()).toContain(TEXT.review.statusSaved);
      expect(await screen.review.title(), 'after finishing the title says the brief is saved').toMatch(
        new RegExp(`^${TEXT.review.heading.saved} · Revision \\d+$`),
      );
      expect(await screen.review.landmark(), 'the page is named for its state').toBe(TEXT.review.heading.saved);
      expect(await screen.status.has('see-brief'), 'the status screen offers See your brief').toBe(true);
      await screen.status.seeBrief();
      expect(await screen.status.bannerText(), 'the reopened brief keeps its saved status').toContain(TEXT.review.savedBanner);
      await screen.review.edit(TEXT.review.need);
      await screen.review.fill(TEXT.review.need, `${given.need} Some volunteers need a printed rota.`);
      await screen.review.save(TEXT.review.need);
      const edited = await eventually('the edit makes a new revision', async () => revisionOf(await screen.review.text()), (next) => next > revision);
      const retick = TEXT.review.changeNote(edited, TEXT.review.need, [TEXT.review.boxes.reviewed]);
      expect(await screen.review.text(), 'a change after finishing asks for a new tick').toContain(retick);
      const withJumpBar = await screen.review.scrollAreaBox();
      await screen.review.goToFinish();
      expect(await screen.review.scrollAreaBox(), 'hiding the jump bar does not move the page under a tap').toEqual(withJumpBar);
      await screen.review.tick(TEXT.ack.reviewed(edited));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.finish();
      await eventually('finishing again shows the status screen', () => screen.status.visible(), (visible) => visible);
      expect(await screen.status.text(), 'finishing again says the brief is saved').toContain(TEXT.review.statusSaved);
      await screen.backend?.vet();
      await expectPublish(screen, given);
      await screen.status.seeBrief();
      expect(await screen.status.bannerText(), 'the reopened brief keeps its published status').toContain(TEXT.review.publishedBanner);
      expect(await screen.review.title(), 'after publishing the title says the brief is published').toBe(TEXT.review.heading.published);
      expect(await screen.review.text(), 'the confirmed brief asks for no new tick').not.toContain(retick);
      await screen.status.backToStatus();
      expect(await screen.status.text(), 'the status stays published').toContain(TEXT.review.statusPublished);
      await screen.status.seeBrief();
      await screen.review.edit(TEXT.review.need);
      await screen.review.fill(TEXT.review.need, `${given.need} Two kitchens open on Sundays.`);
      await screen.review.save(TEXT.review.need);
      const changed = await eventually('an edit after publishing makes a new revision', async () => revisionOf(await screen.review.text()), (next) => next > edited);
      expect(await screen.review.title(), 'an edit after publishing keeps the published status').toBe(TEXT.review.heading.published);
      expect(await screen.review.text(), 'the review says the change goes live when it is confirmed').toContain(TEXT.review.publishedChange(SCREEN.finish.name));
      if (!screen.backend) {
        await screen.match.open();
        const live = await screen.match.text();
        expect(live, 'Volunteer match shows the brief volunteers see').toContain(TEXT.review.statusPublishedChip);
        expect(live, 'volunteers still see the confirmed wording').toContain(`${given.need} Some volunteers need a printed rota.`);
        expect(live, 'an unconfirmed edit is not live for volunteers').not.toContain('Two kitchens open on Sundays.');
        for (const file of given.files) {
          expect(live, `Volunteer match lists ${file.name}, as the preview did`).toContain(file.name);
          for (const fact of file.facts) expect(live, `Volunteer match shows what the AI took from ${file.name}`).toContain(fact);
        }
        await screen.match.viewBrief();
      }
      await screen.review.tick(TEXT.ack.reviewed(changed));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.finish();
      await eventually('confirming the change shows the status screen', () => screen.status.visible(), (visible) => visible);
      expect(await screen.status.text(), 'after confirming the change the project stays published').toContain(TEXT.review.statusPublished);
      if (!screen.backend) {
        await screen.match.open();
        expect(await screen.match.text(), 'a confirmed change goes live for volunteers').toContain(`${given.need} Two kitchens open on Sundays.`);
      }
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      await screen.review.tick(TEXT.ack.reviewed(given.revision));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.finish();
      await screen.status.seeBrief();
      expect(await screen.review.buttonCount(TEXT.review.removeLabel(given.label)), 'a saved brief offers no label removal it would refuse').toBe(0);
      await screen.review.useSuggestion(measure.title);
      await eventually(
        'Use the suggestion on a saved brief saves it as an edit',
        () => screen.review.sectionText(measure.title),
        (text) => text.includes(measure.suggested),
      );
      expect(await screen.review.text(), 'the saved brief takes the suggestion without a refusal').not.toContain(TEXT.finishedClosed);
      expect(await screen.review.title(), 'the edit reopens the brief for a new confirmation').toBe(TEXT.review.heading.open);
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      const owner = given.agreed[2];
      const info = given.agreed[3];
      await screen.review.useSuggestion(measure.title);
      await eventually('Use the suggestion offers Undo', () => screen.phoneReview.undoVisible(), (visible) => visible);
      await screen.review.removeLabel(given.label);
      await eventually('a later change hides the Undo it can no longer apply', () => screen.phoneReview.undoVisible(), (visible) => !visible);
      const ticked = revisionOf(await screen.review.text());
      await screen.review.tick(TEXT.ack.reviewed(ticked));
      await screen.review.tick(TEXT.ack.gaps(1));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.edit(owner.title);
      await screen.review.fill(owner.title, `${owner.answer}, with Sam as backup`);
      await screen.review.save(owner.title);
      const row = await eventually(
        'the change reopens the dependent topic',
        () => screen.review.openItem(info.title),
        (text) => text.includes(TEXT.review.neededToFinish),
      );
      expect(row, 'the reopened topic says which change reopened it').toContain(TEXT.review.reopenedBy(owner.title));
      expect(row, 'the reopened topic shows its current answer').toContain(info.answer);
      const boxes = TEXT.review.boxes;
      expect(await screen.review.text(), 'the note names every box the change cleared').toContain(
        TEXT.review.changeNote(revisionOf(await screen.review.text()), owner.title, [boxes.reviewed, boxes.gaps, boxes.data]),
      );
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      await screen.review.answerInChat(measure.title);
      const question = screen.chat.question(measure.question);
      await eventually('Answer in chat opens the chat on that question', () => question.isAsked(), (asked) => asked);
      await question.pick('Two hours a week');
      await screen.composer.send();
      await screen.review.open();
      expect(
        await screen.review.sectionText(measure.title),
        'an answer from the chat names the round it was given in, after round 5 of the brief',
      ).toContain(TEXT.source.chat(6));
    });
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      await addRota(screen);
      await screen.review.open();
      const reading = revisionOf(await screen.review.text());
      await screen.review.tick(TEXT.ack.reviewed(reading));
      const landed = await eventually(
        'the facts from the file make a new revision',
        async () => revisionOf(await screen.review.text()),
        (next) => next > reading,
        8_000,
      );
      expect(await screen.review.ticked(TEXT.ack.reviewed(landed)), 'facts from a file clear the review tick').toBe(false);
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      await screen.review.tick(TEXT.ack.reviewed(given.revision));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.finish();
      await eventually('the status screen shows', () => screen.status.visible(), (visible) => visible);
      await screen.backend?.vet();
      await screen.status.findVolunteer();
      await screen.status.publish();
      await screen.review.back();
      expect(await screen.composer.messageCount(), 'the finished chat has no message box').toBe(0);
      expect(await screen.card.count(), 'the finished chat shows no question to answer').toBe(0);
      expect(await screen.chatText(), 'the finished chat says it takes no replies and where to answer').toContain(TEXT.chatClosed(true));
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'landscape' }, async (screen) => {
      await screen.review.ready();
      await screen.review.goToFinish();
      await screen.review.tick(TEXT.ack.reviewed(given.revision));
      await screen.review.tick(TEXT.ack.gaps(2));
      await screen.review.tick(TEXT.ack.data);
      await screen.review.finish();
    });
    const confirmed = GIVEN['confirmed-tier-1'];
    await withDiscovery(ctx, { scenario: 'confirmed-tier-1', viewport: 'desktop' }, async (screen) => {
      await eventually('the status screen shows', () => screen.status.visible(), (visible) => visible);
      await screen.backend?.vet();
      const agreedOnServer = (item: { title: string }) => screen.backend !== undefined && KEY_TOPICS.some((topic) => topic.title === item.title);
      await expectPublish(screen, {
        open: confirmed.open.filter((item) => !agreedOnServer(item)),
        agreed: [...confirmed.agreed, ...confirmed.open.filter(agreedOnServer)],
      });
      await screen.review.back();
      expect(await screen.chatText(), 'the chat says the project is published').toContain(TEXT.review.statusPublishedChip);
    });
  },
});

async function expectPublish(
  screen: DiscoveryPage,
  given: { open: readonly { title: string }[]; agreed: readonly { title: string }[] },
): Promise<void> {
  expect(await screen.status.has('published'), 'nothing is published yet').toBe(false);
  await screen.status.findVolunteer();
  const preview = await screen.status.previewText();
  for (const item of given.agreed) expect(preview, `the preview shows ${item.title}`).toContain(item.title);
  for (const item of given.open) expect(preview, `the preview shows ${item.title}`).toContain(item.title);
  expect(preview.split(TEXT.review.stillToDecide).length - 1, 'each open question is marked Still to decide').toBe(given.open.length);
  expect(await screen.status.text(), 'the preview gives the number still open').toContain(TEXT.review.publishNote(given.open.length));
  expect(await screen.modelCalls(), 'Find a volunteer publishes nothing by itself').toEqual([]);
  await screen.status.publishBack();
  expect(await screen.status.has('published'), 'Not yet returns unpublished').toBe(false);
  expect(await screen.status.text()).toContain(TEXT.review.statusSaved);
  await screen.status.findVolunteer();
  await screen.status.publish();
  const status = await screen.status.text();
  expect(status, 'Publish brief publishes').toContain(TEXT.review.statusPublished);
  expect(status).toContain(TEXT.review.statusPublishedChip);
}

atTest('AT-004.79', 'the phone Account menu signs out and controls are 44 px', { surface: 'ui', timeoutMs: { loop: 180_000, integration: 900_000 } }, {
  default: async (ctx) => {
    const small: string[] = [];
    const scan = async (screen: DiscoveryPage, where: string, root: LocatorStep[]) => {
      for (const found of await screen.smallControls(root)) small.push(`${where}: ${found}`);
    };
    await withDiscovery(ctx, { scenario: 'mid-interview', viewport: 'phone' }, async (screen) => {
      await scan(screen, 'the chat', [screen.chatRoot()]);
      await screen.account.open();
      const account = await screen.account.text();
      const parts = screen.backend
        ? [SAMPLE_ACCOUNT.name, screen.backend.email, (await screen.backend.read()).project.organizationName]
        : [SAMPLE_ACCOUNT.name, SAMPLE_ACCOUNT.email, SAMPLE_PROJECT.organizationName];
      for (const part of parts) {
        expect(account, `Account shows ${part}`).toContain(part);
      }
      expect(await screen.header.visible('sign-out'), 'Account offers Sign out').toBe(true);
      await scan(screen, 'Account', [{ role: 'dialog', name: 'Settings' }]);
      await screen.account.close();
      await screen.limits.openFromLine();
      await scan(screen, 'Reply limits', [{ role: 'dialog', name: TEXT.replyLimits }]);
      await screen.limits.back();
      await screen.brief.open();
      await scan(screen, 'the brief', [{ role: 'dialog', name: 'Your live brief' }]);
      await screen.brief.back();
      await screen.questions.row(GIVEN['mid-interview'].open[0].question);
      await scan(screen, 'Questions', [{ role: 'dialog', name: 'Questions' }]);
      await screen.questions.close();
      await screen.filesPage.open();
      await scan(screen, 'Your files', [{ role: 'dialog', name: 'Your files' }]);
      await screen.filesPage.close();
      await screen.account.open();
      await screen.account.signOut();
      await eventually('Sign out returns to the sign-in screen', () => screen.signIn.visible(), (visible) => visible);
    });
    await withDiscovery(ctx, { scenario: 'finish-open', viewport: 'phone' }, async (screen) => {
      await screen.review.ready();
      await scan(screen, 'the review', [{ role: 'main', name: TEXT.review.heading.open }]);
    });
    await withDiscovery(ctx, { scenario: 'confirmed-tier-1', viewport: 'phone' }, async (screen) => {
      await eventually('the status screen shows', () => screen.status.visible(), (visible) => visible);
      await scan(screen, 'the status screen', [{ role: 'main', name: TEXT.review.heading.saved }]);
      await screen.status.findVolunteer();
      await scan(screen, 'the publish preview', [{ role: 'main', name: TEXT.review.heading.saved }]);
    });
    expect(small, 'every control on the phone screens is at least 44 px high').toEqual([]);
  },
});

const KEY_ROTA = {
  title: 'Volunteer rota',
  description: 'Our coordinators spend four hours a week filling volunteer shifts by phone. We need a shared rota volunteers can book.',
};
const KEY_USAGE = { inputTokens: 1600, outputTokens: 80 };
const scriptedReply = (input: Record<string, unknown>) => ({ kind: 'tool' as const, name: 'reply', usage: KEY_USAGE,
  input: { text: 'Noted.', questions: [], agreed: [], openQuestions: [], ...input } });
const KEY_TITLES = ['Information handled', 'Main priority', 'Maintenance owner'];

atTest('AT-004.81', 'finish is refused until the key topics have agreed answers', {
  default: async ({ open }) => {
    const { w, sut, h } = await open();
    expect(keyTopicPromptProblems()).toEqual([]);
    const plan = testOpening(KEY_ROTA.description);
    const keyFlag = { topicId: 'owner', suggestion: 'Our coordinators', suggested: 'Our coordinators', importance: 'later', reason: 'Owner.', key: false };
    expect(parseReplyInput({ text: 'Noted.', questions: [keyFlag], agreed: [], openQuestions: [] }, TEST_TOPIC_IDS),
      'a reply that sets a key flag is rejected').toBeNull();
    const applied = applyReplyTurn(plan, { answers: [], userMessageId: 'm1', round: 1,
      update: { text: 'Noted.', questions: [keyFlag as ReplyQuestionUpdate], agreed: [], openQuestions: [] } });
    const afterKeyFlag = applied.kind === 'refused' ? plan : applied.brief;
    expect(snapshotOf(afterKeyFlag).topics.filter((topic) => topic.key).map((topic) => topic.title).sort(), 'the key flag is unchanged').toEqual(KEY_TITLES);
    let others = plan;
    for (const topicId of ['booking', 'measure', 'rules']) {
      const next = evolveBrief(others, { kind: 'accept-suggestion', topicId });
      if (next.kind === 'changed') others = next.brief;
    }
    for (const id of ['booking', 'measure', 'rules']) others.document.topics[id]!.required = true;
    for (const id of ['priority', 'info', 'owner']) others.document.topics[id]!.required = false;
    expect(requiredAgreement(others).ready, 'Discovery is not ready while the key topics are open').toBe(false);

    const ngo = await sut.provisionNgo(w.email('key-topics-81'), { emailVerified: true });
    const { session, organizationId } = ngo;
    const { projectId } = await sut.startDiscoveryNeed(session, organizationId, KEY_ROTA);
    if (TIER === 'loop') h.vendors.anthropic.script([scriptedReply({ text: 'Welcome. What should improve first?' })]);
    expect(await sut.sendMessage(session, { organizationId, projectId, message: '', mode: 'opening', userMessageId: `opening-${projectId}` }))
      .toMatchObject({ ok: true });
    const opened = await liveBrief(sut, session, projectId);
    expect(opened.topics.filter((topic) => topic.key).map((topic) => topic.title).sort()).toEqual(KEY_TITLES);
    expect(reviewReadiness(opened).missingKey.map((topic) => topic.title).sort(), 'the review lists the key topics as needed to finish').toEqual(KEY_TITLES);
    expect(reviewReadiness(opened).ready, 'Finish is disabled').toBe(false);
    const finish = async (openGaps = true) => {
      const brief = await liveBrief(sut, session, projectId);
      return sut.briefAction(session, { organizationId, projectId, action: 'finish', revision: brief.revision,
        acks: { reviewed: true, openGaps, data: true } });
    };
    const none = await finish();
    expect(none).toMatchObject({ ok: false, kind: 'key-topics-open', status: 409 });
    for (const title of KEY_TITLES) expect(!none.ok && none.reason, `the refusal names ${title}`).toContain(title);

    expect(await sut.briefAction(session, { organizationId, projectId, action: 'ask', topicId: 'priority' })).toMatchObject({ ok: true });
    if (TIER === 'loop') {
      h.vendors.anthropic.script([scriptedReply({ questions: [keyFlag] })]);
      const flagged = await sut.sendMessage(session, { organizationId, projectId, message: 'Who looks after it?' });
      expect(flagged, 'a reply that tries to change a key flag is rejected').toMatchObject({ ok: false });
      expect((await liveBrief(sut, session, projectId)).topics.find((topic) => topic.id === 'owner')?.key).toBe(true);
      h.vendors.anthropic.script([scriptedReply({})]);
    }
    const kept = await sut.sendMessage(session, { organizationId, projectId, message: '',
      answers: [{ questionId: 'priority', choice: 'uncertain', text: NAME.notSure, certain: false }] });
    expect(kept, JSON.stringify(kept)).toMatchObject({ ok: true });
    for (const topicId of ['owner', 'info']) {
      const brief = await liveBrief(sut, session, projectId);
      expect(await sut.briefAction(session, { organizationId, projectId, action: 'accept', topicId, baseRevision: brief.revision }),
        'a refused finish confirmed nothing, so the brief still changes').toMatchObject({ ok: true });
    }
    const notSure = await liveBrief(sut, session, projectId);
    expect(notSure.topics.find((topic) => topic.id === 'priority')?.state.kind).toBe('not-sure');
    expect(await finish(), 'a key topic kept open with I am not sure still blocks Finish').toEqual({
      ok: false, kind: 'key-topics-open', status: 409, reason: 'Finish needs an agreed answer for: Main priority.',
    });

    const agreed = await agreeKeyTopics(sut, session, organizationId, projectId);
    expect(agreed.topics.some((topic) => !topic.key && topic.state.kind !== 'agreed'), 'other topics stay open').toBe(true);
    expect(await finish(false), 'the open-gaps acknowledgment still applies').toMatchObject({ ok: false, kind: 'open-gaps' });
    const finished = await finish();
    expect(finished, JSON.stringify(finished)).toMatchObject({ ok: true, confirmation: { revision: agreed.revision } });
    if (!finished.ok) return;
    expect(finished.confirmation?.acceptedGaps.length).toBeGreaterThan(0);
    for (const key of ['priority', 'info', 'owner']) {
      expect(finished.confirmation?.acceptedGaps.some((gap) => gap.topicId === key), `${key} is not an open gap`).toBe(false);
    }
  },
});
