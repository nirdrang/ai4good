# Shape for AI4DEV-295 (admin-only match log)

Goal: the platform admin reads every match event (kind, timestamp, reason) through an edge
route; an NGO, a volunteer and an unauthenticated caller get nothing.

## Data

`public.volunteer_match_events`, append-only, one row per transition of a match:

| column | type | note |
|---|---|---|
| id | uuid pk | |
| match_id | uuid not null | references volunteer_matches(id) on delete cascade |
| kind | text not null | check in (invited, consented, declined, expired, released) |
| reason | text not null | non-blank, trimmed |
| actor_id | uuid null | references accounts(id); null when the system acts (expiry) |
| occurred_at | timestamptz not null | default clock_timestamp() |

`unique (match_id, kind)`: a transition is logged once, so a retried producer converges.
No grant to anon, authenticated or service_role on the table; RLS on, no policies. Rows are
written only inside definer functions, in the same transaction as the state change they log.

The five kinds are the log's vocabulary now. Producers outside this item add their insert
when they land: consent and decline (the consent item), expiry (the invitation wiring),
release (REQ-027). Candidacy is not in the pilot.

## Writes

One `after insert or update of state` trigger on `volunteer_matches` logs every state the
match enters, in the same transaction, with `kind = new.state`. Reason and actor per kind:
invited = the match reason and the admin; consented = a fixed sentence and the volunteer;
declined = `decline_reason: decline_note` and the volunteer. A later state (expired,
released) has no reason in the trigger yet, so its producer fails on the not-null reason
until it extends the trigger: it cannot forget the log. `match_volunteer` and
`answer_volunteer_match` stay unchanged. Existing rows are backfilled once.

## Read

Definer `match_log(p_account_id uuid) returns jsonb`, execute for service_role only. It
asserts the caller is active and a platform admin (else 42501, detail
`not-a-platform-admin`), and returns the events newest first, each with match_id,
project_id, volunteer_id, kind, reason, actor_id, occurred_at.

Edge route `match-log` (POST, verify_jwt), shaped like `volunteer-profile`: 401 with no
caller, 403 for any non-admin with no event data in the body, 200 `{ ok, events }` for the
admin.

## Tests

- AT-007.18 green: NGO, volunteer and unauthenticated calls to `match-log` are refused with
  no events in the body; a direct REST read of `volunteer_match_events` returns nothing for
  each of them.
- AT-007.17: drives a real invite + accept and a second invite + decline, reads the log
  through `match-log` as the admin, asserts each event with its timestamp, reason and actor,
  then stays pending for expiry and release. Founder decision pending on how the pilot counts it.
