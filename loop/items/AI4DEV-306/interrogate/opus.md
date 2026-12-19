# Adversarial review: volunteer invitation screen wiring (AI4DEV-306), Opus lane

Worktree: /tmp/interrogate306/wt-opus at bc1cee3. The reviewed range is 9269414..HEAD.

Repro files, all in the worktree and none staged:
- /tmp/interrogate306/wt-opus/tests/at/suites/req-007/zz-probe-opus.test.ts is a live probe against the shared stack. It uses fresh accounts and projects and changes no schema.
- /tmp/interrogate306/wt-opus/.opus-repro/opus-run.sh runs that one file under vitest with AT_TIER=integration. It does no database reset and does not use at:verify.
- /tmp/interrogate306/wt-opus/.opus-repro/opus-note.ts is an offline check of the decline-note counting.

## Findings

### 1. A consent can show "terms signed with this accept" when the terms were signed for another invitation

The edge renderer `consentTerms` in supabase/functions/_shared/volunteer-invitation.ts decides that the terms were signed with an accept if any volunteer-terms acknowledgment falls between this match's `invited_at` and `answered_at`. It does not check which accept wrote the acknowledgment. `match_volunteer` lets one volunteer hold invitations to two projects. Suppose that volunteer accepts the newer invitation B first, which signs the terms, and then accepts the older invitation A, which signs nothing. Invitation A then also reports that the terms were signed with its accept.

Command: `bash .opus-repro/opus-run.sh suites/req-007/zz-probe-opus.test.ts --reporter=verbose --silent=false | grep PROBE`

Output:
```
PROBE accept B: {"status":200,"json":{...,"state":"consented","termsSigned":true,"changed":true}}
PROBE accept A (no terms needed): {"status":200,"json":{...,"state":"consented","termsSigned":false,"changed":true}}
PROBE read A consent: {"status":200,"consent":{"acceptedOn":"2026-12-18","terms":{"kind":"with-accept","version":"1","renewed":false}},...}
PROBE acks: [{"text_version":"1","acknowledged_at":"2026-12-18T20:49:30.483Z"}]
PROBE match times: [{"id":"ee24…(B)","created_at":"…20:49:30.318Z","answered_at":"…20:49:30.484Z"},{"id":"298b…(A)","created_at":"…20:49:28.763Z","answered_at":"…20:49:32.047Z"}]
```

Required output: the server itself answered `termsSigned:false` for A. So A's consent should read `{"kind":"earlier","agreedOn":"2026-12-18"}`, not `with-accept`. As it stands, the started screen for A tells the volunteer that they agreed to the terms when they accepted A, and that is not what the database recorded.

### 2. The decline dialog accepts notes that the server refuses, so the decline fails

The screen counts the note in grapheme clusters: `textLength` uses `Intl.Segmenter` in src/components/volunteer-invitation/model.ts. `answer-match` counts code points (`[...note].length` in volunteer-answer.ts), and the SQL counts them with `char_length`. A note within the screen's limit of 300 can therefore be over the server's limit. Examples are flags, emoji with skin tones, and decomposed accents. The real port then throws `answer-match answered 400 invalid-request`, so the volunteer cannot decline. Both counting rules existed before this change. This change is what connects the screen to the server, so this is the first time a user can hit the mismatch.

Command: `bun .opus-repro/opus-note.ts`
```
UI textLength 200 of 300 clipNote unchanged true
edge parse {"ok":false,"reason":"the decline note holds at most 300 characters"}
UI textLength (e + combining acute x300) 300 edge {"ok":false,"reason":"the decline note holds at most 300 characters"}
```
Live, from the same probe run as finding 1:
```
PROBE decline with 200-grapheme note: {"status":400,"json":{"ok":false,"kind":"invalid-request","reason":"the decline note holds at most 300 characters"}}
```
Required output: a note the screen shows as "200 of 300 characters" is stored, and the decline succeeds (status 200, state declined). The alternative fix is for the screen and the server to count the same way.

### 3. After the answer-by passes, matching still treats the invitation as live until something reads the invitation or the match log

Expiry happens only when `volunteer_invitation()` or `match_log()` runs `expire_volunteer_matches()`. `match_volunteer` does not run it. Take an invitation whose answer-by has passed and that nobody has read since. If the admin matches the same volunteer again, they get the old match back as `state:"invited"` with `changed:false`, and that match cannot be answered. If the admin matches another volunteer, that is refused with `already-matched`.

Same command as finding 1:
```
PROBE re-match same volunteer after answer-by: {"status":200,"json":{"ok":true,"matchId":"48322202-…","state":"invited","changed":false},"original":"48322202-…"}
PROBE match another volunteer after answer-by: {"status":409,"json":{"ok":false,"kind":"already-matched",...}}
PROBE late accept: {"status":409,"json":{"ok":false,"kind":"expired",...}}
PROBE read D: {"status":200,"match":{"kind":"expired"}}
```
Required output: the intent says an unanswered invitation expires at its answer-by. So `match_volunteer` should see the old match as expired. A new volunteer can then be invited, and a re-match of the same volunteer creates a new invitation rather than returning a match whose own read says `expired`. The architecture only names the two readers that must expire first, so this is a gap the spec left open, not a deviation from it. It is a real wrong answer that an admin can hit today.

## Checks that held (run, no finding)

All of these come from the same probe run:
- A different volunteer reading the match, and an unknown id, both gave `404 {"ok":false,"kind":"no-such-match","reason":"no such invitation"}`. The two answers are identical.
- Before consent, the owner's read returned the keys `ok, viewer, invitation, terms, match`. It had no coordinator and no files, and `match` was `{"kind":"invited","terms":{"kind":"never"}}`.
- After consent, the coordinator was returned (`Dana Okonkwo`, `Executive Director`).
- Accepting after the answer-by gave `409 kind expired`.
- The expired read gave `{"kind":"expired"}`. The match log row was `{"kind":"expired","reason":"no answer by 2026-12-17","actor_id":null}`, so the reason is not empty.
- `psql $DB_URL -c "select grantee, privilege_type from information_schema.routine_privileges where routine_name in ('answer_volunteer_match','volunteer_invitation','match_log')"` showed only `postgres` and `service_role` with EXECUTE. There is no anon or authenticated grant.

## Commands run
1. `git status; git log --oneline -3; git diff --stat 9269414..HEAD`: head bc1cee3, with 37 files changed.
2. The `routine_privileges` query above: 6 rows, postgres and service_role only.
3. `psql … -c "\d public.discovery_scopes" -c "\d public.volunteer_matches" -c "\d public.acknowledgments"`: schema read only.
4. `bash .opus-repro/opus-run.sh suites/req-007/zz-probe-opus.test.ts`. The first two attempts failed on harness setup: a wrong config path, and then the per-tier body-map rule. The third attempt passed with 1 test, and the verbose rerun printed the PROBE lines quoted above.
5. `bun .opus-repro/opus-note.ts`: output quoted in finding 2.
6. `bun run typecheck`: "typecheck OK: all four projects clean".

I did not run `db:reset`, `db:stop`, or `at:verify --tier integration`. I made no schema changes.
