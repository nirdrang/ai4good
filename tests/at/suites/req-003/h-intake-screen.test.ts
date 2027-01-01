import { expect } from 'vitest';
import { eventually, type Viewport } from '../../harness/screen.ts';
import { atTest, TIER } from './_bind.ts';
import {
  byId,
  declineWhileOpen,
  DECLINE,
  heading,
  intakeScreens,
  ORG,
  SAMPLE_TITLE,
  setStoredUrgency,
  storedUrgency,
  testIds,
  type IntakePage,
} from './_screen.ts';

const withIntake = intakeScreens();
const OPTIONS = { surface: 'ui', timeoutMs: { loop: 60_000, integration: 600_000 } } as const;
const BOTH: Viewport[] = ['phone', 'desktop'];

async function buttonTexts(screen: IntakePage): Promise<string[]> {
  const count = await screen.page.count([{ role: 'button' }]);
  const texts: string[] = [];
  for (let index = 0; index < count; index += 1) {
    texts.push(await screen.page.text([{ role: 'button', position: index }]));
  }
  return texts;
}

async function hintFor(screen: IntakePage, field: 'title' | 'description'): Promise<string | null> {
  const count = await screen.count(testIds.personalDetailHint);
  for (let index = 0; index < count; index += 1) {
    const chain = byId(testIds.personalDetailHint, undefined, index);
    if ((await screen.page.attribute(chain, 'data-testkey')) === field) return screen.page.text(chain);
  }
  return null;
}

async function savedBeside(screen: IntakePage, counter: string, field: string): Promise<void> {
  await eventually(
    `Saved beside ${field} counter`,
    async () => {
      if ((await screen.count(testIds.fieldSaved)) !== 1) return null;
      const mark = await screen.page.box(byId(testIds.fieldSaved));
      const count = await screen.page.box(byId(counter));
      return mark && count ? Math.abs(mark.y + mark.height / 2 - (count.y + count.height / 2)) : null;
    },
    (gap) => gap !== null && gap < 6,
  );
}

async function eventuallyHint(screen: IntakePage, field: 'title' | 'description', part: string): Promise<string> {
  const text = await eventually(
    `the ${field} hint`,
    () => hintFor(screen, field),
    (value) => value !== null && value.includes(part),
  );
  return text ?? '';
}

atTest(
  'AT-003.19',
  'Your projects starts a project and the form has no file control',
  OPTIONS,
  {
    default: async (ctx) => {
      for (const viewport of BOTH) {
        await withIntake(ctx, { scenario: 'intake-empty', viewport }, async (screen) => {
          await screen.onView('Your projects');
          await screen.shows(testIds.projectsEmpty, `${viewport}: the empty state shows`);
          await screen.shows(testIds.projectsStartButton, `${viewport}: Start a new project shows`);
          await screen.click(testIds.projectsStartButton);
          await screen.onView('Tell us what you need');
          await screen.shows(testIds.projectTitleInput, `${viewport}: the title field shows`);
          await screen.shows(testIds.problemDescriptionInput, `${viewport}: the description field shows`);
          await screen.shows(testIds.intakePublicNotice, `${viewport}: the public notice shows`);
          expect(await screen.count(testIds.urgencyOption), `${viewport}: three urgencies`).toBe(3);
          const keys: (string | null)[] = [];
          for (let index = 0; index < 3; index += 1) {
            keys.push(await screen.page.attribute(byId(testIds.urgencyOption, undefined, index), 'data-testkey'));
          }
          expect(keys, `${viewport}: the urgencies`).toEqual(['urgent', 'soon', 'flexible']);
          const file = { name: 'sample.csv', mimeType: 'text/csv', base64: Buffer.from('a,b\n').toString('base64') };
          await expect(
            screen.page.setFiles([{ role: 'main' }], [file]),
            `${viewport}: the form holds no file control`,
          ).rejects.toThrow();
          for (const text of await buttonTexts(screen)) {
            expect(text.toLowerCase(), `${viewport}: no upload button`).not.toMatch(/upload|attach|file/);
          }
          if (viewport === 'phone') {
            expect(await screen.text(testIds.intakePublicNotice), 'the phone notice leads with one line').toMatch(
              /^Title, description and urgency will be public\./,
            );
            await screen.shows(testIds.intakeLeaveOut, 'the phone notice folds what to leave out');
            await screen.shows(testIds.intakePrivateDetails, 'the phone notice folds what stays private');
            await screen.click(testIds.intakeNextSteps);
            const steps = await screen.text(testIds.intakeNextSteps);
            expect(steps, 'the next steps open on the phone').toContain('You preview the public card and post it.');
            expect(steps).toContain('You choose whether to publish the brief.');
          } else {
            expect(await screen.count(testIds.intakeNextSteps), 'the laptop shows the steps in its side panel').toBe(0);
          }
        });
      }
    },
  },
);

