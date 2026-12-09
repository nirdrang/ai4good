## Findings

### 1. Phone message box permanently sticks on an already-settled question and disables Send (survives reload)

`aimedAt` in [use-discovery.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/use-discovery.ts#L236-L238) resolves `bound` against `brief.questions` instead of `currentQuestions(brief, ask)`. Once a bound question is settled from the Review screen, `inReplyBox` drops it so `sendable` is empty, `canSend` stays `false`, and typing in the message box keeps editing the settled question. Because `bound` is saved in `localStorage`, reloading the page keeps the message box stuck. A second path hits the same state: [use-discovery.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/use-discovery.ts#L329-L332) re-runs `bringBack(returnFocus.questionId)` whenever `active` flips back to `true`, so pressing browser Back from Review re-binds an already-answered question.

**Command (path A — accepting suggestion in Review):**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  await page.goto("http://127.0.0.1:4402/?scenario=finish-open&pace=test#discovery");
  await page.waitForSelector("[data-testid=\"answer-card\"]");
  const rulesCard = page.locator("[data-testid=\"answer-card\"]", { hasText: "Which booking rules" });
  await rulesCard.locator("[data-testid=\"option-1\"]").click();
  console.log("Before Review - answering:", await page.locator("[data-testid=\"answering\"]").textContent());
  console.log("Before Review - reply value:", await page.locator("[data-testid=\"reply\"]").inputValue());
  console.log("Before Review - send disabled:", await page.locator("[data-testid=\"send\"]").isDisabled());

  await page.locator("[data-testid=\"header-review\"]").click();
  await page.waitForSelector("[data-testid=\"review\"]");
  const openRules = page.locator("section[aria-label=\"Open questions\"] li", { hasText: "Booking rules" });
  await openRules.getByRole("button", { name: "Use the suggestion" }).click();
  await page.waitForTimeout(300);
  await page.locator("[data-testid=\"review-back\"]").click();
  await page.waitForSelector("[data-testid=\"reply\"]");

  console.log("After Review - cards count:", await page.locator("[data-testid=\"answer-card\"]").count());
  console.log("After Review - card texts:", await page.locator("[data-testid=\"answer-card\"] h3").allTextContents());
  console.log("After Review - answering:", await page.locator("[data-testid=\"answering\"]").textContent());
  console.log("After Review - reply value:", await page.locator("[data-testid=\"reply\"]").inputValue());
  console.log("After Review - send disabled:", await page.locator("[data-testid=\"send\"]").isDisabled());

  await page.locator("[data-testid=\"reply\"]").fill("Two hours a week");
  console.log("After typing new answer - answering:", await page.locator("[data-testid=\"answering\"]").textContent());
  console.log("After typing new answer - send disabled:", await page.locator("[data-testid=\"send\"]").isDisabled());

  await page.reload();
  await page.waitForSelector("[data-testid=\"reply\"]");
  console.log("After reload - answering:", await page.locator("[data-testid=\"answering\"]").textContent());
  console.log("After reload - reply value:", await page.locator("[data-testid=\"reply\"]").inputValue());
  console.log("After reload - send disabled:", await page.locator("[data-testid=\"send\"]").isDisabled());
  await browser.close();
})();
'
```

**Output printed:**
```text
Before Review - answering: Answering: Which booking rules should the tool enforce?
Before Review - reply value: Weekly shift limit
Before Review - send disabled: false
After Review - cards count: 1
After Review - card texts: [ 'What weekly scheduling time would count as success?' ]
After Review - answering: Answering: Which booking rules should the tool enforce?
After Review - reply value: Weekly shift limit
After Review - send disabled: true
After typing new answer - answering: Answering: Which booking rules should the tool enforce?
After typing new answer - send disabled: true
After reload - answering: Answering: Which booking rules should the tool enforce?
After reload - reply value: Two hours a week
After reload - send disabled: true
```

**Command (path B — Answer in chat, answer it, open Review, press browser Back):**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4402/?scenario=finish-open&pace=test#discovery-review");
  await page.waitForSelector("[data-testid=\"review\"]");
  const openRules = page.locator("section[aria-label=\"Open questions\"] li", { hasText: "Booking rules" });
  await openRules.getByRole("button", { name: "Answer in the chat" }).click();
  await page.waitForSelector("[data-testid=\"answer-card\"]");
  const rulesCard = page.locator("[data-testid=\"answer-card\"]", { hasText: "Which booking rules" });
  await rulesCard.locator("[data-testid=\"option-1\"]").click();
  await page.locator("[data-testid=\"send\"]").click();
  await page.waitForTimeout(400);
  await page.locator("[data-testid=\"header-review\"]").click();
  await page.waitForSelector("[data-testid=\"review\"]");
  await page.goBack();
  await page.waitForSelector("[data-testid=\"reply\"]");
  await page.waitForTimeout(300);
  console.log("After goBack - cards:", await page.locator("[data-testid=\"answer-card\"] h3").allTextContents());
  console.log("After goBack - answering:", await page.locator("[data-testid=\"answering\"]").textContent());
  await page.locator("[data-testid=\"reply\"]").fill("Two hours a week");
  console.log("After typing in reply - send disabled:", await page.locator("[data-testid=\"send\"]").isDisabled());
  await browser.close();
})();
'
```

