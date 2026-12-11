import { atTest, AtPending } from './_bind.ts';

const dashboardPending = (id: string) => async () => {
  throw new AtPending(id, 'sut-missing', 'The full volunteer dashboard, completion credit and the reputation absences have not landed.');
};
const homePending = (id: string) => async () => {
  throw new AtPending(id, 'sut-missing', 'the volunteer home screen design of 2026-12-11 lands in screen build and screen wiring');
};

atTest('AT-014.01', 'the dashboard shows exactly the current projects with their per-project details', dashboardPending('AT-014.01'));
atTest('AT-014.02', 'no other volunteer\'s data appears in any dashboard section', dashboardPending('AT-014.02'));
atTest('AT-014.03', 'no public reputation primitive exists on any public surface', dashboardPending('AT-014.03'));
atTest('AT-014.04', 'completion credit events are durable, append-only and tamper-evident', dashboardPending('AT-014.04'));
atTest('AT-014.05', 'each completion records its event and a private credit earned confirmation', dashboardPending('AT-014.05'));
atTest('AT-014.06', 'no satisfaction modal at completion and no admin aggregate', dashboardPending('AT-014.06'));
atTest('AT-014.07', 'the volunteer never sees their own satisfaction scores', dashboardPending('AT-014.07'));
atTest('AT-014.08', 'an open invitation shows as a card with its answer-by date and leads to the invitation page', homePending('AT-014.08'));
atTest('AT-014.09', 'after accept the home shows the project at the PRD step, after decline it shows no project', homePending('AT-014.09'));
atTest('AT-014.10', 'the PRD workspace opens from the home and UI Design stays locked until the PRD is closed', homePending('AT-014.10'));
atTest('AT-014.11', 'NGO question counts and the oldest waiting question, new answers clear after a visit', homePending('AT-014.11'));
atTest('AT-014.12', 'with no project the home explains the hand match and links to the profile', homePending('AT-014.12'));
atTest('AT-014.13', 'the private profile card shows the GitHub account, stats, skills, causes, hours and bio', homePending('AT-014.13'));
atTest('AT-014.14', 'editing the profile saves, refuses invalid values with a summary of links, and notes duplicates', homePending('AT-014.14'));
atTest('AT-014.15', 'unsaved profile edits are never dropped without asking, on every way out', homePending('AT-014.15'));
atTest('AT-014.16', 'the Account dialog keeps focus, closes three ways, and signing out and in returns to the home', homePending('AT-014.16'));