atTest(
  'AT-003.20',
  'the draft saves itself, one draft at a time, and an empty form leaves no draft',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-empty', viewport: 'phone' }, async (screen) => {
        await screen.click(testIds.projectsStartButton);
        await screen.onView('Tell us what you need');
        expect(await screen.text(testIds.draftSaveState)).toContain('Saves automatically as you type');
        for (const text of await buttonTexts(screen)) {
          expect(text.toLowerCase(), 'the form has no save button').not.toContain('save');
        }
        await screen.fill(testIds.projectTitleInput, 'Weekly food parcels');
        expect(await screen.text(testIds.draftSaveState), 'the draft shows that it is saving').toContain('Saving…');
        await screen.saved();
        await savedBeside(screen, testIds.titleCount, 'the title');
        await screen.fill(testIds.problemDescriptionInput, 'We pack 120 parcels on paper lists every Friday.');
        await screen.saved();
        await savedBeside(screen, testIds.descriptionCount, 'the description');

        await screen.home();
        expect(await screen.text(testIds.projectDraftCard), 'the draft card names the draft').toContain('Weekly food parcels');
        expect(await screen.count(testIds.projectsStartButton), 'one draft at a time').toBe(0);

        await screen.click(testIds.projectDraftContinue);
        await screen.onView('Tell us what you need');
        expect(await screen.page.value(byId(testIds.projectTitleInput))).toBe('Weekly food parcels');
        expect(await screen.page.value(byId(testIds.problemDescriptionInput))).toBe(
          'We pack 120 parcels on paper lists every Friday.',
        );

        await screen.pickUrgency('Urgent');
        await screen.saved();
        expect(await screen.count(testIds.fieldSaved), 'picking an urgency shows no Saved mark by a text field').toBe(0);
        await screen.toReview();
        await screen.home();
        await screen.click(testIds.projectDraftContinue);
        await screen.onView('Preview your public card');
        const card = await screen.text(testIds.publicCardPreview);
        expect(card, 'the preview keeps the typed title').toContain('Weekly food parcels');
        expect(card, 'the preview keeps the typed description').toContain('We pack 120 parcels on paper lists every Friday.');

        await screen.click(testIds.intakeEditButton);
        await screen.onView('Tell us what you need');
        await screen.fill(testIds.projectTitleInput, '');
        await screen.fill(testIds.problemDescriptionInput, '   ');
        await eventually(
          'the form says nothing is saved',
          () => screen.text(testIds.draftSaveState),
          (text) => text.includes('Saves automatically as you type'),
        );
        await screen.home();
        expect(await screen.count(testIds.projectDraftCard), 'no draft remains').toBe(0);
        await screen.shows(testIds.projectsStartButton, 'a new project can start');
        await screen.shows(testIds.projectsEmpty, 'Your projects is empty again');

        await screen.click(testIds.projectsStartButton);
        await screen.pickUrgency('No fixed date');
        await screen.home();
        expect(await screen.count(testIds.projectDraftCard), 'an urgency alone leaves no draft').toBe(0);
        await screen.click(testIds.projectsStartButton);
        expect(
          await screen.page.attribute([...byId(testIds.urgencyOption, 'No fixed date'), { role: 'radio' }], 'aria-checked'),
          'a new project starts with no urgency chosen',
        ).toBe('false');
      });
    },
  },
);

atTest(
  'AT-003.21',
  'discarding a draft asks first and keeps it on no',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-filled', viewport: 'phone' }, async (screen) => {
        await screen.shows(testIds.projectDraftCard, 'the draft shows');
        await screen.click(testIds.projectDraftDiscard);
        await screen.shows(testIds.projectDraftDiscardConfirm, 'the confirmation shows');
        expect(await screen.text(testIds.projectDraftDiscardConfirm), 'the confirmation names the draft').toContain(
          `“${SAMPLE_TITLE}”`,
        );
        await screen.focusOn(byId(testIds.projectDraftDiscardNo), 'focus is on Keep the draft');

        await screen.click(testIds.projectDraftDiscardNo);
        await screen.gone(testIds.projectDraftDiscardConfirm, 'No closes the confirmation');
        await screen.focusOn(byId(testIds.projectDraftDiscard), 'No returns focus to Discard draft');
        expect(await screen.count(testIds.projectDraftCard), 'No keeps the draft').toBe(1);

        await screen.click(testIds.projectDraftDiscard);
        await screen.focusOn(byId(testIds.projectDraftDiscardNo), 'focus is on Keep the draft again');
        await screen.page.press(byId(testIds.projectDraftDiscardNo), 'Escape');
        await screen.gone(testIds.projectDraftDiscardConfirm, 'Escape closes the confirmation');
        await screen.focusOn(byId(testIds.projectDraftDiscard), 'Escape returns focus to Discard draft');
        expect(await screen.count(testIds.projectDraftCard), 'Escape keeps the draft').toBe(1);

        await screen.click(testIds.projectDraftDiscard);
        await screen.page.press(byId(testIds.projectDraftDiscardNo), 'Shift+Tab');
        await screen.focusOn(byId(testIds.projectDraftDiscardYes), 'Shift+Tab stays in the confirmation');
        await screen.page.press(byId(testIds.projectDraftDiscardYes), 'Tab');
        await screen.focusOn(byId(testIds.projectDraftDiscardNo), 'Tab stays in the confirmation');
        await screen.page.press(byId(testIds.accountButton), 'Escape');
        await screen.gone(testIds.projectDraftDiscardConfirm, 'Escape closes the confirmation after focus left it');
        expect(await screen.count(testIds.projectDraftCard), 'that Escape keeps the draft').toBe(1);

        await screen.click(testIds.projectDraftDiscard);
        await screen.click(testIds.projectDraftDiscardYes);
        await screen.gone(testIds.projectDraftCard, 'Yes deletes the draft');
        await screen.shows(testIds.projectDraftDiscarded, 'the screen says the draft is discarded');
        await screen.focusOn(heading('Your projects'), 'focus is on the Your projects heading');
        await screen.shows(testIds.projectsStartButton, 'a new project can start');
      });
    },
  },
);

