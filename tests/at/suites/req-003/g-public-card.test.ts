import { expect } from 'vitest';
import { eventually } from '../../harness/screen.ts';
import { atTest, TIER } from './_bind.ts';
import { intakeScreens, ORG, testIds } from './_screen.ts';

const withIntake = intakeScreens();

atTest(
  'AT-003.18',
  'the intake form warns that the text will be public, and posting makes the intake card public at once',
  { surface: 'ui', timeoutMs: { loop: 60_000, integration: 600_000 } },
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

        await screen.click(testIds.intakeCardLink);
        await screen.onView('Projects looking for help');
        const card = await eventually('the new card leads the public list', () => screen.text(testIds.publicIntakeCard, undefined, 0), (text) =>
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
