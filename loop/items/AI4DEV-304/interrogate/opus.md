# Opus adversary (claude:opus@medium), interrogate round 1

Finding 1 (P0): leaving the editor while a save runs, then Discard, sends the volunteer back into the editor and keeps the edits. Only Save is disabled while saving; Cancel, nav-work, account-work and account-sign-out still show the discard dialog; the reducer's `saved` runs `goTo(home, "return")` whatever page is open, and `history.back()` lands on the editor entry.
- race.mjs (desktop, prd): Edit, hours 12, Save, at once Cancel + Discard -> editor shown, hours 12 kept.
- race2.mjs: nav-work during save + Discard -> editor shown; browser Back during save -> home, but "Your profile is saved." after Discard.
- race3.mjs: Account > Sign out during save + Discard, then sign in -> 12 hours a week (required 6).
Checks run clean: typecheck exit 0; at:verify req-014 loop --expect exit 0 (9 green, 7 pending as declared).
Probes: /tmp/interrogate304/opus-probes/ (not committed).