atTest(
  'AT-003.22',
  'empty, spaces-only, too long or missing urgency stops at the form with focus on the first problem',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-empty', viewport: 'phone' }, async (screen) => {
        await screen.click(testIds.projectsStartButton);
        await screen.onView('Tell us what you need');

        const tryPreview = async () => {
          await screen.click(testIds.intakeReviewButton);
          await screen.shows(testIds.intakeErrorSummary, 'the error summary shows');
          expect(await screen.page.count(heading('Tell us what you need')), 'the screen stays on the form').toBe(1);
          return screen.text(testIds.intakeErrorSummary);
        };

        let summary = await tryPreview();
        expect(await screen.text(testIds.titleError)).toBe('Add a project title.');
        expect(await screen.text(testIds.descriptionError)).toBe('Describe the problem.');
        expect(await screen.text(testIds.urgencyError)).toBe('Choose how urgent it is.');
        expect(summary).toBe('Before the preview: Add a project title. Describe the problem. Choose how urgent it is.');
        await screen.focusOn(byId(testIds.projectTitleInput), 'focus is on the title');
        await screen.inView(byId(testIds.titleError), 'the title error');

        await screen.fill(testIds.projectTitleInput, '     ');
        await screen.fill(testIds.problemDescriptionInput, 'Volunteers sign up on paper.');
        await screen.pickUrgency('Soon');
        summary = await tryPreview();
        expect(await screen.text(testIds.titleError), 'a title of spaces is empty').toBe('Add a project title.');
        expect(await screen.count(testIds.descriptionError)).toBe(0);
        expect(await screen.count(testIds.urgencyError)).toBe(0);
        expect(summary).toBe('Before the preview: Add a project title.');
        await screen.focusOn(byId(testIds.projectTitleInput), 'focus is on the title of spaces');
        await screen.inView(byId(testIds.titleError), 'the title error');

        await screen.fill(testIds.projectTitleInput, '🙂'.repeat(80));
        await screen.fill(testIds.problemDescriptionInput, 'a'.repeat(2000));
        expect(await screen.text(testIds.titleCount), 'an emoji counts as one character').toBe('80 / 80');
        await screen.toReview();
        await screen.click(testIds.intakeEditButton);
        await screen.onView('Tell us what you need');

        await screen.fill(testIds.projectTitleInput, '🙂'.repeat(81));
        summary = await tryPreview();
        expect(await screen.text(testIds.titleError)).toBe('Shorten the title to 80 characters or fewer. It has 81.');
        await screen.focusOn(byId(testIds.projectTitleInput), 'focus is on the long title');
        await screen.inView(byId(testIds.titleError), 'the long-title error');

        await screen.fill(testIds.projectTitleInput, 'Volunteer sign-up');
        await screen.fill(testIds.problemDescriptionInput, 'a'.repeat(2001));
        summary = await tryPreview();
        expect(await screen.text(testIds.descriptionError)).toBe(
          'Shorten the description to 2,000 characters or fewer. It has 2,001.',
        );
        expect(summary).toBe('Before the preview: Shorten the description to 2,000 characters or fewer. It has 2,001.');
        await screen.focusOn(byId(testIds.problemDescriptionInput), 'focus is on the long description');
        await screen.inView(byId(testIds.descriptionError), 'the long-description error');
        await screen.inView([{ text: 'What is the problem?', exact: true }], 'the description label');
      });

      await withIntake(ctx, { scenario: 'intake-empty', viewport: 'phone' }, async (screen) => {
        await screen.click(testIds.projectsStartButton);
        await screen.fill(testIds.projectTitleInput, 'Volunteer sign-up');
        await screen.fill(testIds.problemDescriptionInput, 'Volunteers sign up on paper.');
        await screen.click(testIds.intakeReviewButton);
        await screen.shows(testIds.urgencyError, 'the urgency error shows');
        expect(await screen.text(testIds.intakeErrorSummary)).toBe('Before the preview: Choose how urgent it is.');
        expect(await screen.count(testIds.titleError)).toBe(0);
        await screen.focusOn(
          [{ testId: testIds.urgencyOption, position: 0 }, { role: 'radio' }],
          'focus is on the first urgency',
        );
        await screen.inView(byId(testIds.urgencyError), 'the urgency error');
      });
    },
  },
);