**Output printed:**
```text
After goBack - cards: [ 'What weekly scheduling time would count as success?' ]
After goBack - answering: Answering: Which booking rules should the tool enforce?
After typing in reply - send disabled: true
```

**Required by intent:** The phone message box must bind to an active open question (`What weekly scheduling time would count as success?`), and typing an answer must enable `Send`.

---

### 2. Editing an unasked topic in "Your live brief" removes its Edit button

In [model.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/model.ts#L481-L511), `briefSections` gives an unasked `open` topic `editDraft: ""` so the NGO can edit it directly in `Your brief`. Saving sets the topic to `agreed` without creating an entry in `brief.questions`. On re-render, the `agreed` branch sets `questionId: null` and `editDraft: null`, so [BriefPanel.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/BriefPanel.tsx#L113-L119) renders no edit control.

**Command:**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4402/?scenario=mid-interview&pace=test#discovery");
  await page.waitForSelector("[data-testid=\"open-brief\"]");
  await page.locator("[data-testid=\"open-brief\"]").click();
  const dlg = page.getByRole("dialog", { name: "Your live brief" });
  await dlg.waitFor();
  const editBtn = dlg.getByRole("button", { name: "Edit Booking rules" });
  console.log("Before edit - Edit Booking rules visible:", await editBtn.isVisible());
  await editBtn.click();
  await dlg.getByRole("textbox", { name: "Booking rules" }).fill("Max 2 shifts per week");
  await dlg.getByRole("button", { name: "Save" }).click();
  await page.waitForTimeout(300);
  const rulesSection = dlg.locator("section", { hasText: "Booking rules" });
  console.log("After edit - section text:", (await rulesSection.textContent()).replace(/\s+/g, " ").trim());
  console.log("After edit - Edit Booking rules count:", await dlg.getByRole("button", { name: "Edit Booking rules" }).count());
  await browser.close();
})();
'
```

**Output printed:**
```text
Before edit - Edit Booking rules visible: true
After edit - section text: Booking rulesAgreedMax 2 shifts per weekYour edit. Can wait. Question: Which booking rules should the tool enforce?
After edit - Edit Booking rules count: 0
```

**Required by intent:** The NGO must still be able to edit the `Booking rules` section in the live brief after saving an edit to it (`Edit Booking rules count: 1`).

---

### 3. Phone "Go to Finish chat" footer bar stays permanently stuck after editing a finished brief

When the NGO opens `See your brief` on a finished brief, `PhoneReview` in [DiscoveryReview.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/DiscoveryReview.tsx#L257-L337) mounts with `confirm={false}`, so `card.current` is `null` when `useConfirmInView` runs `useEffect(..., [root, card])` ([DiscoveryReview.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/DiscoveryReview.tsx#L875-L892)). Editing a section flips `confirm` to `true`, mounting `ConfirmCard` without re-running the effect, so no `IntersectionObserver` is ever attached and `inView` stays `false` forever.

**Command:**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4402/?scenario=finish-open&pace=test#discovery-review");
  await page.waitForSelector("[data-testid=\"review\"]");
  const checkboxes = page.getByRole("checkbox");
  for (let i = 0; i < await checkboxes.count(); i++) await checkboxes.nth(i).click();
  await page.getByRole("button", { name: "Finish chat", exact: true }).click();
  await page.waitForSelector("[data-testid=\"see-brief\"]");
  await page.locator("[data-testid=\"see-brief\"]").click();
  await page.waitForSelector("[data-testid=\"saved-banner\"]");
  await page.getByRole("button", { name: "Edit The need" }).click();
  const box = page.getByRole("textbox", { name: "The need" });
  await box.fill((await box.inputValue()) + " Updated.");
  await page.getByRole("button", { name: "Save" }).click();
  await page.waitForSelector("section[aria-label=\"Confirm the planning chat\"]");
  const goBtn = page.getByRole("button", { name: "Go to Finish chat" });
  console.log("Before clicking Go to Finish chat - visible:", await goBtn.isVisible());
  await goBtn.click();
  await page.waitForTimeout(400);
  const confirmBox = await page.locator("section[aria-label=\"Confirm the planning chat\"]").boundingBox();
  console.log("ConfirmCard boundingBox:", JSON.stringify(confirmBox), "viewport:", JSON.stringify(page.viewportSize()));
  console.log("After scrolling ConfirmCard into view - Go to Finish chat STILL visible:", await goBtn.isVisible());
  await page.evaluate(() => {
    const s = document.querySelector("[data-testid=\"review\"] .overflow-y-auto");
    if (s) s.scrollTop = s.scrollHeight;
  });
  await page.waitForTimeout(400);
  console.log("At scroll bottom - Go to Finish chat STILL visible:", await goBtn.isVisible());
  await browser.close();
})();
'
```

