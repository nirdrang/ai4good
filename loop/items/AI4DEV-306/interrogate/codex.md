Found four failures at `bc1cee3` using the real invitation route and shared Supabase stack. Each finding came from `bun .review-invitation-306.ts --browser`. [Repro script](/tmp/interrogate306/wt-codex/.review-invitation-306.ts) · [Every command and its full output](/tmp/interrogate306/wt-codex/.review-invitation-306-commands.txt)

### 1. An overdue invitation blocks a replacement match

```text
late answer and stored state {"status":409,"kind":"expired","state":"invited","past_deadline":true,"seven_days":true,"expiry_events":0}
replacement before a read {"status":409,"kind":"already-matched"}
expiry after match-log read {"state":"expired","past_deadline":true,"seven_days":true,"expiry_events":1,"reason":"no answer by 2026-12-18"}
replacement after a read {"status":200,"state":"invited"}
```

**Expected** — After the deadline, a late answer returns `409 expired`, the old match records one `expired` event with a reason, and a replacement invitation succeeds without a separate log read.

### 2. The invitation shows an open question as settled

```text
confirmed brief review gap {"acceptedGap":true,"bookingQuestion":"Who should book volunteers into shifts?","renderedOpenQuestion":null,"renderedSettledSection":"Volunteers book shifts themselves."}
```

**Expected** — The volunteer sees “Who should book volunteers into shifts?” under “Still to decide,” with its importance. The NGO’s confirmed brief recorded it as open. [Brief mapping](/tmp/interrogate306/wt-codex/supabase/functions/_shared/volunteer-invitation.ts:96)

### 3. A second invitation misstates when the volunteer signed the terms

```text
accept two invitations {"firstAnswer":{"status":200,"termsSigned":true},"secondBefore":{"kind":"invited","terms":{"kind":"current","agreedOn":"2026-12-18"}},"secondAnswer":{"status":200,"termsSigned":false},"storedAgreements":1,"secondAfter":{"acceptedOn":"2026-12-18","terms":{"kind":"with-accept","version":"1","renewed":false}}}
accepted screen terms message "✓ Done: you agreed to the volunteer terms and accepted."
```

**Expected** — The second invitation reports `{"kind":"earlier","agreedOn":"2026-12-18"}` and shows the earlier agreement date. The volunteer signed only when accepting the first invitation. [Consent summary mapping](/tmp/interrogate306/wt-codex/supabase/functions/_shared/volunteer-invitation.ts:171)

### 4. Signing in from an invitation loses the invitation link

```text
after sign-in from invitation {"path":"/sign-in?step=home","heading":"Your volunteer profile","showsInvitation":false}
```

**Expected** — After successful sign-in, the volunteer returns to the same `/invitations/<matchId>` and sees the invitation. [Invitation route](/tmp/interrogate306/wt-codex/src/routes/invitations/$matchId.tsx:15)

Typecheck passed, and all eleven invitation acceptance cases passed at the loop tier. The live repro also confirmed identical `404` responses for another account reading a known invitation and an unknown ID. The full integration tier remains unverified because its runner resets the shared database.