atTest(
  'AT-003.23',
  'contact details block posting and a name only warns',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-empty', viewport: 'phone' }, async (screen) => {
        await screen.click(testIds.projectsStartButton);
        await screen.onView('Tell us what you need');

        await screen.fill(testIds.projectTitleInput, 'Shifts 09.00 - 11.30 or 18.00-21.30 for 1000 - 2000 meals');
        await screen.fill(
          testIds.problemDescriptionInput,
          'Open 2019-2024, reviewed on 2024-05-12. Charity number 1234567.',
        );
        expect(await screen.count(testIds.personalDetailHint), 'times, ranges, dates and plain numbers are not phone numbers').toBe(0);

        await screen.fill(testIds.projectTitleInput, 'Call 06.12.34.56.78 for shifts');
        expect(await eventuallyHint(screen, 'title', 'a phone number')).toBe(
          'The title seems to hold a phone number. The title will be public, so please remove it.',
        );
        await screen.fill(testIds.problemDescriptionInput, 'Write to dana@harborkitchen.org about the rota.');
        expect(await eventuallyHint(screen, 'description', 'an email address')).toContain('an email address');
        await screen.pickUrgency('Soon');
        await screen.toReview();
        const block = await screen.text(testIds.intakePersonalBlock);
        expect(block).toContain('Remove a phone number and an email address before you post');
        expect(block).toContain('The title and description seem to hold a phone number and an email address.');
        const checkbox = [{ testId: testIds.intakeConfirmNoPersonal }, { role: 'checkbox' }];
        expect(await screen.disabled(checkbox), 'the confirmation is disabled').toBe(true);
        expect(await screen.disabled(byId(testIds.intakeSubmitButton)), 'posting is disabled').toBe(true);
        await screen.click(testIds.intakePersonalFix);
        await screen.onView('Tell us what you need');
        await screen.focusOn(byId(testIds.projectTitleInput), 'the fix opens the title');

        await screen.fill(testIds.projectTitleInput, 'Meal rota');
        await screen.fill(testIds.problemDescriptionInput, 'Volunteers meet at 12 Rose Way every evening.');
        const address = await eventuallyHint(screen, 'description', 'a street address');
        expect(address, 'the words of a street address are not a name').not.toContain('name');
        expect(await hintFor(screen, 'title')).toBeNull();
        await screen.toReview();
        expect(await screen.text(testIds.intakePersonalBlock)).toContain('The description seems to hold a street address.');
        expect(await screen.count(testIds.intakePersonalWarning)).toBe(0);
        await screen.click(testIds.intakePersonalFix);
        await screen.onView('Tell us what you need');
        await screen.focusOn(byId(testIds.problemDescriptionInput), 'the fix opens the description');

        await screen.fill(testIds.problemDescriptionInput, 'Maria Lopez plans the rota for families living with diabetes.');
        const warn = await eventuallyHint(screen, 'description', 'a person’s name');
        expect(warn).toBe(
          'The description may hold a person’s name (“Maria Lopez”) and a health detail (“diabetes”). If they are about someone you help, remove them.',
        );
        await screen.toReview();
        expect(await screen.count(testIds.intakePersonalBlock)).toBe(0);
        expect(await screen.text(testIds.intakePersonalWarning)).toContain(
          'Check the description: it may hold a person’s name (“Maria Lopez”) and a health detail (“diabetes”).',
        );
        expect(await screen.disabled(checkbox), 'the confirmation stays open').toBe(false);
        expect(await screen.disabled(byId(testIds.intakeSubmitButton)), 'posting stays possible').toBe(false);
        await screen.post();
        await screen.onView('Planning chat · Meal rota');
      });
    },
  },
);

atTest(
  'AT-003.24',
  'the preview shows the exact public card and needs the confirmation',
  OPTIONS,
  {
    default: async (ctx) => {
      for (const viewport of BOTH) {
        await withIntake(ctx, { scenario: 'intake-filled', viewport }, async (screen) => {
          const title = 'Volunteer rota for Maria Lopez';
          const description = 'Shifts are booked on paper.\nSome evenings have one helper.';
          await screen.click(testIds.projectDraftContinue);
          await screen.onView('Tell us what you need');
          await screen.fill(testIds.projectTitleInput, `   ${title}   `);
          await screen.fill(testIds.problemDescriptionInput, `\n  ${description}  \n\n`);
          await screen.saved();
          await screen.toReview();

          const preview = [{ testId: testIds.publicCardPreview }];
          expect(await screen.page.text([...preview, { role: 'heading' }]), `${viewport}: the title is trimmed`).toBe(title);
          const card = await screen.text(testIds.publicCardPreview);
          expect(card.split('\n').map((line) => line.trim())).toEqual(
            expect.arrayContaining(['New request', 'Soon: in 1 to 3 months', `${ORG} · Posted on the day you post`]),
          );
          expect(card.endsWith(`\n${description}`), `${viewport}: the description is trimmed`).toBe(true);
          expect(card, `${viewport}: no padding is published`).not.toContain(`  ${description}`);
          expect(
            await screen.page.visible([{ text: 'Not posted yet.', exact: false }]),
            `${viewport}: the page says the card is not posted yet`,
          ).toBe(true);

          await screen.click(testIds.intakeSubmitButton);
          await screen.shows(testIds.intakeConfirmError, `${viewport}: the confirmation error shows`);
          await new Promise((resolve) => setTimeout(resolve, 1_800));
          expect(await screen.count(testIds.intakePostedBanner), `${viewport}: nothing is posted`).toBe(0);
          await screen.publicList();
          expect(await screen.count(testIds.publicIntakeCard, title), `${viewport}: no public card`).toBe(0);
          await screen.home();
          expect(await screen.count(testIds.projectCard), `${viewport}: no project`).toBe(0);
          await screen.click(testIds.projectDraftContinue);
          await screen.onView('Preview your public card');

          await screen.click(testIds.intakeConfirmNoPersonal);
          await screen.click(testIds.intakeSubmitButton);
          const checkbox = [{ testId: testIds.intakeConfirmNoPersonal }, { role: 'checkbox' }];
          const locked = [
            testIds.intakeSubmitButton,
            testIds.intakeEditButton,
            testIds.intakeNameFix,
            testIds.accountButton,
            ...(viewport === 'phone' ? [testIds.intakeBack] : [testIds.navProjects, testIds.navPublicList, testIds.desktopBack]),
          ];
          expect(await screen.text(testIds.intakeSubmitButton)).toBe('Posting…');
          for (const testId of locked) {
            expect(await screen.disabled(byId(testId)), `${viewport}: ${testId} is disabled while posting`).toBe(true);
          }
          expect(await screen.disabled(checkbox), `${viewport}: the confirmation is disabled while posting`).toBe(true);
          expect(await screen.count(testIds.intakePostedBanner), `${viewport}: the post is still running`).toBe(0);
          await screen.shows(testIds.intakePostedBanner, `${viewport}: the post finishes`);
        });
      }
    },
  },
);

