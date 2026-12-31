# Resume note for item 602 (site start page)

Branch: claude/project-thread-ai031i. Brief: loop/items/item-602/brief.md. Item claimed In Progress.

Done:
- Writer lane built the page, the `as` pre-selection and AT-001.52 (13a446c7); deslop b64f3feb;
  site title fix 7390c8a0 (every page said "Lovable App"; Gemini persona hint, only one option fits).
- req-001 loop tier after 7390c8a0: exit 0, 42 green / 7 red as declared, AT-001.52 green.
  Writer's integration run on 13a446c7: exit 0, 33 green / 16 red as declared, AT-001.52 green.
- Persona review round 1 (codex-review/): Codex nonprofit ALL WORKS, Codex volunteer ALL WORKS,
  Gemini nonprofit ALL WORKS. Gemini used one run; it plays no further seat this week.
- Vote on sign-up button placement (vote/): ballot and voters recorded; 6 of 8 settles.
  Codex seats v1-v4: A, A, A, A. Claude seats v5-v8 requested from the host.
- interrogate: Codex adversary one finding, dropped (quoted `as` is TanStack's JSON encoding of
  the same value; unknown values are ignored). Gemini seat: named dropout to keep its last weekly
  allowance for the founder video. Opus adversary requested from the host.

Hints and where they go:
- Founder (money, privacy, public claims): is it free / any later cost; could anyone see the
  people we serve (open source); who runs ai4good, contact; does a volunteer always take a project.
- Declined, already decided by the ruled sign-in design: GitHub wording on sign-up and sign-in,
  no wordmark link on sign-in pages.
- Not done here (not needed for the pilot): example needs, volunteer task size and hours,
  licence and portfolio links, "no technical skills needed" line.

Since then:
- Vote 1 (button placement) settled: 8 of 8 for A, explanation first. Comment audit: no findings.
- Claude personas: no start-page defect. Volunteer persona: the wordmark on sign-in pages is not a
  link home (ruled sign-in design, listed under Not done here).
- Opus adversary: finding verified. `/sign-in?step=sign-up&as=admin` submits
  account_type "admin" (root route passes the raw search through Route.useSearch). Also the test
  does not catch it. Fix lane writer-2 (/tmp/lead/writer-2.md).
- PR 780 opened, Nir assigned.
- Vote 2 (founder's list, money and privacy): A as built, B adds "Free for nonprofits during our
  pilot: ai4good pays for the AI work." and the shipped privacy sentence in step 3. Codex seats
  B, A, B, B; Claude seats v5-v8 requested. Option B lives in .claude/worktrees/item-602-option-b.

Next:
1. Read writer-2's result, rerun the probe, push, check CI on PR 780.
2. Tally vote 2; then phone videos (nonprofit, volunteer) per ux-decision "Show" and one card to
   Nir: the wording, with A and B. Gemini already played its persona in round 1.
3. /doc-sync check for AT-001.52.
4. Merge after Nir's answer, CI green on the exact head, findings settled.
