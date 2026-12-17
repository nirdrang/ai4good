I found nine issues in the volunteer-home design and its handoff. The PRD assembly check passed. Comparing the generated PRD and every requirement file directly with `origin/main` showed only the intended volunteer-home clause added to the PRD and REQ-014.

[Full command log with output and exit status](/tmp/vh-int-codex/volunteer-home-review/commands.txt) · [Chromium repro](/tmp/vh-int-codex/volunteer-home-review/browser.cjs) · [PRD workspace repro](/tmp/vh-int-codex/volunteer-home-review/prd-handoff.tsx) · [Contract probe](/tmp/vh-int-codex/volunteer-home-review/contracts.cjs)

### 1. Closing the PRD makes unread final answers inaccessible

Command `bun volunteer-home-review/prd-handoff.tsx` rendered the current workspace components with the same completed NGO answer before and after close.

```text
{"prd":"closed","status":"Dana answered · the PRD closed before you used it","unansweredStatus":"Not answered · the PRD closed with it as an open point","viewButton":false,"finalAnswerInReachableView":false,"sideChatTranscriptVisible":true}
```

Expected `finalAnswerInReachableView:true` in a read-only view. The home board keeps the unread reminder and simulates reading the answer after close, but the existing workspace exposes only the side-chat transcript in that state. The volunteer-home wiring leaf names the invitation and profile dependency but omits the PRD workspace change needed to make this journey work. [Review record](/tmp/vh-int-codex/design/canvas/volunteer-home/review.md:54) · [Wiring leaf](/tmp/vh-int-codex/loop/decomp/req-014.md:34)

### 2. The closed project still tells the volunteer to wait for an NGO answer

Command `NODE_PATH=$(npm root -g) node volunteer-home-review/browser.cjs transitions profile` closed the PRD and read the available answers. The home printed this summary after returning.

```text
No unread answers · 1 question still waiting for the NGO. 2 of 3 answered.
```

Command `bun volunteer-home-review/prd-handoff.tsx` printed `"unansweredStatus":"Not answered · the PRD closed with it as an open point"` for the closed workspace. Expected the home to preserve the count and quote while describing the remaining question as unanswered at close. The NGO can no longer answer it in the read-only workspace. [Close PRD contract](/tmp/vh-int-codex/.taskmaster/docs/requirements/req-036.md:23)

### 3. The acceptance test opens the PRD on consent outside the pilot gate

Command `node volunteer-home-review/contracts.cjs` printed:

```text
{"behavior":"workspace after accepting","case09MakesPrdAvailable":true,"case09PilotOrKickoffCondition":false,"req007RequiresFundingOutsidePilot":true}
```

Expected AT-014.09 to make the PRD available immediately in the pilot. With the lifecycle engine active, a consented but unfunded match must wait for kickoff. The current acceptance wording requires the enabled workspace on consent in either case. [Home acceptance case](/tmp/vh-int-codex/.taskmaster/docs/acceptance/at-req-014.md:31) · [Invitation rules](/tmp/vh-int-codex/.taskmaster/docs/requirements/req-007.md:9)

### 4. The first home after acceptance links to a repository before it is provisioned

Command `NODE_PATH=$(npm root -g) node volunteer-home-review/browser.cjs transitions profile` printed the following before opening the PRD workspace, on both phone and desktop.

```text
"repoHref":"https://github.com/ai4good-projects/harbor-volunteer-scheduling","repoTarget":"_blank"
```

Expected the repository link to become available after the first workspace open provisions the repository. The acceptance specification has no case for the interval between consent and that first open. [Canvas link](/tmp/vh-int-codex/design/canvas/volunteer-home/project/Main.dc.html:86) · [PRD provisioning requirement](/tmp/vh-int-codex/.taskmaster/docs/requirements/req-036.md:9)

### 5. Restoring the original causes still triggers a discard prompt

Command `NODE_PATH=$(npm root -g) node volunteer-home-review/browser.cjs transitions profile` unchecked and rechecked Food security, then pressed Cancel. Both board sizes reproduced the phone result below.