atTest(
  'AT-003.18',
  'the intake form warns that the text will be public, and posting makes the intake card public at once',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-posted', viewport: 'desktop' }, async (screen) => {
        await screen.click(testIds.projectsStartButton);
        await screen.onView('Tell us what you need');
        const notice = await screen.text(testIds.intakePublicNotice);
        expect(notice, 'the form says the text will be public').toContain('The title, description and urgency will be public');
        expect(notice, 'the form says anyone can read it').toContain('anyone can read them on the ai4good project list');
        expect(notice, 'the form names what to leave out').toContain(
          'Leave out names, contact details, addresses and health details of the people you help.',
        );

        const title = 'Volunteer driver rota';
        const description = 'Our drivers swap shifts by text message and some deliveries are missed.';
        await screen.fillForm(title, description, 'Urgent');
        await screen.toReview();
        await screen.post();
        await screen.onView(`Planning chat · ${title}`);

        await screen.click(testIds.accountButton);
        await screen.click(testIds.signOut);
        await screen.onView('You are signed out');
        await screen.click(testIds.signedOutPublicList);
        await screen.onView('Projects looking for help');
        const card = await eventually('a signed-out reader sees the new card first on the public list', () => screen.text(testIds.publicIntakeCard, undefined, 0), (text) =>
          text.includes(title),
          TIER === 'integration' ? 60_000 : undefined,
        );
        for (const part of [title, description, 'Urgent: within a month', ORG, 'New request', 'Posted today']) {
          expect(card, `the public card shows ${part}`).toContain(part);
        }
      });
    },
  },
);

