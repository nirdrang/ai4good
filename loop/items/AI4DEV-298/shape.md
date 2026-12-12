# AI4DEV-298 shape: volunteer consent assigns the project

Goal: a volunteer answers the founder's `invited` match. Accepting signs the first-project
volunteer terms when needed and then assigns the project (`projects.assigned_volunteer_id`),
which is the one thing every volunteer access path already checks (project row, reference
files, PRD workspace). Declining records the reason and an optional note. Pilot rules (d111):
no funding step, consent starts the project. Backend only; the invitation screen is built and
wired by other items.

## Data (new migration `supabase/migrations/20261212120000_volunteer_match_answer.sql`)

`public.volunteer_matches` gains:
- state check widened to `('invited','consented','declined')`
- `answered_at timestamptz` (null while invited)
- `decline_reason text` check in `('no-time','skills','not-interested','other')`
  (keys from the approved canvas `design/canvas/volunteer-invitation/project/Main.dc.html` reasonList)
- `decline_note text` check `char_length(decline_note) <= 300 and decline_note ~ '[^[:space:]]'`
- row checks: `(state = 'invited') = (answered_at is null)`;
  `(state = 'declined') = (decline_reason is not null)`;
  `decline_note is null or state = 'declined'`;
  `decline_reason is distinct from 'other' or decline_note is not null`.

The existing partial unique index (one invited per project) stays. A declined match frees the
project for a new founder match; `match_volunteer` already refuses an assigned project.

The signed terms are a row in the existing `public.acknowledgments` table, kind
`'volunteer_terms'`, `text_version` = the version agreed, `ip` = caller ip, `signer_name` =
the volunteer's GitHub handle (the same default volunteer signup uses), `signer_title` and
`authority_attestation` null (allowed since 20261209120000).

Definer function `public.answer_volunteer_match(p_account_id uuid, p_match_id uuid,
p_answer text, p_terms_version text, p_agreed_terms_version text, p_decline_reason text,
p_decline_note text, p_ip inet) returns jsonb`, `security definer`, `set search_path = ''`,
execute revoked from public and granted to service_role only. Same style and error
convention as `match_volunteer` in `20261211120001_volunteer_matches.sql` (errcode + `detail`
= refusal kind). Steps:
1. `perform public.assert_account_active(p_account_id)`.
2. Lock the match `for update`. Not found, or `volunteer_id <> p_account_id`, or its project
   is soft-deleted → `no-such-match` (P0002). Never reveal another volunteer's match.
3. Lock the project row `for update`.
4. Already answered: the same answer again returns the current row with `changed: false`;
   a different answer → `already-answered` (55000).
5. accept:
   - if no acknowledgment of kind `volunteer_terms` with `text_version = p_terms_version`
     exists for the caller: when `p_agreed_terms_version is distinct from p_terms_version`
     → `terms-required` (55000; message names the current version); otherwise insert the
     acknowledgment (terms_signed = true).
   - project already assigned to someone else → `already-assigned` (55000).
   - update the match to `consented`, `answered_at = clock_timestamp()`; then set
     `projects.assigned_volunteer_id = p_account_id`. The acknowledgment is written first, so
     its `acknowledged_at` is never after the grant (AT-007.12).
6. decline: reason must be one of the four (else `invalid-request` 22023); note btrimmed,
   empty → null, over 300 → `invalid-request`; `other` without a note → `invalid-request`.
   Update the match to `declined`, `answered_at`, reason, note. Nothing else changes.
7. Return `{match_id, project_id, state, terms_signed, changed}`.

## Edge route

- `WRITE_ROUTES['answer-match'] = { surface: { kind: 'edge', rpc: 'answer_volunteer_match' }, standing: { kind: 'account-required', admits: ['volunteer'] } }`
- Refusal kinds added: `no-such-match`, `terms-required`, `already-answered`.
- `supabase/functions/_shared/volunteer-answer.ts`:
  - `export const VOLUNTEER_TERMS_VERSION = '1'` (the current material version; it changes
    only on a material change of the terms text, which is what makes re-acceptance fire).
  - Body is a discriminated union, parsed once at the boundary:
    `{ matchId, answer: 'accept', agreedTermsVersion?: string }` or
    `{ matchId, answer: 'decline', reason: DeclineReason, note?: string }`. Unknown keys,
    bad uuid, unknown answer or reason, note > 300, `other` without note → `invalid-request` 400.
  - `decideMatchAnswer(input: AccountWriteRouteInput): WriteRouteDecision<MatchAnswerArgs>`
    fills `p_terms_version` from the constant and `p_ip` from `input.ip`.
  - `renderMatchAnswer(value)` → `{ matchId, projectId, state, termsSigned, changed }`.
