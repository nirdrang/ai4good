# Design for AI4DEV-285 (planning chat phone wiring)

Goal: the planning chat screen runs on the real backend with the founder rulings of 2026-11-18. Finish needs the three key topics agreed, a kept-open "not sure" reply is free, and Publish, Undo, the fuel hold and the fuel spent today come from the server.

The screen components and the sample-data shell (`design/astra/`) do not change. The real port (`src/lib/discovery-port.ts`) and the server change.

## Data shapes

- `discovery_billing` gains the value `kept-open`. A turn with this billing reserves no credit, debits no free reply, and settles with `charged_credits = 0`.
- A kept-open request is: mode `answer`, at least one answer, every answer `certain = false`, and a blank note. It is decided once, in SQL `discovery_turn_reserve`, and mirrored in the loop-tier fixture SUT (`tests/at/suites/req-004/_fixture.ts`, its `reserve`).
- New table `discovery_publications(project_id, revision, published_at, published_by)`, primary key `(project_id, revision)`, immutable after insert like `discovery_confirmations`. Published means a row exists. The published brief is the brief at the highest published revision. A later Finish adds a row for its revision only while the organisation is vetted, so revoking vetting freezes the public brief at its last published revision.
- `discovery_brief_payload` gains two keys: `published` (`null`, or `{ revision, document, published_at }` for the latest confirmed revision) and `previous` (`null`, or `{ revision, document }` for revision minus one, used by undo).
- `discovery_usage` returns real `reserved_micros` (sum of open `fuel` turns of the project), `available_micros` = fuel minus that hold, and `spent_today_micros` (sum of `actual_micros` of settled `fuel` turns of the project on today's UTC day). `discovery_turn_reserve` sets `reserved_micros = 100000` (the hold) on a `fuel` turn.

## Rules, each in one place

1. Key topics (AT-004.81). `decideFinish` in `supabase/functions/_shared/discovery-brief.ts` refuses with kind `key-topics-open` when any key topic (`KEY_TOPIC_IDS`) is not agreed (`topicSettled`: agreed and not needs-review; not sure does not count). The reason names the missing titles: `Finish needs an agreed answer for: Main priority, Information handled.` The check runs before the acks checks and after the "already confirmed" replay. Add `key-topics-open` to `FinishDecision` kinds and to the write-refusal kinds if `parseWriteRefusalKind` needs it.
   `requiredAgreement` counts every key topic as required even when its stored `required` is false. The SQL ready check in `discovery_turn_reserve` counts `required = true or id in ('priority','info','owner')` the same way.
   The model cannot change a key flag: `key` is derived from the id in `snapshotOf`. Keep it that way; the test proves it.
   Prompt text: in `discovery-reply.ts` (the system text near "The NGO may still finish with open topics") say the NGO may finish with open topics except the three key topics (Main priority, Information handled, Maintenance owner), which need an agreed answer first; drop "Never say open topics prevent finishing" and say instead that only an open key topic prevents finishing. `DISCOVERY_STOP_RULE` in `discovery-prompt.ts` and skill `discovery-skills/04-complete-the-record.md` invite Finish only when the key topics are agreed; otherwise they keep the stop request and ask for the missing key topic.
   Fixtures: the AT-004.62 and AT-036.11 seeds must agree the three key topics so they keep passing.
2. Kept-open reply (AT-004.80). In `discovery_turn_reserve`, after the finished and ready checks, a kept-open request gets billing `kept-open`, `reserved_credits = 0`, no `discovery_allowance` debit, and skips the mode-changed and daily-limit refusals. Every other request keeps today's path.
   `replyCharge('kept-open')` returns `{ kind: 'free' }`. `DiscoveryTurnSqlRow.billing` gains `'kept-open'`.
   `replyUserText` in `discovery-turn.ts`: an uncertain answer whose text is exactly `I'm not sure yet. Keep it open.` is stored as that text, without the `Not sure. ` prefix, so the reloaded transcript shows the "Kept open · no charge" receipt (`keptOpenSend` in `src/components/discovery/model.ts`).
3. Publish. `discovery-brief` action `publish` with `revision`. `decideDiscoveryBrief` parses it. `prepareDiscoveryBrief` refuses `not-confirmed` ("Finish the planning chat before you publish the brief.") unless the stored confirmation is at the current revision and `revision` equals it; it is idempotent. `discovery_brief_commit` accepts `publish`: needs `v_confirmed` and `p_base_revision = v_revision`, inserts the publication row on conflict do nothing, returns the payload. `renderDiscoveryBrief` also returns `published` (`{ revision } | null`). `discovery-conversation` puts `published: boolean` and `publishedBrief` (the snapshot of the published document, via `snapshotOf`) in `state`.
4. Undo. `discovery-brief` action `undo` with `topicId` and `revision`. Refused `finished` once confirmed. Stale when `revision` is not the current revision. Refused `no-suggestion` ("There is no used suggestion to undo.") unless the current topic state is agreed with source `accepted-suggestion` and `previous` (revision minus one) exists. The new document is the current document with `topics` and `questions` copied from `previous`; person line `you-<next>` with text `You undid the suggestion for <title>`. Put the transition in `evolveBrief` as command `{ kind: 'undo-suggestion', topicId, previous: BriefDocument }`, so the rule is pure and testable. `discovery_brief_commit` accepts action `undo` like `accept`.
5. Port. `src/lib/discovery-port.ts`: `publish` posts `{ action: 'publish', revision }` and reads field `published`; `undoSuggestion` posts `{ action: 'undo', topicId, revision }` and reads `brief`. Delete the two "not available yet" refusals.

## Migrations

One file adds the enum value (Postgres cannot use a new enum value in the transaction that adds it). A second file, later version, holds the table, the replaced functions (`discovery_turn_reserve`, `discovery_usage`, `discovery_brief_commit`, `discovery_brief_payload`) and grants. Copy each function from its latest definition (`grep -ln "function public.<name>(" supabase/migrations/*.sql | tail -1`) and change only what the rule needs. Use versions after every existing file on `origin/main`.

## Tests

- AT-004.80 and AT-004.81 in `tests/at/suites/req-004/j-need-brief.test.ts`: replace `pendingUntilBuilt` with a real `default` body that runs at both tiers through the SUT (`sendMessage`, `briefAction`, `spendRows`, `turnRows`, `readConversation`), plus pure calls (`applyReplyTurn`, `decideFinish`) and source checks for the prompt text. Move both ids to `green` in `tests/at/expected/req-004.json` for loop and integration.
- Harness selftests beside `tests/at/harness/discovery-brief.selftest.ts` for undo, publish refusal and the key-topic finish rule.
- Do not change the screen tests AT-004.76 to .79 in this unit.

## Not in scope

The volunteer read of the published brief (the project page item builds it). Funded checkout. The AT-004.46 wording, which waits on the founder.
