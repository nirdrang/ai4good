# Resume note for item 599 (founder reads submitted briefs)

- Built: `scripts/read-briefs.ts` and `tests/at/harness/read-briefs.selftest.ts`. No server change: the platform admin already reads these tables under row level security.
- Proven on the local stack: 5 of 5 selftests; three broken versions of the script each fail one; a brief made through the app's own functions with live AI prints in full.
- Next: comment check, one Claude and one Codex review (Gemini has no allowance until 2 January 21:55 Israel time), pull request, merge, `/controller done 599`.
- After the merge the item stays open: "Done when" needs the founder to read a real brief from the hosted site, which waits for the preview secrets and the first backend deploy. The pull request body has no `Closes` line.
