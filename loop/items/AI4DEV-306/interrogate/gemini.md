Here are the four proven failures found against the live local Supabase stack and wired app for AI4DEV-306 (volunteer invitation screen wiring). Repro scripts were kept untracked in this worktree ([repro-backend.ts](file:///tmp/interrogate306/wt-agy/repro-backend.ts) and [repro-ui-wiring.ts](file:///tmp/interrogate306/wt-agy/repro-ui-wiring.ts)).

---

## Findings

### 1. Expired invitations block `match-volunteer` from reassigning the project (and hand back the expired match on re-invite)

`expire_volunteer_matches()` in [20261218120000_volunteer_invitation.sql](file:///tmp/interrogate306/wt-agy/supabase/migrations/20261218120000_volunteer_invitation.sql#L83-L126) is called by `volunteer_invitation` and `match_log`, but `match_volunteer` ([20261211120001_volunteer_matches.sql](file:///tmp/interrogate306/wt-agy/supabase/migrations/20261211120001_volunteer_matches.sql#L98-L109)) was not updated to expire overdue rows first, and `answer_volunteer_match` refuses expired rows by raising an exception (which rolls back without persisting the `expired` state). After `answer_by` passes—even after `answer-match` has already refused the volunteer with `409 expired`—the row remains `state = 'invited'`, so:
- Calling `match-volunteer` for a different volunteer fails with `409 already-matched`.
- Calling `match-volunteer` for the same volunteer returns `200` with `changed: false` and the old expired `matchId` (which cannot be answered).

**Command:**
```bash
bun repro-backend.ts
```

**Output printed (FINDING 1 REPRO):**
```text
=== FINDING 1 REPRO: Expired invitation blocks match-volunteer & stays unlogged until read ===
  answer-match (vol1 accept after answer_by): 409 {"ok":false,"kind":"expired","reason":"answer_volunteer_match refuses 66ebfade-34d6-4833-8a81-d3455fcf6402: the invitation expired on 2026-12-18 20:50:31.626375+00"}
  match-volunteer (new vol2 after answer_by): 409 {"ok":false,"kind":"already-matched","reason":"match_volunteer refuses 3e746748-e34c-4f0e-bf95-b508ef448b71: another volunteer already holds the invited match"}
  match-volunteer (same vol1 after answer_by): 200 {"ok":true,"matchId":"66ebfade-34d6-4833-8a81-d3455fcf6402","projectId":"3e746748-e34c-4f0e-bf95-b508ef448b71","volunteerId":"21e3534a-fb40-4051-a10e-96d21846d69f","state":"invited","changed":false} returnedOldExpiredMatch= true
  match-log triggers expiry: [
  {
    kind: "invited",
    reason: "initial match",
    actor_id: "4fbeeb20-fce4-4ac6-8f7f-869722fdef0f",
  }, {
    kind: "expired",
    reason: "no answer by 2026-12-18",
    actor_id: null,
  }
]
  match-volunteer (new vol2 AFTER match-log): 200 {"ok":true,"matchId":"10f859f5-0b5f-475a-8174-9b707ae75f71","projectId":"3e746748-e34c-4f0e-bf95-b508ef448b71","volunteerId":"da0ba0e9-cab0-4bad-8718-5cfcb42fefbe","state":"invited","changed":true}
```

**Output the intent requires:**
Once an unanswered invitation passes `answer_by`, it is expired, its expiry is recorded in `volunteer_match_events`, and `match-volunteer` can immediately create a fresh invited match (`200`, `changed: true`, new `matchId`) for either another volunteer or the same volunteer without first requiring someone to read `match-log` or `volunteer-invitation`.

---

### 2. Decline notes within the UI's 300-character limit fail with HTTP 400 and leave the dialog stuck with no error

The screen counts decline note length in grapheme clusters (`Intl.Segmenter` in [model.ts](file:///tmp/interrogate306/wt-agy/src/components/volunteer-invitation/model.ts#L95-L106)), whereas [volunteer-answer.ts](file:///tmp/interrogate306/wt-agy/supabase/functions/_shared/volunteer-answer.ts#L64) (`[...note].length > 300`) and [20261218120000_volunteer_invitation.sql](file:///tmp/interrogate306/wt-agy/supabase/migrations/20261218120000_volunteer_invitation.sql#L229) (`char_length(v_note) > 300`) count Unicode code points. When a volunteer types a note containing combining accents (such as NFD `e\u0301`) or multi-codepoint emoji that is at most 300 graphemes but over 300 code points, the UI displays `200 of 300 characters`, allows submission, `answer-match` rejects it with `400 invalid-request`, and the screen swallows the error (`save-failed` in [state.ts](file:///tmp/interrogate306/wt-agy/src/components/volunteer-invitation/state.ts#L185-L186) only resets `saving: null`).

**Command:**
```bash
bun repro-ui-wiring.ts
```

**Output printed (UI REPRO 1):**
```text
=== UI REPRO 1: Decline note with 200 graphemes (400 code points) ===
  counter shown in UI: 200 of 300 characters
  answer-match response: [{"status":400,"body":"{\"ok\":false,\"kind\":\"invalid-request\",\"reason\":\"the decline note holds at most 300 characters\"}"}]
  after submit: dialogStillOpen= 1 submitLabel= "Decline the project" alertCount= 0 declinedShown= 0 dbState= invited
```

**Output the intent requires:**
The UI and backend agree on the 300-character limit for decline notes: either a note the UI counts as `200 of 300 characters` is accepted and saved (`200`, `dbState = declined`), or the UI enforces the same code-point limit before submission so the volunteer cannot submit a note that the server silently rejects.

---

### 3. `volunteerInvitationPort.answer()` fails silently on `401` (expired/revoked session) and `409` refusals while still `invited`

In [volunteer-invitation-port.ts](file:///tmp/interrogate306/wt-agy/src/lib/volunteer-invitation-port.ts#L178-L196), `load()` maps HTTP `401` to `{ kind: "signed-out" }`, but `answer()` throws on `401` and also throws on any `409` refusal when the reloaded match is still `invited` (such as `already-assigned` or `terms-required`), discarding the reloaded snapshot. In [InvitationScreen.tsx](file:///tmp/interrogate306/wt-agy/src/components/volunteer-invitation/InvitationScreen.tsx#L90-L96) and [state.ts](file:///tmp/interrogate306/wt-agy/src/components/volunteer-invitation/state.ts#L185-L186), any rejection from `port.accept`/`port.decline` only resets `saving: null`, leaving the dialog open with zero visible feedback or sign-out transition.

**Command:**
```bash
bun repro-ui-wiring.ts
```

**Output printed (UI REPRO 2 & UI REPRO 3):**
```text
=== UI REPRO 2: Session revoked (401) during Decline submit ===
  server-side logout status: 204
  answer-match response: [{"status":401,"body":"{\"ok\":false,\"reason\":\"authenticate before calling answer-match\"}"}]
  after submit: signedOutShown= 0 dialogStillOpen= 1 submitLabel= "Decline the project" alertCount= 0

=== UI REPRO 3: 409 already-assigned while page is open (still invited) ===
  network after click: [{"url":"answer-match","status":409,"body":"{\"ok\":false,\"kind\":\"already-assigned\",\"reason\":\"answer_volunteer_match refuses d21601b2-05c3-4a73-bb28-4d9aaa24c24d: the project already has an assigned volunte"},{"url":"volunteer-invitation","status":200,"body":"{\"ok\":true,\"viewer\":{\"name\":\"Vol v3a\",\"email\":\"ui-repro-1797627274770-c508a3-v3a@example.com\",\"github\":\"gh-a764a92fc6644aa1\"},\"invitation\":{\"projectTitle\":\"Shif"}]
  after submit: dialogStillOpen= 1 submitLabel= "Agree and accept" alertCount= 0
```

**Output the intent requires:**
On `401` during accept/decline, the screen transitions to the signed-out state (matching `load()`). On a `409` refusal where the match remains `invited` (such as `already-assigned` or `terms-required`), the screen surfaces the refusal or reloads the updated invitation/terms state rather than resetting the button with `alertCount = 0`.

---

### 4. Overlapping invitations misclassify a one-step accept (`termsSigned: false`) as `with-accept`

`consentTerms()` in [volunteer-invitation.ts](file:///tmp/interrogate306/wt-agy/supabase/functions/_shared/volunteer-invitation.ts#L171-L185) classifies an agreement as `{ kind: 'with-accept' }` whenever any `volunteer_terms` acknowledgment timestamp falls between `match.invited_at` and `match.answered_at`. If a volunteer has two open invitations (`m1` and `m2`), accepts `m2` first (signing terms version 1), and then accepts `m1` in one step without signing terms again (`answer-match` returns `termsSigned: false`), `volunteer-invitation` returns `match.consent.terms = { kind: 'with-accept', version: '1', renewed: false }` instead of `{ kind: 'earlier', agreedOn: ... }`.

**Command:**
```bash
bun repro-backend.ts
```

**Output printed (FINDING 2 REPRO):**
```text
=== FINDING 2 REPRO: Overlapping invitations misclassify earlier terms agreement as with-accept ===
  accept m2 (signs terms v1): 200 {"ok":true,"matchId":"221b2701-0d75-4040-957b-f75a5c71e204","projectId":"c5149516-bdf3-4ddf-95ac-6733a682db5d","state":"consented","termsSigned":true,"changed":true}
  read m1 before accept: {"kind":"invited","terms":{"kind":"current","agreedOn":"2026-12-18"}}
  accept m1 (one-step, no terms signed): 200 {"ok":true,"matchId":"49b96ef2-5e51-405b-964c-6bb2499d0db5","projectId":"727f8abb-95a8-4e4f-98da-3ed9fec48c4a","state":"consented","termsSigned":false,"changed":true}
  read m1 after accept -> consent: {"acceptedOn":"2026-12-18","terms":{"kind":"with-accept","version":"1","renewed":false}}
```

**Output the intent requires:**
Because the volunteer agreed to the terms earlier (when accepting `m2`) and accepted `m1` in one step (`termsSigned: false`), `volunteer-invitation` for `m1` returns `match.consent.terms = { kind: "earlier", agreedOn: "2026-12-18" }` (so the screen shows *"you accepted. You agreed to the volunteer terms on 18 December 2026."* rather than *"you agreed to the volunteer terms and accepted."*).

---

## Commands Run and Outputs

1. **`git diff --stat 9269414..HEAD`**
   - Exit 0: 37 files changed, 2408 insertions(+), 107 deletions(-).
2. **`git diff 9269414..HEAD -- src/components/ supabase/functions/_shared/edge.ts supabase/functions/_shared/write-routes.ts supabase/config.toml tests/at/vitest.config.ts tests/at/suites/req-001/_policy-scan.ts`**
   - Exit 0: inspected diffs for `InvitationView.tsx`, `model.ts`, `supabase/config.toml`, `edge.ts`, `write-routes.ts`, `_policy-scan.ts`, and `vitest.config.ts`.
3. **`bunx supabase status -o json`**
   - Exit 0: reported local API `http://127.0.0.1:44321`, DB `postgresql://postgres:postgres@127.0.0.1:44322/postgres`, Mailpit `http://127.0.0.1:44324`, and keys.
4. **`psql "postgresql://postgres:postgres@127.0.0.1:44322/postgres" -c "SELECT p.proname, p.proacl ..."`**
   - Exit 0: confirmed `service_role`-only execute grants on `answer_volunteer_match`, `match_log`, `match_volunteer`, `volunteer_invitation`, and `postgres`-only on helper/trigger functions (`current_volunteer_terms_version`, `expire_volunteer_matches`, `log_volunteer_match_event`, `set_volunteer_match_answer_by`).
5. **`psql ... -c "\d+ public.volunteer_matches" -c "\d+ public.volunteer_terms_versions" -c "\d+ public.volunteer_match_events" -c "\d+ public.acknowledgments"`** and schema/index checks for `org_vetting`, `discovery_confirmations`, `discovery_scopes`, `discovery_files`, `org_memberships`, `assert_account_active`, and `volunteer_terms_versions` rows
   - Exit 0: verified constraints, triggers, RLS policies, unique indexes, and single seeded terms row (`version = '1'`, `ordinal = 1`, `published_on = 2026-12-18`, 6 points).
6. **`bun run typecheck`**
   - Exit 0: `typecheck OK: all four projects clean` (app, acceptance tests, verify drive, fixture shell).
7. **`bun run at:verify req-007 --tier loop --expect`**
   - Exit 0: `41 P0: 20 green, 21 red, 0 missing` — `AT-007.33` through `AT-007.43` all green at loop tier, matching [tests/at/expected/req-007.json](file:///tmp/interrogate306/wt-agy/tests/at/expected/req-007.json).
8. **`bun repro-probe.ts`** (initial exploratory probe, replaced by `repro-backend.ts`)
   - Exit 0: verified other volunteer, NGO admin, platform admin, and no-account user all received byte-identical `404 {"ok":false,"kind":"no-such-match","reason":"no such invitation"}` vs unknown UUID; verified own volunteer read before consent did not leak coordinator name/title or file names; verified missing `discovery_scopes`/files returned `200`; verified deactivated volunteer received `403 account-deactivated`; reproduced Findings 1, 2 (API), and 4.
9. **`bun repro-ui-wiring.ts`**
   - Exit 0: reproduced Findings 2 and 3 in headless Chromium against Vite + live local Supabase, and confirmed control case (expiry while page is open transitions cleanly to `Invitation ended`).
10. **`bun repro-backend.ts`**
    - Exit 0: reproduced Findings 1 and 4 against live local Supabase, and verified sanity checks (`GET` -> `405`, unauthenticated `POST` -> `401`, non-UUID `matchId` -> `400`, soft-deleted project read -> `404` byte-identical to unknown UUID).
11. **`git status --short`**
    - Exit 0: only untracked files (`repro-backend.ts`, `repro-ui-wiring.ts`, and pre-existing `supabase/functions/.ca-bundle.crt`); no tracked files modified or staged.