**Output printed:**
```text
Before clicking Go to Finish chat - visible: true
ConfirmCard boundingBox: {"x":19,"y":315.21875,"width":352,"height":452.09375} viewport: {"width":390,"height":844}
After scrolling ConfirmCard into view - Go to Finish chat STILL visible: true
At scroll bottom - Go to Finish chat STILL visible: true
```

**Required by intent:** Once the confirmation card is scrolled into view, the sticky `Go to Finish chat` jump bar must hide (`visible: false`).

---

### 4. "See your brief" on a finished brief exposes "Use the suggestion" and "Remove label" buttons that fail with "The planning chat is finished. No further reply is charged."

Opening `See your brief` on a finished brief renders `ReviewBody` with active `Use the suggestion` and `Remove the label ...` buttons ([DiscoveryReview.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/DiscoveryReview.tsx#L125-L145)), alongside the banner stating that editing reopens the brief. Clicking either button is refused by [fixture-world.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/design/astra/src/fixture-world.ts#L448-L509) (and [discovery-brief-write.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/supabase/functions/_shared/discovery-brief-write.ts#L159-L161)) with `"The planning chat is finished. No further reply is charged."`.

**Command:**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4402/?scenario=finish-open&pace=test#discovery-review");
  await page.waitForSelector("[data-testid=\"review\"]");
  const checkboxes = page.getByRole("checkbox");
  for (let i = 0; i < await checkboxes.count(); i++) await checkboxes.nth(i).click();
  await page.getByRole("button", { name: "Finish chat", exact: true }).click();
  await page.waitForSelector("[data-testid=\"see-brief\"]");
  await page.locator("[data-testid=\"see-brief\"]").click();
  await page.waitForSelector("[data-testid=\"saved-banner\"]");

  const openRules = page.locator("section[aria-label=\"Open questions\"] li", { hasText: "Booking rules" });
  await openRules.getByRole("button", { name: "Use the suggestion" }).click();
  await page.waitForTimeout(200);
  console.log("After Use the suggestion - alert:", await openRules.locator("[role=\"alert\"]").allTextContents());

  await page.getByRole("button", { name: "Remove the label food security" }).click();
  await page.waitForTimeout(200);
  console.log("After Remove label - alerts on page:", await page.locator("[role=\"alert\"]").allTextContents());
  await browser.close();
})();
'
```

**Output printed:**
```text
After Use the suggestion - alert: [ 'The planning chat is finished. No further reply is charged.' ]
After Remove label - alerts on page: [
  'The planning chat is finished. No further reply is charged.',
  'The planning chat is finished. No further reply is charged.'
]
```

**Required by intent:** Either `Use the suggestion` and `Remove label` should reopen the brief and apply the edit (just like editing a brief section does), or those controls must not be presented as active actions that fail with an unrelated chat-reply error.

---

### 5. Hidden chat dialogs stay open on top of the Review screen when Review opens after an AI reply

`DiscoveryScreen` stays mounted inside `<div hidden={!showChat}>` ([App.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/design/astra/src/App.tsx#L229-L240), [$organizationId.$projectId.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/routes/discovery/$organizationId.$projectId.tsx#L44-L46)) and never closes its portaled dialogs when `active` becomes `false`. If the NGO clicks `Review` while an AI reply is streaming (`reviewAfterReply`) and opens `Your brief` (or `Questions`, `Reply limits`, `Add a file`, or `Account`) while waiting, the chat navigates to `#discovery-review` when the reply lands, leaving the chat dialog portaled over the Review screen.

