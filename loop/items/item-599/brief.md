# Brief for item 599 (founder reads submitted briefs)

Chain: item 222 (background review requirement) > item 599 (founder reads submitted briefs)
Branch: claude/project-thread-nrigli (project thread branch; the board's own name is item-599-the-founder-can-read-each-submitted)
Item text, verbatim:

> The app tells the NGO that the ai4good team reads every brief. In the pilot the founder needs an easy way to do that before a match.
>
> **Who acts:** a thread.
>
> The smallest version is enough: a script or a private page that lists the briefs waiting to be read, and shows one in full. The review queue with its decisions is item 499 (wire the founder's review queue), which comes after the pilot.
>
> **Done when:** the founder reads a real brief from the hosted site without writing a database query, and nobody else can open the same view.

PRD slice: `.taskmaster/docs/requirements/req-023.md`. The review queue and its decisions are after the pilot; nothing from its acceptance list is built here.
Acceptance tests: none registered. A selftest under `tests/at/harness/` covers the script.

## The ask
Run in poteto-mode, Feature playbook. One pull request.

## Assumptions
- "Brief" is the brief that the NGO confirms at the end of the planning chat. The app line that
  promises the reading stands under that brief (`src/components/org-home/ProjectCard.tsx`).
- "Waiting to be read" is a confirmed brief of a project with no assigned volunteer. No read mark is
  stored: that belongs to the review queue. Briefs with a volunteer are listed after them, because
  the app says that the team reads every brief.
- A script, not a page. The founder already vets and matches with scripts, and the platform admin
  account may already read these tables under row level security, so no server change is needed.

## Facts found at pickup, on main at e9b8cf76
- `brief_revisions`, `discovery_confirmations`, `projects`, `organizations` and `volunteer_matches`
  have a select policy for the platform admin.
- The hosted site has no backend deploy yet. The last check on the hosted site waits for the founder's
  preview secrets and the deploy, so the merge does not complete "Done when" and the item stays open.

## Evidence bar
- The selftest is green on the real local stack: the platform admin reads the brief, an NGO, another
  NGO and a volunteer are refused, and the tables give them no foreign brief.
- Typecheck, lint of the changed files and CI are green on the final head.

## Closing
Merge under the standing rule in CLAUDE.md section 5, then `/controller done 599`. Delete no branch
and no worktree.