- `supabase/functions/answer-match/index.ts` like `match-volunteer/index.ts`.
- `supabase/config.toml`: `[functions.answer-match] verify_jwt = true` beside match-volunteer.
- Join the every-write-route sweeps exactly as the founder binding match did for
  `match-volunteer`: run `git show c52f9be -- tests/at/suites/req-001` and mirror each hunk
  (`_contract.ts` WriteSubject, `_fixture.ts`, `_integration.ts` deactivatedSubject /
  snapshotWrite / provisionActiveControl, `_live.ts`, `_policy-scan.ts`), plus any other
  catalog that lists write routes or definer functions (grep for `match_volunteer` and
  `match-volunteer` across `tests/` and `supabase/functions/`).

## Tests (`tests/at/suites/req-007/b-consent.test.ts`, via `atTest` from `./_bind.ts`)

Follow `a-admin-match.test.ts` for helpers (seed a confirmed project, provision admin and
volunteer, bearer, functionPost, sqlClient). Each id has a `loop` body (pure decision over
`decideMatchAnswer` through `writePipeline`) and an `integration` body (live stack).

- AT-007.11 nothing before consent. Integration: founder matches; the volunteer's probes of
  the project row (`restGet /projects?id=eq.`), the reference file list or download route the
  volunteer uses (find it: `viewer_may_read_project_files`, edge function `project-file`),
  and the PRD workspace open route (`prd-open`) all refuse or return nothing; no
  `volunteer_terms` acknowledgment exists; `assigned_volunteer_id` is null. After accept
  with agreement, the project row probe returns the project (proves consent is the gate).
  Loop: an ngo or admin caller is refused (`answer-match` admits volunteers only);
  malformed bodies are refused.
- AT-007.12 first consent fires the terms. Accept without `agreedTermsVersion` → 409
  `terms-required`, match still `invited`, no acknowledgment, project unassigned. Accept
  with the current version → 200 `consented`, `termsSigned: true`, acknowledgment row with
  kind `volunteer_terms`, text_version current, ip recorded, and `acknowledged_at <=
  answered_at`; project assigned to the volunteer.
- AT-007.13 re-fire only on change. Same volunteer, second project matched later: accept
  without agreement → 200, `termsSigned: false`, still exactly one acknowledgment. Another
  volunteer whose only acknowledgment row has an older text_version (insert it by SQL as
  `'0'`) → `terms-required`; with agreement → 200 and a new row at the current version.
- AT-007.16 decline recorded. Decline with reason `skills` and a note → 200 `declined`, row
  has `answered_at`, reason, note; project unassigned; a later accept → 409
  `already-answered`; `other` without note → 400; an NGO reading `volunteer_matches` sees
  nothing.

Remove the four ids from `z-pending.test.ts`. Update `tests/at/expected/req-007.json` so the
four ids are green in both tiers (keep its format). In
`.taskmaster/docs/acceptance/at-req-007.md` append to AT-007.11 one bracketed pilot note
tagged `[d111: in the pilot no volunteer has repo, virtual key or Linear access at all; the
probe covers the access the pilot has: the project row, its reference files and the PRD
workspace, each opened only by the assigned volunteer]`.

## Rules
- Code carries almost no comments (project CLAUDE.md). No comment in new code unless it is a
  vendor/platform constraint.
- Match existing style. Surgical changes.
- Loop tier must pass: `bun run at:verify req-007 --tier loop --expect`, plus
  `bun run at:verify req-001 --tier loop --expect`, typecheck (`bun run typecheck` or what
  package.json names) and lint if present. The lead runs the integration tier.