**Command:**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4402/?scenario=mid-interview&pace=demo#discovery");
  await page.waitForSelector("[data-testid=\"answer-card\"]");
  const ownerCard = page.locator("[data-testid=\"answer-card\"]", { hasText: "Who will look after" });
  await ownerCard.locator("[data-testid=\"option-1\"]").click();
  await page.locator("[data-testid=\"send\"]").click();
  await page.locator("[data-testid=\"header-review\"]").click();
  await page.locator("[data-testid=\"open-brief\"]").click();
  await page.getByRole("dialog", { name: "Your live brief" }).waitFor();
  await page.waitForFunction(() => location.hash === "#discovery-review", { timeout: 10000 });
  await page.waitForTimeout(300);
  console.log("Current hash:", await page.evaluate(() => location.hash));
  console.log("Review mounted:", await page.locator("[data-testid=\"review\"]").count());
  console.log("Brief dialog from hidden chat STILL visible over Review:", await page.getByRole("dialog", { name: "Your live brief" }).isVisible());
  await browser.close();
})();
'
```

**Output printed:**
```text
Current hash: #discovery-review
Review mounted: 1
Brief dialog from hidden chat STILL visible over Review: true
```

**Required by intent:** Navigating to `#discovery-review` must close any open dialog belonging to the hidden chat view (`visible: false`) so the Review screen is unobstructed.

---

### 6. Keeping all remaining questions open on phone leaves an untied message box that consumes a reply and says open questions stay in the chat

