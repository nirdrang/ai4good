# Design: the planning chat closes when PRD work starts

Goal: once the matched volunteer opens the PRD workspace for the first time, the planning chat
shows the frozen brief read-only, and the server refuses every planning-chat write.

## The fact

`prd_records` holds one row for each project whose PRD was opened, and
`prd_records.discovery_revision` is the revision the PRD received. "Frozen" is derived from that
row. No second flag, no new lifecycle stage, no backfill.

The frozen revision is the newest *confirmed* revision. The NGO may hold a newer, unconfirmed
revision at that moment. The screen must show the frozen one and say that the later changes
are not part of it.

## Server: one migration

1. `refuse_frozen_discovery(p_project_id uuid)` raises P0001, detail `discovery-frozen`, when a
   `prd_records` row exists. Its reason is written for the NGO.
2. `discovery_turn_reserve`, `discovery_brief_commit` and `discovery_file_commit` call it right
   after they lock the project row, before any other project rule, so every refused write names
   the real cause (today a confirmed project answers `finished`, and `finish` answers 200).
   `prd_open_begin` locks the same row, so a write and the opening cannot interleave.
   `discovery_file_commit` then loses its inner `not exists (... prd_records ...)` check.
   The operator restore (`restore_project_file`) is recovery, not an NGO edit. It stays.
3. The existing trigger function `prd_refuse_discovery_revision` calls the same function. It
   stays the backstop for any other revision insert.
4. An after-insert trigger on `prd_records` settles what is in flight, once, at the moment of
   the freeze: open `discovery_turns` become `failed` with zero charge and their reserved free
   credit released (as `discovery_turn_reserve` does for an abandoned turn), and
   `discovery_files` in `reading` become `failed` with an NGO-readable reason. The later settle
   then answers `turn-not-open` and the later file read stops, both with no new branch.
5. `discovery_brief_payload` returns the frozen revision instead of the latest one when a
   `prd_records` row exists, and a new member `frozen`: null, or
   `{"later_changes": boolean}`.

## Edge

- `prepareDiscoveryBrief` refuses with `discovery-frozen` first when the read is frozen.
- `conversationAnswer` and `discovery-conversation` pass it on as
  `state.frozen: { laterChanges: boolean } | null`.

## Screen

`DiscoveryState.frozen` picks one component at the load boundary. `DiscoveryScreen` and
`DiscoveryReview` have the same loader today. Extract it as one hook that loads, subscribes,
and swaps to the frozen state when a refresh reports it. When frozen, both render
`FrozenDiscovery`. It takes no port, so it cannot write. No `readOnly` flag goes into the
composer, the brief panel, the files card or the review.

`FrozenDiscovery` shows, in order: the project header with Account; a status region that says
the volunteer started the detailed plan, that this brief is closed, which revision the plan is
written from, and (only when true) that later unconfirmed changes are not in it, with a button
to the detailed plan (`/prd/$organizationId/$projectId`); the existing `DiscoveryDocument`; and
the chat history, collapsed, read-only.

A write that loses the race gets `discovery-frozen`. The port refreshes after a refused chat
send as it already does after other writes, so an open screen swaps by itself.

NGO-facing words say "detailed plan", as the screens do today, never "PRD".

## Rejected

- A `readOnly` prop through the existing chat and review screens: about ten controls each need
  the flag, and one missed control is a hole.
- A new intake stage that every write already checks: it copies a fact `prd_records` holds, and
  the lifecycle engine is parked.
- Only database triggers on each table: the earlier `finished` rule answers first, and `finish`
  on a confirmed brief inserts nothing and answers 200.

## Tests

AT-004.74 becomes real in both tiers and moves from red to green in
`tests/at/expected/req-004.json`.