atTest(
  'AT-003.25',
  'posting opens Discovery and the card leads the public list',
  OPTIONS,
  {
    default: async (ctx) => {
      if (TIER === 'loop') {
        for (const viewport of BOTH) for (const [scenario, words] of [['intake-ai-down', /AI isn't available/], ['intake-ai-unusable', /Something went wrong with the AI/]] as const) await withIntake(ctx, { scenario, viewport }, async (screen) => {
          await screen.click(testIds.projectContinueDiscovery);
          const down = () => eventually('the page says what is wrong with the AI', () => screen.text(testIds.discoveryStart), (text) => words.test(text));
          await down();
          expect(await screen.page.count([{ role: 'status', name: 'The AI is writing' }]), 'nothing claims that the AI is writing').toBe(0);
          await screen.page.click([{ role: 'alert' }, { role: 'button', name: 'Try again' }]);
          await down();
        });
      }
      await withIntake(ctx, { scenario: 'intake-posted', viewport: 'phone' }, async (screen) => {
        const title = 'Weekly food parcels';
        await screen.click(testIds.projectsStartButton);
        await screen.fillForm(title, 'We pack 120 parcels on paper lists every Friday.', 'Urgent');
        await screen.toReview();
        await screen.post();
        await screen.onView(`Planning chat · ${title}`);
        await eventually(
          'the AI opens the chat',
          () => screen.text(testIds.discoveryStart),
          (text) => text.includes(`I have read your request about “${title}”`),
          TIER === 'integration' ? 120_000 : undefined,
        );

        await screen.click(testIds.intakeCardLink);
        await screen.onView('Projects looking for help');
        await eventually('the new card leads the list', () => screen.text(testIds.publicIntakeCard, undefined, 0), (text) =>
          text.includes(title),
        );
        await screen.inView(heading('Projects looking for help'), 'the list opens at its top');
        await screen.click(testIds.listBackToChat);
        await screen.onView(`Planning chat · ${title}`);

        await screen.home();
        expect(await screen.count(testIds.projectDraftCard), 'no draft remains').toBe(0);
        expect(await screen.count(testIds.projectCard, title), 'Your projects shows the project').toBe(1);
        expect(await screen.count(testIds.projectCard, SAMPLE_TITLE)).toBe(1);

        await screen.page.click([{ testId: testIds.projectCard, text: SAMPLE_TITLE }, { testId: testIds.projectContinueDiscovery }]);
        await screen.onView(`Planning chat · ${SAMPLE_TITLE}`);
        expect(await screen.count(testIds.intakePostedBanner)).toBe(0);
        await screen.click(testIds.projectCardLink);
        await screen.onView('Projects looking for help');
        const cardTitle = [
          { testId: testIds.publicIntakeCard, text: SAMPLE_TITLE },
          { role: 'heading', name: SAMPLE_TITLE },
        ];
        await screen.focusOn(cardTitle, 'focus is on that project’s card title');
        expect(await screen.text(testIds.publicIntakeCard, undefined, 1), 'the older card is second').toContain(SAMPLE_TITLE);
        await screen.inView(cardTitle, 'that project’s card');
        await screen.page.press(cardTitle, 'Tab');
        await screen.focusOn(byId(testIds.listBackToChat), 'the next Tab reaches Back to the planning chat');
        expect(await screen.count(testIds.listBackToChat), 'only that card leads back').toBe(1);
        await screen.click(testIds.listBackToChat);
        await screen.onView(`Planning chat · ${SAMPLE_TITLE}`);
      });
    },
  },
);

atTest(
  'AT-003.27',
  'phone sizes, the Account dialog keyboard and signed-out visitors',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-empty', viewport: 'phone' }, async (screen) => {
        const long = 'Volunteerschedulingandshiftcoveragewithoutanyspacesatall';
        const text = `${long}${long}`;
        await screen.controlsFit('Your projects');
        await screen.click(testIds.projectsStartButton);
        await screen.fillForm(long, text, 'Soon');
        await screen.page.click([{ testId: 'intake-private-details' }, { text: 'What stays private?' }]);
        await screen.controlsFit('the form');
        const summary = await screen.box([{ text: 'What stays private?' }], 'What stays private?');
        expect(summary.height, 'the disclosure is at least 44 pixels high').toBeGreaterThanOrEqual(44);
        await screen.home();
        await screen.wraps([{ testId: testIds.projectDraftCard }, { text: long }], 'the draft title');
        await screen.controlsFit('Your projects with a draft');
        await screen.click(testIds.projectDraftContinue);
        await screen.toReview();
        await screen.controlsFit('the preview');
        await screen.wraps([{ testId: testIds.publicCardPreview }, { role: 'heading' }], 'the preview title');
        await screen.wraps([{ testId: testIds.publicCardPreview }, { text }], 'the preview description');
        await screen.post();
        await screen.wraps(heading(`Planning chat · ${long}`), 'the Discovery heading');
        await screen.controlsFit('the Discovery chat');
        await screen.click(testIds.intakeCardLink);
        await screen.onView('Projects looking for help');
        await screen.wraps([{ testId: testIds.publicIntakeCard, position: 0 }, { role: 'heading' }], 'the public card title');
        await screen.controlsFit('the public list');

        await screen.click(testIds.accountButton);
        const dialog = [{ role: 'dialog', name: 'Settings' }];
        const inside = async (what: string) => {
          await eventually(
            what,
            async () =>
              (await screen.focused(dialog)) ||
              (await screen.focused(byId(testIds.signOut))) ||
              (await screen.focused(byId(testIds.accountClose))),
            (value) => value,
          );
        };
        await screen.focusOn(byId(testIds.accountClose), 'focus moves into the dialog');
        await screen.page.press(byId(testIds.accountClose), 'Shift+Tab');
        await screen.focusOn(byId(testIds.signOut), 'Shift+Tab wraps to the last control');
        await screen.page.press(byId(testIds.signOut), 'Tab');
        await screen.focusOn(byId(testIds.accountClose), 'Tab wraps to the first control');
        await screen.page.click([...dialog, { text: 'Email', exact: true }]);
        await inside('a click on the text keeps focus in the dialog');
        await screen.page.press(dialog, 'Shift+Tab');
        await inside('Shift+Tab after a click stays in the dialog');
        await screen.page.click([...dialog, { text: `${ORG} · Admin` }]);
        await screen.page.press(dialog, 'Tab');
        await inside('Tab after a click stays in the dialog');
        await screen.page.press(dialog, 'Escape');
        await eventually('Escape closes the dialog', () => screen.page.count(dialog), (count) => count === 0);
        await screen.focusOn(byId(testIds.accountButton), 'focus returns to Account');
      });

      await withIntake(ctx, { scenario: 'intake-signed-out', viewport: 'phone' }, async (screen) => {
        await screen.onView('Projects looking for help');
        expect(await screen.count(testIds.accountButton), 'a visitor has no Account').toBe(0);
        expect(await screen.count(testIds.intakeBack), 'a visitor has no Back button').toBe(0);
        for (const [card, what] of [[testIds.publicIntakeCard, 'the public list opens'], [testIds.publicOpenCard, 'open projects show']]) {
          await eventually(what, () => screen.page.visible(byId(card, undefined, 0)), (visible) => visible);
        }
        await screen.controlsFit('the signed-out list');
        await screen.click(testIds.headerSignIn);
        if (TIER === 'integration') {
          await screen.shows('signin-form', 'Sign in on the list opens the sign-in screen');
        } else {
          await screen.onView('Your projects');
          await screen.shows(testIds.accountButton, 'Sign in on the list signs the visitor in');
        }
      });
    },
  },
);

