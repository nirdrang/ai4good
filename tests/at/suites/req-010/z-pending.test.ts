import { atTest, AtPending } from './_bind.ts';

const pagePending = (id: string) => async () => {
  throw new AtPending(id, 'sut-missing', 'The project page has not landed.');
};
const screenPending = (id: string) => async () => {
  throw new AtPending(id, 'sut-missing', 'the project page screen design of 2026-12-11 lands in screen build and screen wiring');
};

atTest('AT-010.01', 'the public status projection is identical for every viewer class', pagePending('AT-010.01'));
atTest('AT-010.02', "the project assistant is present for the project's NGO account only", pagePending('AT-010.02'));
atTest('AT-010.03', 'no separate developer view of the project page exists', pagePending('AT-010.03'));
atTest('AT-010.04', 'the page identifies the project with all its attributes', pagePending('AT-010.04'));
atTest('AT-010.05', 'a pending repo shows a plain-language empty state', pagePending('AT-010.05'));
atTest('AT-010.06', 'the requirement tree is the primary content with statuses and current work', pagePending('AT-010.06'));
atTest('AT-010.07', 'progress is the exact P0 ratio from the tree, never GitHub Issues', pagePending('AT-010.07'));
atTest('AT-010.08', 'the full requirement tree is public to logged-out visitors', pagePending('AT-010.08'));
atTest('AT-010.09', 'activity is plain language tied to task titles, never raw jargon', pagePending('AT-010.09'));
atTest('AT-010.10', 'files are listed with descriptions and downloads are role-restricted', pagePending('AT-010.10'));
atTest('AT-010.11', 'the NGO adds and removes files before completion only', pagePending('AT-010.11'));
atTest('AT-010.12', 'the Q&A log persists who asked, who answered and when', pagePending('AT-010.12'));
atTest('AT-010.13', 'an unresolved clarification is flagged', pagePending('AT-010.13'));
atTest('AT-010.14', 'the fuel balance tracks provider truth', pagePending('AT-010.14'));
atTest('AT-010.15', 'no GitHub Issue, PR or commit lists appear', pagePending('AT-010.15'));
atTest('AT-010.16', 'liveness draws on requirement progression and commits', pagePending('AT-010.16'));
atTest('AT-010.17', 'cadence shows current versus prior per signal and time since last', pagePending('AT-010.17'));
atTest('AT-010.18', 'the stale indication discriminates at its boundary', pagePending('AT-010.18'));
atTest('AT-010.19', 'repo-derived signals show for in-progress and completed projects', pagePending('AT-010.19'));
atTest('AT-010.20', 'popularity metrics never appear', pagePending('AT-010.20'));
atTest('AT-010.21', 'fuel and Lovable credit are two distinct displays', pagePending('AT-010.21'));
atTest('AT-010.22', 'the Lovable credit is read via the monitoring account', pagePending('AT-010.22'));
atTest('AT-010.23', 'the Lovable slot moves from setup to status, access and top-up', pagePending('AT-010.23'));
atTest('AT-010.24', 'the workspaces panel shows only for the NGO admin and the assigned volunteer', screenPending('AT-010.24'));
atTest('AT-010.25', 'during the PRD the NGO sees waiting questions and answers them from the page', screenPending('AT-010.25'));
atTest('AT-010.26', 'UI Design stays locked with its reason until the PRD is closed, then opens', screenPending('AT-010.26'));
atTest('AT-010.27', 'before a match the page says no volunteer yet and offers no workspace', screenPending('AT-010.27'));
atTest('AT-010.28', 'the stage steps mark done, now and not yet for every viewer', screenPending('AT-010.28'));
atTest('AT-010.29', 'a participant previews the page body anyone sees and returns', screenPending('AT-010.29'));
atTest('AT-010.30', 'the requirements list appears after the PRD is closed, with must-have progress', screenPending('AT-010.30'));
atTest('AT-010.31', 'file metadata names the organisation and is the same for every viewer', screenPending('AT-010.31'));
atTest('AT-010.32', 'controls are 44 px, nothing scrolls sideways, and navigation fits each role', screenPending('AT-010.32'));
