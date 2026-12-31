# Resume note for item 599 (founder reads submitted briefs)

- Built: `scripts/read-briefs.ts` and `tests/at/harness/read-briefs.selftest.ts`. No server change: the platform admin already reads these tables under row level security.
- Proven on the local stack: 5 of 5 selftests; 14 broken versions of the script each fail the test; a brief made through the app with live AI prints in full.
- Reviews: comment check 0, one Claude and one Codex review. Fixed: paging past 1,000 projects, lone carriage returns, line breaks in titles, test gaps. Both repro sets rerun on the fix. Gemini is a recorded dropout (no allowance until 2 January 21:55 Israel time).
- Next: CI, merge, `/controller done 599`.
- After the merge the item stays open: "Done when" needs the founder to read a real brief from the hosted site, which waits for the preview secrets and the first backend deploy. The pull request body has no `Closes` line.