atTest(
  'AT-003.28',
  'a posted card can be edited, and deleted from the edit view',
  OPTIONS,
  {
    default: async (ctx) => {
      await withIntake(ctx, { scenario: 'intake-posted', viewport: 'phone' }, async (screen) => {
        await screen.onView('Your projects');
        await screen.page.click([{ testId: testIds.projectCard, text: SAMPLE_TITLE }, { testId: testIds.projectEditCard }]);
        await screen.onView('Edit the public card');
        expect(await screen.page.value(byId(testIds.projectTitleInput)), 'the title loads').toBe(SAMPLE_TITLE);
        expect(await screen.page.value(byId(testIds.problemDescriptionInput)), 'the description loads').not.toBe('');
        expect(
          await screen.page.attribute([...byId(testIds.urgencyOption, 'Soon'), { role: 'radio' }], 'aria-checked'),
          'the urgency loads',
        ).toBe('true');

        await screen.fill(testIds.projectTitleInput, 'Rota help, call 020 7946 0321');
        await eventuallyHint(screen, 'title', 'a phone number');
        expect(await screen.disabled(byId(testIds.cardEditSave)), 'contact details block saving').toBe(true);

        await screen.fill(testIds.projectTitleInput, 'Volunteer rota');
        await screen.click(testIds.cardEditSave);
        await screen.onView('Your projects');
        expect(await screen.text(testIds.homeNotice), 'the save is confirmed').toContain('Volunteer rota');
        expect(await screen.count(testIds.projectCard, 'Volunteer rota'), 'the project shows the new title').toBe(1);
        await screen.click(testIds.homePublicList);
        await screen.onView('Projects looking for help');
        await eventually('the public cards', () => screen.count(testIds.publicOpenCard), (count) => count > 0);
        expect(await screen.count(testIds.publicIntakeCard, 'Volunteer rota'), 'the public card has the new title').toBe(1);
        expect(await screen.count(testIds.publicIntakeCard, SAMPLE_TITLE), 'the old title is gone').toBe(0);

        await screen.home();
        await screen.page.click([{ testId: testIds.projectCard, text: 'Volunteer rota' }, { testId: testIds.projectEditCard }]);
        await screen.onView('Edit the public card');
        await screen.click(testIds.projectDelete);
        await screen.shows(testIds.projectDeleteConfirm, 'delete asks first');
        await screen.focusOn(byId(testIds.projectDeleteNo), 'focus is on Keep the project');
        await screen.click(testIds.projectDeleteNo);
        await screen.gone(testIds.projectDeleteConfirm, 'keeping the project closes the question');
        await screen.focusOn(byId(testIds.projectDelete), 'focus returns to Delete the project');
        await screen.click(testIds.projectDelete);
        await screen.click(testIds.accountButton);
        const account = [{ role: 'dialog', name: 'Settings' }];
        await screen.page.press(account, 'Escape');
        await eventually('Escape closes the Account dialog', () => screen.page.count(account), (count) => count === 0);
        await screen.shows(testIds.projectDeleteConfirm, 'Escape in the Account dialog leaves the delete question open');
        await screen.click(testIds.projectDeleteYes);
        await screen.onView('Your projects');
        expect(await screen.text(testIds.homeNotice), 'the delete is confirmed').toContain('Project deleted');
        expect(await screen.count(testIds.projectCard), 'the project is gone').toBe(0);
        await screen.click(testIds.homePublicList);
        await screen.onView('Projects looking for help');
        await eventually('the public cards', () => screen.count(testIds.publicOpenCard), (count) => count > 0);
        expect(await screen.count(testIds.publicIntakeCard, 'Volunteer rota'), 'the public card is gone').toBe(0);
      });
    },
  },
);

async function showsDecline(screen: IntakePage, title: string, when: string): Promise<void> {
  const card = await eventually(
    `${when}: the card says that the request is not a fit`,
    () => screen.text(testIds.projectCard, title),
    (text) => text.includes('Not a fit'),
  );
  expect(card, `${when}: the card gives the date`).toContain(DECLINE.when);
  expect(card, `${when}: no running chat`).not.toContain('Planning chat in progress');
  expect(card, `${when}: no public card`).not.toContain('Public card posted');
  expect(await screen.count(testIds.projectContinueDiscovery), `${when}: no chat to continue`).toBe(0);
  await screen.page.click([{ testId: testIds.projectDecline }, { text: 'Why it was declined and what to try next' }]);
  for (const part of [DECLINE.reason, DECLINE.nextStep]) {
    await eventually(
      `${when}: the record opens to “${part}”`,
      () => screen.page.visible([{ testId: testIds.projectDecline }, { text: part, exact: false }]),
      (visible) => visible,
    );
  }
}

async function declinedIsOffTheList(screen: IntakePage, titles: string[], who: string): Promise<void> {
  await screen.onView('Projects looking for help');
  for (const [card, title] of [
    [testIds.publicIntakeCard, 'Matching tutors to pupils'],
    [testIds.publicOpenCard, 'Donation pickup routes'],
  ]) {
    await eventually(`${who}: the list shows ${title}`, () => screen.count(card, title), (count) => count === 1);
  }
  for (const card of [testIds.publicIntakeCard, testIds.publicOpenCard]) {
    for (const title of titles) {
      expect(await screen.count(card, title), `${who}: no ${card} shows the declined request “${title}”`).toBe(0);
    }
  }
}

