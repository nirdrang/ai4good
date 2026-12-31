# Brief for item 585 (card tells the NGO to wait)

Chain: item 200 (organisation profile and vetting requirement) > item 585 (card tells the NGO to wait)
Branch: claude/project-thread-wn8efg (project thread branch; the pull request closes the item with one `Closes #585` line)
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

Item text, verbatim:

> On Your projects, the card of a project with a confirmed brief says: "Your brief is ready. The ai4good team reads every brief and will email you about the next step."
>
> The next step belongs to the NGO: it still has to publish the brief. The line tells it to wait for an email instead, so it may never publish. In a persona vote on the project page on 2026-12-31, five of the eight voters said that this line works against a note that asks the NGO to publish.
>
> **Where:** `nextLine` in `src/components/org-home/ProjectCard.tsx`, stage `brief-ready`.
>
> **Needs first:** the ruling on item 572 (when the project page shows the planning chat as finished). The new words must agree with the note that the project page then gives the NGO.
>
> **Done when:** after the NGO confirms the brief, the card names the NGO's next step in the same terms as the project page. An organisation that ai4good has not vetted yet cannot publish, so its card does not ask it to.

Acceptance tests: AT-002.37 in tests/at/suites/req-002/g-org-home-screen.test.ts.

## What the code does today
`my_organizations()` gives the stage `brief-ready` to every project whose newest brief is confirmed. That includes a
project whose brief is published and a project with a volunteer. A change of the text alone would ask those NGOs to
publish again, so the answer also has to say whether the brief is published and whether a volunteer is matched.

## The words
Persona votes settled the words for the project page (decision d126, `ngoNextStep` in
src/components/project-page/model.ts). Only one reading fits the card, so no new vote runs.

| Moment | Line on the card |
|---|---|
| Brief confirmed, not published, NGO vetted | Next: publish your brief. Press Read the brief, then Find a volunteer. Volunteers can read the brief after you publish it. |
| Brief confirmed, not published, NGO not vetted | Nothing to do now. ai4good checks your organisation's registration details first. We will email you when you are vetted. Then you can publish the brief. |
| Published, no volunteer | Nothing to do now. We email you when a volunteer accepts. |
| Volunteer matched | as today, because the project page has no note for this moment |

- The first line drops "In Your projects", because the NGO reads it there.
- The stage label "Brief ready for review", the buttons and the order of the cards stay. REQ-002 names the stage.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
Change REQ-002 or its acceptance test where the new behavior needs it.
In the pull request title and body, name no item id except this branch's own.
Before the pull request, run deslop, the comment audit and interrogate. The Codex lane runs in the review thread,
through the host. Gemini is almost out of allowance: at most one run, on the final version.
Then close the item as the Closing section says.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered
   usability hint to the founder. Check the thread for a hold. Take in main first. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 585`.

## The evidence bar
- The changed checks fail before the fix and pass after it, for each row of the table.
- `bun run at:verify req-002 --tier loop --expect` and `--tier integration --expect` pass on the final head.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
