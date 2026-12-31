# Brief for item 815 (card wrong after a match)

Chain: item 200 (organisation profile and vetting requirement) > item 815 (card wrong after a match)
Branch: claude/project-thread-wn8efg (project thread branch; the pull request closes the item with one `Closes #815` line)
PRD slice: loop/out/pure-s3-req-001-006.md, REQ-002, verbatim:

> #### REQ-002: NGO Organization Profile & Founder Vetting
>
> NGOs sign up (email-verified) and complete an org profile. v1 trust is a vetted flag, shown as "Vetted by ai4good": during concierge onboarding the ai4good team checks the organisation's registration details, not by a call, and records the result with the audited vet action. The automated verification machinery is deferred (→ RM-6). Two tiers:
>
> 1. **Unverified** — email-verified, the Discovery access floor. May draft projects and use an enrolled project's daily allowance or paid credit. Cannot publish.
> 2. **Vetted** — one audited admin action at concierge onboarding, after the ai4good team checks the organisation's registration details. In v1 that check is manual: the vet action records the evidence type, and there is no automated KYC workflow. May publish and fund. The default for admitted pilot NGOs. Vetting raises the daily Discovery grant from 10 to 30 free turns.
>
> - Sign-up creates the NGO account and the organisation with its name (REQ-001). The NGO admin then finishes the profile: the mission and the country are required, the website and the logo are optional. The name has at most 120 characters and the mission at most 600. The logo is a PNG, JPEG or WebP image of any size; before it is saved, the browser shrinks it to at most 512 px on its longest side and stores it as a PNG or WebP image under 2 MB. Without a logo the organisation's initials show. The admin edits all five fields later.
> - The organisation's name, mission, country, website and logo show beside each project the NGO posts. The admin's own name and email stay private.
> - After sign-in, an NGO admin whose profile is not finished opens the profile page. Otherwise the admin opens Your projects: the organisation, its vetting state, and its projects, each with its stage (draft, Discovery chat in progress, brief ready, or not a fit) and the next action (screen design 2026-11-28). The pilot NGO is the single admin account; members come after the pilot (founder 2026-11-28).
> - The profile's mission text is one input the Discovery pass reads to generate cause labels (REQ-004); there is no separate cause-category field or admin taxonomy surface here.
> - Email verification precedes any Discovery message; vetting gates publishing, never Discovery.
> - **The vetting action is audited:** it records who vetted and when, the NGO legal/display name, a public reference link, the contact's name + title + authority attestation, the evidence type, and a note; unvet/revoke exists; vet/unvet emits the verification-outcome notification through the normal event path (REQ-016).
> - **Evidence rule (PII-minimizing):** public evidence is preferred (registry, website, EIN); emailed registration documents have only their metadata recorded and the copy deleted after vetting; no sensitive personal identity documents in v1; nothing may imply a document review that did not occur.
> - **No public "verified" claim in v1** — the flag may show only as "Vetted by ai4good" (→ RM-6).
> - **Pilot enrollment:** the initial cohort contains at most 20 NGOs, with one sponsored project per NGO. Each enrolled project receives 10 free turns per UTC day, or 30 when its NGO is vetted. There is no lifetime turn cap. Enrollment records the NGO and project. Additional projects receive no new grant. Vetting raises the daily grant from 10 to 30 without resetting consumed turns. Re-vetting, project recreation, or reopening Discovery never resets consumed turns or creates another sponsorship.
> - Only vetted NGOs publish; an unvetted NGO may reach `scoped` with publishing disabled.
> - The daily allowance resets at 00:00 UTC without rollover to 10 free turns, or 30 when the NGO is vetted. Free capacity is the daily grant minus turns used today. Existing v1 membership remains single-seat; future members share the sponsored project's daily allowance.
> - A paid "Discovery wallet" is excluded in v1 and v1.5 (→ RM-6).
>
> Dependencies: REQ-001.
>
> ---

Item text, verbatim:

> After a volunteer accepts, the card on Your projects still says: "Your brief is ready. The ai4good team reads every brief and will email you about the next step." The brief is long past that point: the project has a volunteer, and it may already be in the requirements stage. The line tells the NGO to wait for an email about a next step that is not coming.
>
> The card's lines before a match were corrected on 2026-12-31, in the words that a persona vote chose for the project page. The project page has no private note for the NGO after a match, so there are no agreed words to copy.
>
> **Where:** `briefLine` in `src/components/org-home/ProjectCard.tsx`, case `matched`. `my_organizations()` returns `volunteerMatched` as true from the match on, also after the requirements work starts, so the card cannot tell those two moments apart today.
>
> **Look at in the same vote:** when the NGO edits its brief after publishing it, the card goes back to the planning chat line with a count of waiting questions, although the published brief stays public.
>
> **Choose first:** the words, with a persona vote. Check what the NGO can do in the app after a match, so that the line names a real next step or says plainly that there is none.
>
> **Done when:** after a volunteer accepts, the card no longer tells the NGO to wait for an email about the next step, and it agrees with what the project page shows for the same moment.

Acceptance tests: AT-002.37 in tests/at/suites/req-002/g-org-home-screen.test.ts.

## What the code does today
- `my_organizations()` returns only `volunteerMatched`. The project page tells four moments apart after a match, from the
  same database: requirements not opened yet, open, open with questions that wait for the NGO, and closed (UI Design).
- The NGO can do something after a match. When the volunteer posts a question, the NGO answers it in the requirements
  workspace. Today it gets there from the card with Read the brief, then Open the detailed plan. The project page has a
  shorter way, but no NGO screen links to the project page.
- No email goes out when a question is posted, so a line that promises one is false.
- Before the volunteer opens the requirements, only the volunteer can open them.
- An edit of a published brief makes a new revision that is not confirmed. The card then falls back to the planning chat,
  also after a match when the requirements are not open yet. The project page does not. The published brief stays public,
  and the change goes live when the NGO confirms again. `match_volunteer` refuses a project in this state.

## The ask
Run this item in poteto-mode, Bug fix playbook, and open one pull request from this branch.
First settle the words with `/ux-decision`: the line for each moment after a match, the stage label and the button beside
it, and the line after an edit of a published brief. The card must agree with the project page for the same moment.
Leave src/components/coordinator/, its sample data in design/astra/ and the req-026 tests alone. The lists that show a
declined request as new are a separate item.
Change REQ-002 and its acceptance test where the new behavior needs it.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex lane runs in the review thread,
through the host. Gemini is almost out of allowance: at most one run, on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Take in main first. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 815`.

## The evidence bar
- The changed checks fail before the fix and pass after it, for each moment that the vote gives its own line.
- `bun run at:verify req-002 --tier loop --expect` and `--tier integration --expect` pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