atTest(
  'AT-003.29',
  'a declined request shows its decline record to the admin and leaves the public list',
  OPTIONS,
  {
    default: async (ctx) => {
      const editName = 'Edit the text on the public project page';
      const newTitle = 'Kitchen shift rota';
      for (const viewport of BOTH) {
        const urgency = viewport === 'phone' ? null : 'urgent';
        await withIntake(ctx, { scenario: 'intake-declined', viewport }, async (screen) => {
          await screen.onView('Your projects');
          await showsDecline(screen, SAMPLE_TITLE, `${viewport}, before the edit`);

          const projectId = await screen.page.attribute(byId(testIds.projectCard), 'data-testkey');
          await screen.click(testIds.projectReadChat);
          if (TIER === 'integration') {
            await eventually(
              `${viewport}: the past planning chat of this project opens`,
              () => screen.page.url(),
              (url) => url.includes('/discovery/') && url.endsWith(`/${projectId}`),
            );
            await screen.page.back();
          } else {
            await screen.shows('next-screen', `${viewport}: another screen opens`);
            expect(await screen.text('next-screen')).toContain(`The past planning chat: ${SAMPLE_TITLE}`);
            await screen.click('next-screen-back');
          }
          await screen.onView('Your projects');

          expect(await screen.text(testIds.projectEditCard), `${viewport}: the edit button`).toBe(editName);
          await screen.click(testIds.projectEditCard);
          await screen.onView(editName);
          const note = [{
            text: 'This request is not on the public list any more. Its title and description are still on its public project page. Changes show there as soon as you save.',
          }];
          const title = await screen.box(heading(editName), 'the edit heading');
          const under = await screen.box(note, 'the note about the public project page');
          const field = await screen.box(byId(testIds.projectTitleInput), 'the title field');
          expect(under.y, `${viewport}: the note is under the heading`).toBeGreaterThanOrEqual(title.y + title.height);
          expect(under.y + under.height, `${viewport}: the note is above the title field`).toBeLessThanOrEqual(field.y);

          expect(await screen.count(testIds.urgencyOption), `${viewport}: no question about the urgency`).toBe(0);

          await screen.click(testIds.projectDelete);
          expect(await screen.text(testIds.projectDeleteConfirm), `${viewport}: what a delete removes`).toContain(
            'The public project page and the planning chat are deleted.',
          );
          await screen.click(testIds.projectDeleteNo);

          if (projectId === null) throw new Error('the card names no project');
          if (TIER === 'integration') await setStoredUrgency(projectId, urgency);
          await screen.fill(testIds.projectTitleInput, newTitle);
          expect(await screen.text(testIds.cardEditSave)).toBe('Save the changes');
          await screen.click(testIds.cardEditSave);
          await screen.onView('Your projects');
          expect(await screen.text(testIds.homeNotice), `${viewport}: the save is confirmed`).toBe(
            `Saved. The public project page for “${newTitle}” is updated.`,
          );
          await showsDecline(screen, newTitle, `${viewport}, after the save`);
          if (TIER === 'integration') {
            expect(await storedUrgency(projectId), `${viewport}: the save keeps the stored urgency`).toBe(urgency);
          }

          await screen.click(viewport === 'phone' ? testIds.homePublicList : testIds.navPublicList);
          await declinedIsOffTheList(screen, [SAMPLE_TITLE, newTitle], `${viewport}, the admin`);
          await screen.click(testIds.accountButton);
          await screen.click(testIds.signOut);
          await screen.onView('You are signed out');
          await screen.click(testIds.signedOutPublicList);
          await declinedIsOffTheList(screen, [SAMPLE_TITLE, newTitle], `${viewport}, a signed-out visitor`);
        });

        await withIntake(ctx, { scenario: 'intake-late-decline', viewport }, async (screen) => {
          await screen.onView('Your projects');
          const projectId = await screen.page.attribute(byId(testIds.projectCard), 'data-testkey');
          if (projectId === null) throw new Error('the card names no project');
          await screen.click(testIds.projectEditCard);
          await screen.onView('Edit the public card');
          await declineWhileOpen(projectId);
          if (TIER === 'integration') await setStoredUrgency(projectId, urgency);
          await screen.fill(testIds.projectTitleInput, newTitle);
          await screen.click(testIds.cardEditSave);
          await screen.onView('Your projects');
          await eventually(
            `${viewport}: the notice after a decline during the edit`,
            () => screen.text(testIds.homeNotice),
            (text) => text === `Saved. The public project page for “${newTitle}” is updated.`,
          );
          await showsDecline(screen, newTitle, `${viewport}, declined during the edit`);
          if (TIER === 'integration') {
            expect(await storedUrgency(projectId), `${viewport}: a save during the decline keeps the stored urgency`).toBe(urgency);
          }
        });

        await withIntake(ctx, { scenario: 'intake-late-decline', viewport }, async (screen) => {
          await screen.onView('Your projects');
          const projectId = await screen.page.attribute(byId(testIds.projectCard), 'data-testkey');
          if (projectId === null) throw new Error('the card names no project');
          await declineWhileOpen(projectId);
          await screen.click(testIds.projectContinueDiscovery);
          await screen.page.press(byId(testIds.projectCardLink), 'Shift');
          await eventually(
            `${viewport}: the past chat after a reply that declines`,
            () => screen.count(testIds.projectReadChat),
            (count) => count === 1,
            60_000,
          );
          expect(await screen.count(testIds.projectCardLink), `${viewport}: no link to a public card`).toBe(0);
          await screen.focusOn(heading(`Planning chat · ${SAMPLE_TITLE}`), `${viewport}: the focus moves from the removed link to the heading`);
          await screen.home();
          await showsDecline(screen, SAMPLE_TITLE, `${viewport}, declined by a reply`);
        });

        if (TIER === 'loop') {
          await withIntake(ctx, { scenario: 'intake-slow-read', viewport }, async (screen) => {
            await screen.onView('Your projects');
            await screen.click(testIds.projectEditCard);
            await screen.click(testIds.cardEditSave);
            await screen.onView('Your projects');
            await screen.click(testIds.projectContinueDiscovery);
            await eventually(
              `${viewport}: the reply shows while the projects are read again`,
              () => screen.text(testIds.discoveryStart),
              (text) => text.includes(`I have read your request about “${SAMPLE_TITLE}”`),
            );
            await screen.home();
            await screen.click(testIds.projectsStartButton);
            await screen.fill(testIds.projectTitleInput, 'Second request');
            await screen.saved();
            await screen.home();
            await screen.click(testIds.accountButton);
            await screen.click(testIds.signOut);
            await screen.onView('You are signed out');
          });
        }
      }
    },
  },
);
