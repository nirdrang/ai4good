# Brief for item 552 (trial of AI drafting screens)

Chain: item 227 (shared PRD workspace requirement) > item 377 (UI Design backend and wiring) > item 552 (trial of AI drafting screens)
Branch: claude/project-thread-awd974 (project thread branch; the board's own branch name is item-552-spike-the-ai-drafts-screens-and, and the pull request closes the item with one `Closes #552` line)
PRD slice: loop/out/pure-s6-req-027-036.md, REQ-036, verbatim:

> **Design review after PRD close:** the platform derives the screen inventory from the closed PRD and opens the UI Design workspace. The developer and AI lead each screen review. The NGO joins when the developer asks a screen question. The accepted interface is recorded in `design/design-ui-contract.md`, with the reviewed fixture in `design/astra/design-review-preview.html`.
>
> Only the small screen badges form a horizontal carousel. The selected preview stays in place. Each screen carries a status icon and text: white for Not started, yellow for In progress, orange for Waiting for NGO, and green for Signed off. These are review states, not project lifecycle states.
>
> One human owns the conversation turn. The composer and primary controls use that actor's color, and Send is a round up-arrow icon. Ask NGO and Sign off screen sit below the composer. Ask NGO opens an editable question with the screen and revision attached. Send question & hand over records the question and transfers the turn. The NGO can discuss it with the AI and explicitly hands control back. An answer alone does not transfer control. An unresolved question keeps the screen waiting. The developer applies resolved guidance and reviews the new revision before sign-off.
>
> Sign-off records the current revision and materializes its UI development item (REQ-026). The developer can start Build after one signed-off screen. Other screens can remain in Design. Reopening invalidates the current review approval. Re-signing updates the existing item with the new accepted revision. The NGO cannot sign off, and an older displayed revision cannot receive a new sign-off.
>
> The ai4good backend enforces actor authority and routes agent work through an API. UI code calls edge functions. The project agent edits files and produces preview revisions in its workspace. Its provider and preview connection remain implementation decisions. General element selection and region annotation require a separate design follow-up. The reviewed mock demonstrates fixed anchors and scripted replies only.
>
> **Design acceptance criteria:**
> - [ ] The closed PRD supplies the screen inventory and requirement links. Only badges scroll horizontally; changing the selected screen replaces one stationary preview.
> - [ ] Status labels and icons distinguish all four review states. Long conversations retain actor, screen, and revision context.
> - [ ] Backend authorization enforces the active human turn, draft preservation, explicit NGO handoff and return, and developer-only sign-off.
> - [ ] Ask NGO opens an editable draft. Cancel keeps developer control. Send transfers control and marks the screen Waiting for NGO.
> - [ ] Unresolved NGO questions and stale displayed revisions prevent sign-off of that screen. They do not block unrelated signed-off work.
> - [ ] Sign-off and reopening follow the task-management contract. One signed-off screen can produce workable Build UI while the others remain in Design.

Plan text, `.taskmaster/docs/proposals/ui-design/README.md`, verbatim:

> 2. **Spike: the AI drafts screens and their preview.** One agent session takes a closed sample PRD, writes two linked screens under `screens/` in a test repository with sample data, and builds one clickable static preview the platform can show. Then it makes one revision, one draft from an NGO request and one persona run. Measure time and cost of each separately. Evidence: the branch, the preview, the measured numbers. New item, proposed under AI4DEV-161 (UI Design backend parent). It can run beside the canvas work of unit 3.

The founder's decisions that the trial tests, in the same file: D2 (grey wireframe boxes), D4 (a drawn draft beside the current screen) and D9 (screens are code in the project repository, with a static preview). "Point at an element" needs handles in the screen code. "How the agent writes to the repository" says that the agent returns files and holds no GitHub token.

Item text, verbatim:

> One agent session takes a closed sample PRD, writes two linked screens under `screens/` in a test repository with sample data, and builds one clickable static preview the platform can show. Then it makes one revision, one draft from an NGO request and one persona run. Measure time and cost of each separately.
>
> Done when: the branch, the preview and the measured numbers are on the item, with a verdict on static previews and on drawn drafts.

Acceptance tests: none. This item ships no product behaviour and owns no acceptance id. Its evidence is the "Done when" line above.

## The ask
Run this item in poteto-mode and open one pull request from this branch.
In the pull request title and body, name no item id except this branch's own. Put `Closes #552` alone on its line. Put no closing word next to an issue number in a commit message.
Nothing changes under `src/` or `supabase/`. The trial's code and output stay in `loop/items/item-552/`.
Before the pull request, run deslop, the comment audit and interrogate. The Codex and Gemini lanes run in the review thread, with at most one Gemini run, on the final version.
Send the findings to the thread that designs the UI Design screens when they are final.
Then close the item as the Closing section says.

## Assumptions
- The test repository is a separate git repository made by the trial. Its files and its commit log are kept in the item's folder, because this thread may write to one GitHub repository and one branch only.
- The agent runs on `gpt-6-luna`, the model the product uses, through the OpenAI key that the environment already has. No new account, key or service. If that is not enough, stop and tell the coordinator.
- Cost uses the versioned rates in `supabase/migrations/20261024180000_prd_money.sql`. The platform fee there is a placeholder, so it is reported apart.

## Closing (the git part is yours, the board is not)
1. CI green on the exact head, reviews finished with every finding settled, no open question and no unanswered usability hint to the founder. Check the thread for a hold. Then merge without asking.
2. Squash-merge with `gh api`. Delete no branch and no worktree.
3. Invoke `/controller done 552`.

## The evidence bar
- Each of the five steps (first draft, preview build, revision, drawn draft, persona run) has its own measured time and cost, from the provider's token counts, over more than one run.
- The preview opens in a sandboxed frame in a real browser, and a click moves between the two screens.
- CI is green on the final head.
- Discovered work goes in a "Not done here" list in the pull request body, never in the diff.
