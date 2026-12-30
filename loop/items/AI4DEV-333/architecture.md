# Design: the running app sends the emails it queues

## Facts measured on 2026-12-30
- The edge runtime opens a TCP connection to the local mail catcher at `inbucket:1025`.
- Literal values in `[edge_runtime.secrets]` of `supabase/config.toml` reach the edge functions, also with `--env-file`.
- `apply_delivery_results` is executable by `postgres` only, so no function can record a result today.
- Its failure branch sets `retrying` without a check, so a late failure can reopen a sent delivery.

## Two shapes
1. **A database sweep wakes one edge function (chosen).** Every minute pg_cron looks for due deliveries
   and calls the function through pg_net. The function claims, sends and records. This is the shape
   the coordinator sweep already uses. A retry needs no caller.
2. **Each producer wakes the sender after its commit.** The email leaves sooner. A producer that dies
   after its commit, or a mail server that is down, leaves nothing to retry the send. Rejected.

## State and owners
| State | Owner |
|---|---|
| Which deliveries are due | `notification_deliveries.available_at`, moved forward by the claim |
| Who may send a delivery now | `claim_notification_deliveries()`, with row locks and `skip locked` |
| Whether it was sent | `apply_delivery_results()` |
| How to reach the mail server | `NOTIFICATION_SMTP_HOST`, `NOTIFICATION_SMTP_PORT`, `NOTIFICATION_SENDER` |

One write does the lease and the backoff. The claim moves `available_at` forward by two minutes, then
four, and so on up to one hour. An accepted send becomes `sent` and is never due again. A rejected
send, a lost answer or a dead worker all leave the row unsent, and it comes due again. No delivery is dropped.

The claim takes the due deliveries of one event. The claim and the recording step both lock the event row
first, so they cannot deadlock. A claim that loses a race looks again, so an empty answer means nothing is due. A worker that dies loses at most the results of that event.

A worker that stalls past its claim must not send, because another worker may have the delivery by then.
It stops starting sends 100 seconds after it asked for the claim. The first claim lasts 120 seconds and one
send takes at most 10.

## Known limit
SMTP has no idempotency key. If the mail server accepts a message and the answer is lost, the retry
sends it again with the same `Message-ID`. The acceptance suite covers this by asking the mail
catcher first, which no real mail server offers. A mail service with an idempotency key closes it.