In [DiscoveryScreen.tsx](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/DiscoveryScreen.tsx#L161-L162), `readyToFinish` requires `progress.agreed === progress.total`. When every remaining topic is answered with `"I'm not sure yet. Keep it open."`, zero question cards remain in the chat and `Answering:` disappears, yet the message box stays active and enabled. Sending text consumes a free (or paid) reply and produces `"I read your note. The open questions stay in the chat."` even though there are no open questions in the chat.

**Command:**
```bash
node -e '
const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await page.goto("http://127.0.0.1:4402/?scenario=finish-open&pace=test#discovery");
  await page.waitForSelector("[data-testid=\"answer-card\"]");
  let rulesCard = page.locator("[data-testid=\"answer-card\"]", { hasText: "Which booking rules" });
  await rulesCard.locator("[data-testid=\"not-sure\"]").click();
  await page.locator("[data-testid=\"send\"]").click();
  await page.waitForTimeout(400);
  let measureCard = page.locator("[data-testid=\"answer-card\"]", { hasText: "What weekly scheduling" });
  await measureCard.locator("[data-testid=\"not-sure\"]").click();
  await page.locator("[data-testid=\"send\"]").click();
  await page.waitForTimeout(400);
  console.log("Cards remaining:", await page.locator("[data-testid=\"answer-card\"]").count());
  console.log("Usage line before typing:", await page.locator("[data-testid=\"usage-line\"]").textContent());
  console.log("Answering label count:", await page.locator("[data-testid=\"answering\"]").count());
  await page.locator("[data-testid=\"reply\"]").fill("Max 2 shifts per week");
  console.log("Send disabled:", await page.locator("[data-testid=\"send\"]").isDisabled());
  await page.locator("[data-testid=\"send\"]").click();
  await page.waitForTimeout(400);
  console.log("Usage line after sending:", await page.locator("[data-testid=\"usage-line\"]").textContent());
  const lastReply = page.locator("article[aria-label=\"AI reply\"]").last();
  console.log("Last AI reply:", (await lastReply.textContent()).replace(/\s+/g, " ").trim());
  await browser.close();
})();
'
```

**Output printed:**
```text
Cards remaining: 0
Usage line before typing: Only 3 free replies left today · no charge
Answering label count: 0
Send disabled: false
Usage line after sending: Only 2 free replies left today · no charge
Last AI reply: AI replyI read your note. The open questions stay in the chat.Free reply · no charge
```

**Required by intent:** On phone, the message box must be tied to a named question; when no questions remain in the chat and all key topics are settled, the screen should invite the NGO to review rather than accept an untied message that burns a reply.

---

### 7. Changing `NAME.notSure` to `"I'm not sure yet. Keep it open."` breaks `supabase/functions/_shared/discovery-brief.ts` edit handling

This diff changed `NAME.notSure` in [a11y.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/a11y.ts#L65) from `"I'm not sure"` to `"I'm not sure yet. Keep it open."`, while [discovery-brief.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/supabase/functions/_shared/discovery-brief.ts#L207) (used by the already-wired `saveBriefEdit` path) still compares against `const NOT_SURE = "I'm not sure"`. When `use-discovery.ts` sends `NAME.notSure` via `saveBriefEdit`, `evolveBrief` fails to recognize it and stores `"I'm not sure yet. Keep it open."` as an `agreed` answer—even on a key topic.

**Command:**
```bash
bun -e '
import { NAME } from "./src/components/discovery/a11y.ts";
import { evolveBrief } from "./supabase/functions/_shared/discovery-brief.ts";
import { testOpening } from "./tests/at/harness/discovery-topic-plan.ts";

const v1 = testOpening("We coordinate 45 volunteers.");
const v2 = evolveBrief(v1, { kind: "edit", sectionId: "priority", text: "Less coordination time" });
if (v2.kind !== "changed") throw new Error("expected changed");
const v3 = evolveBrief(v2.brief, { kind: "edit", sectionId: "priority", text: NAME.notSure });
console.log("NAME.notSure:", JSON.stringify(NAME.notSure));
console.log("Result kind:", v3.kind);
if (v3.kind === "changed") {
  console.log("Result priority state:", JSON.stringify(v3.brief.document.topics.priority?.state));
}
'
```

**Output printed:**
```text
NAME.notSure: "I'm not sure yet. Keep it open."
Result kind: changed
Result priority state: {"kind":"agreed","answer":"I'm not sure yet. Keep it open.","source":{"kind":"edit","revision":3},"answerMessageId":"you-3"}
```

**Required by intent:** Editing a topic to `NAME.notSure` must store `{ kind: "not-sure", ... }`, never `{ kind: "agreed", answer: "I'm not sure yet. Keep it open." }`.

---

### Pre-existing base issue (one-line note)

In `useDiscoveryReview` ([use-discovery.ts](file:///home/user/ai4good/.claude/worktrees/AI4DEV-284-interrogate-agy/src/components/discovery/use-discovery.ts#L916), already present on `origin/main`), opening `Edit` on a dependent section (e.g., `Booking rules`) and clicking `Use the suggestion` on its prerequisite (`Who books shifts`) removes the edited section from `reviewSections` without clearing `editingId`, leaving `0` textareas and `0` Cancel buttons on the Review screen while `Finish chat` stays permanently disabled with `"Save or cancel your edit first."`.

---

## Commands Run and Outputs

1. `git diff --stat origin/main...HEAD`
   - Exit 0: `65 files changed, 4728 insertions(+), 690 deletions(-)`
2. `bun run typecheck`
   - Exit 0: `typecheck OK: all four projects clean` (`tsconfig.json`, `tests/at/tsconfig.json`, `.claude/skills/verify-ai4good/scripts/tsconfig.json`, `design/astra/tsconfig.json`)
3. `bun run at:verify req-004 --tier loop --expect`
   - Exit 0: `68 P0: 56 green, 12 red, 0 missing` — matched `tests/at/expected/req-004.json` exactly (`AT-004.76` through `AT-004.79` green; `AT-004.80` and `AT-004.81` red/pending as declared)
4. `git diff origin/main...HEAD -- src/components/discovery/a11y.ts supabase/functions/_shared/discovery-brief.ts src/lib/discovery-port.ts src/lib/discovery-stream.ts`
   - Exit 0: Inspected diff of `NAME.notSure`, `BriefTopic.key`, and real port `undoSuggestion`/`publish` stubs
5. `bunx vite --config design/astra/vite.config.ts --configLoader native --host 127.0.0.1 --port 4402 --force`
   - Started `VITE v7.3.2` on `http://127.0.0.1:4402/` and stopped cleanly at the end of the run
6. Playwright Probe 1 (`finish-open` phone — stuck `bound` after accepting suggestion in Review, typing, and reload)
   - Exit 0: Reproduced Finding 1 (path A)
7. Playwright Probes 2, 3, 4 (`mid-interview` phone unasked topic edit in `Your brief`; `finish-open` phone `Go to Finish chat` stuck after editing finished brief; `finish-open` phone `See your brief` `Use the suggestion` & `Remove label` refusals)
   - Exit 0: Reproduced Findings 2, 3, and 4
8. `git show origin/main:src/components/discovery/DiscoveryReview.tsx | tail -n 30` and `git show origin/main:src/components/discovery/model.ts | grep -n -C 5 "briefSections\|aimedAt\|replyTarget"`
   - Exit 0: Confirmed Findings 1, 2, 3, 4 are newly introduced/triggered by this diff
9. `git diff origin/main...HEAD -- src/components/discovery/ design/astra/ | grep -n "from(\|\.rpc(\|supabase\|SERVICE_ROLE\|sk-ant\|ANTHROPIC\|localStorage" | head -n 40`
   - Exit 0: Only `localStorage` matches (no direct DB calls or secrets in UI/shell diff)
10. `git diff origin/main...HEAD -- src/components/discovery/DiscoveryScreen.tsx src/components/discovery/Composer.tsx src/components/discovery/ProgressStrip.tsx`
    - Exit 0: Reviewed component diffs
11. Playwright Probes 5, 6, 7, 8 (`mid-interview` demo `reviewAfterReply` + open dialog; `mid-interview` dependent topic `needsReview` while editing; `finish-open` all remaining questions kept open; `mid-interview` unasked topic edited to `notSure` in `Your brief`)
    - Exit 0: Reproduced Findings 5 and 6; Probe 8 did not brick the composer (rebound on typing)
12. Playwright Probes 9, 10, 11 (non-key dependent topic `editingId` lockup; `mid-interview-paid` free `not-sure` + 6 paid turns draining `$1.60` → `$0.10` + `Reply limits`; reference file `.txt`/`.svg` rejection + 3 valid uploads setting `aria-disabled="true"`)
    - Exited 1 at end of Probe 11 because Playwright's `.click()` waits for `aria-disabled="true"` to clear on `[data-testid="attach"]`; Probe 9 reproduced the pre-existing `editingId` lockup (`Textareas inside Review: 0`, `Cancel buttons inside Review: 0`, `Finish aria-disabled: true`, `Save or cancel your edit first.`); Probe 10 verified free `not-sure` charged `$0`, each paid turn charged `$0.25`, and `Send` disabled at `$0.10` (`< $0.25` hold); Probe 11 verified `.txt` and `.svg` rejected with `"Add a PDF or a picture (PNG, JPEG, GIF or WebP)."` and 3-file cap applied
13. `git show origin/main:design/astra/src/fixture-world.ts | grep -n -C 3 "feeMicros"` and `git show origin/main:src/components/discovery/use-discovery.ts | grep -n -C 5 "editingId"`
    - Exit 0: Confirmed `feeMicros: 0` in fixture and `editing: editingId !== null` both existed on `origin/main`
14. Playwright Probes 12, 13, 14, 15, 16 (overflow & console error scan across all 5 scenarios × `#discovery`/`#discovery-review` × `390x844`/`320x568`/`1280x800`; desktop `daily-empty` mixed draft; publish → chat → edit in `Your brief` → review; phone Account & `Reply limits`; `three-files-unfunded` remove 1 file re-enabling attach)
    - Exit 0: Zero console/page errors and zero horizontal overflow across all 30 viewport/scenario/route combinations; Probes 13–16 all passed
15. `bun -e` test of `NAME.notSure` against `evolveBrief` in `supabase/functions/_shared/discovery-brief.ts`
    - Exit 0: Reproduced Finding 7
16. `bunx vitest run tests/at/harness/discovery-brief.selftest.ts`
    - Exit 1: Default vitest include filter did not match `.selftest.ts`
17. `bunx vitest run --root tests/at --config vitest.config.ts harness/discovery-brief.selftest.ts`
    - Exit 0: `1 passed (1)`, `17 passed (17)`
18. Playwright stale `returnFocus` on browser Back (`finish-open` phone)
    - Exit 0: Reproduced Finding 1 (path B)
19. `git status -s`
    - Exit 0: Clean working tree (no untracked or modified files)
