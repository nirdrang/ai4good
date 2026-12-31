# Resume note: item 859 (planning chat when the AI is down)

- Built and pushed: a provider failure has its own kind, `ai-unavailable`; the raw reason goes to the function log; `AiUnavailable.tsx` is the new-chat screen. A tab that waits for an opening started elsewhere shows the same screen when it never arrives. Runbook updated.
- Words: persona vote, batch 859, settled 6 of 8 and 8 of 8. Result: /mnt/project-files/ux-quorum/859/result.md.
- Real drive with a stand-in AI (429, 500, back, another account): all passed, `evidence/drive.txt`. Scripts: /mnt/project-files/item-859/drive.ts and standin.ts.
- Reviews of a039aa9b: Claude (/mnt/project-files/item-859/opus.md), Codex (/mnt/project-files/item-859/codex.md), comment audit (/tmp/lead/comments.out.md). Gemini is a dropout, no allowance until 2 January.
- Findings settled after a039aa9b: an unsent answer comes back with newer text; a failure inside a 200 and a cut reply count as an outage; a streamed reply stops at 120 s; the Projects page shows the notice; a second page shows it at once. Real drive: `evidence/drive-after-review.txt`.
- Second Codex round: /mnt/project-files/item-859/codex-2.md. Four regressions: three fixed, the message-limit one answered (nothing is lost, the NGO shortens the text). Pull request 867.
- Next: integration run on the final head, CI, merge, `/controller done 859`.
- Not done here: an AI answer that the app can't use keeps its technical text, and in a new chat still shows "You can't open this planning chat", as does any other failed load; "All changes saved" beside an unsent answer; the notice sits far from Send.