```text
phone restored-causes-cancel {"before":["food","education"],"after":["food","education"],"discardDialog":true,"home":false}
```

Expected `discardDialog:false` and `home:true`. The selected causes are identical and AT-014.15 says an editor with no changes leaves immediately. [Dirty check](/tmp/vh-int-codex/design/canvas/volunteer-home/project/Main.dc.html:349) · [Discard acceptance case](/tmp/vh-int-codex/.taskmaster/docs/acceptance/at-req-014.md:37)

### 6. Skill validation changes depending on which control the volunteer uses

Command `NODE_PATH=$(npm root -g) node volunteer-home-review/browser.cjs transitions profile` printed the same results at both sizes.

```text
phone correct-only-hours {"atSave":["skills","hours"],"afterHoursFix":[],"skillStillTypedLength":41,"atSecondSave":["skills"]}
phone whitespace-skill {"rawLength":45,"viaAdd":{"chip":1,"note":0},"viaSave":{"chip":1,"errors":["skills"],"inputLength":45}}
```

Expected the skill error to remain after correcting only the hours. Also expected Add and Save to apply the same length check to the same input. Add accepts the normalized `Swift UI`, while Save adds that same chip and then blocks on the raw input length. [Save handler](/tmp/vh-int-codex/design/canvas/volunteer-home/project/Main.dc.html:493) · [Add handler](/tmp/vh-int-codex/design/canvas/volunteer-home/project/Main.dc.html:556)

### 7. Section E leaves working board behaviors untested

Command `node volunteer-home-review/contracts.cjs` printed `inBoard:true` and `homeTestCases:[]` for the match date, project page link, repository link, unread badge opening answers, logo scrolling and focusing the heading, profile card entry to the editor, read-only GitHub figures in the editor, and Account → Your profile. It also printed:

```text
{"behavior":"oldest waiting question selection","case11WaitingCount":"1","promisesOldest":true}
```

Expected Section E to assert those behaviors. The oldest-question case needs at least two waiting questions with different dates so a screen that always picks the first item can fail the test. [Section E acceptance cases](/tmp/vh-int-codex/.taskmaster/docs/acceptance/at-req-014.md:26)

### 8. The handoff leaves multiple current projects and open candidacies unresolved

Command `node volunteer-home-review/contracts.cjs` printed:

```text
{"behavior":"dashboard outside the pilot happy path","allCurrentProjectsCase":true,"homeMultipleProjectsCases":[],"req007RequiresOpenCandidacies":true,"decisionAcknowledgesCandidaciesGap":true,"canvasBoardStarts":["invited","new","prd","design","profile"]}
```

Expected the design handoff to say where the full current-project set and open candidacies appear when the broader dashboard ships. The pilot board can show a single project, while the existing dashboard acceptance case requires exactly two seeded current projects and REQ-007 separately requires open candidacies. The decision records the candidacy gap without giving it a destination. [Dashboard acceptance case](/tmp/vh-int-codex/.taskmaster/docs/acceptance/at-req-014.md:9) · [Decision on the volunteer-home scope](/tmp/vh-int-codex/loop/state/decisions.jsonl:122)

### 9. The UI instructions label the design approved while review is pending

Command `node volunteer-home-review/contracts.cjs` printed:

```text
{"behavior":"design approval status","screenRegistry":"ready-for-founder-review","reviewAwaitsFounder":true,"uiInstructionsCallCopyApproved":true}
```

Expected the UI instructions to describe the canvas as ready for founder review until approval is recorded. Screen build uses those instructions to identify its design input. [UI instructions](/tmp/vh-int-codex/design/ui-ux-instructions.md:364) · [Screen registry](/tmp/vh-int-codex/design/astra/screens.json:140)

All ten boards rendered in Chromium. The local server changed which canvas copy it served during the review. The first run matched the checkout byte for byte, and the follow-up loaded every board directly from the checked-out files through Playwright. The acceptance check found all 16 IDs registered, and the loop run matched all 16 expected pending results after installing the locked dependencies. The decomposition check reported the pre-existing REQ-004 mismatch and passed REQ-014. The repros and command log are untracked in this worktree.