I reproduced **six issues** in the planning chat phone build at `0c69a0f`. Type checking passed, and the loop suite matched its expected result of **56 green and 12 red**, including all four phone acceptance tests. [Repro script](/home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-codex/.discovery-review-repros/planning-chat.cjs) · [Commands and output](/home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-codex/.discovery-review-repros/commands.log)

### Findings

1. **Reloading during a paid reply strands fuel and drops the answer.**  
   `node .discovery-review-repros/planning-chat.cjs reload-paid-hold`  
   Printed `"$1.60 fuel left · paid reply"` before sending and `"$1.35 fuel left · paid reply"` after reload, with `"reservedMicros":250000,"answerInTranscript":false,"draft":""`.  
   Expected the interrupted send to release the $0.25 hold, restore the $1.60 balance, and preserve the draft for retry.

2. **The phone composer names a question but sends the text as a general note after resizing.**  
   `node .discovery-review-repros/planning-chat.cjs resize-draft`  
   Printed `"answering":"Answering: Who will look after the tool?"` and `"stillAsked":true`. The reply began `I read your note. The open questions stay in the chat.`  
   Expected Send to record the text against the displayed maintenance question and advance the chat.

3. **High-volume personal data gets the ordinary data acknowledgment.**  
   `node .discovery-review-repros/planning-chat.cjs data-tier`  
   For `We store Social Security numbers for 250,000 volunteers.`, the review printed `Our NGO takes responsibility for data access and keeps only the personal information this tool needs.`  
   Expected the Tier 2 acknowledgment that the volunteer and AI work only with fake or anonymized records.

4. **Use the suggestion fails on a reopened saved brief.**  
   `node .discovery-review-repros/planning-chat.cjs suggestion-after-finish`  
   Printed `"title":"Your saved brief","result":["The planning chat is finished. No further reply is charged."],"questionStillOpen":true`.  
   Expected the visible action to save the suggestion as a free edit and require confirmation of the new revision.

5. **Volunteer match omits the reference file and digest shown in the publish preview.**  
   `node .discovery-review-repros/planning-chat.cjs publish-preview-files`  
   The preview printed `volunteer-rota.pdf · added in the planning chat. The AI took from it: 38 volunteers booked at least one shift. Shifts are 4 hours long.` After publishing, the script printed `"published":true,"matchContainsFile":false,"matchContainsFileDigest":false`.  
   Expected the published brief in Volunteer match to show the file and digest promised in the preview.

6. **The review acknowledgment misses the 44 px touch target.**  
   `node .discovery-review-repros/planning-chat.cjs review-touch-targets`  
   At 390 × 844, the revision acknowledgment printed `"checkboxHeight":16,"labelHeight":40`. The other two checkbox controls also measured 16 px.  
   Expected each acknowledgment to have a touch target at least 44 px high. The passing screen test skips controls with the checkbox role.

**Existing file-cap discrepancy.** `node .discovery-review-repros/planning-chat.cjs fourth-file` printed `4 added` and listed `fourth-reference.pdf` as `Reading… 5%`. The stated three-per-project limit would require refusing that upload. The funded-project exception already exists on `origin/main` and the acceptance suite explicitly exercises it.

`bun run typecheck` printed `typecheck OK: all four projects clean`. The first loop and Vite launches hit a read-only dependency cache. Both ran with a temporary writable copy, and I restored the original dependency link. I stopped Vite and verified port 4401 refused connections. The repro and logs are the only worktree additions.