# The Codex review

Codex plays the screen's user and operates a local copy of the canvas. It reports what works, what does not work, and usability hints. `SKILL.md` steps 3 and 4 run it.

## The models

The review runs three lanes at once, one model each, with the same prompt: Codex at the codex entry of the `interrogate reviewers` row in `.claude/pstack-models.md`, agy at `gemini-4-neon-high`, and Claude at the row's claude entry. The tracked row names grok for the second lane, and cloud sessions replace it with agy; the review uses agy in both places. Different models find different defects, and a defect two lanes report is high signal. Name the model and the effort in every run, so the run does not depend on a local default.

## Run it

1. Download the boards (`project/*.dc.html`) and the canvas player (`artifact-type/dc-runtime.js`) with the Artifact tool. Copy them into one scratch folder, and save the player there as `support.js`, because each board loads `./support.js`. Do not commit the player.
2. Serve the folder as a background command: `python -m http.server 4390 --bind 127.0.0.1 --directory <folder>`.
3. Write the prompt file from the template below, and start the three lanes as background commands, each with its own empty folder. Each `<model>` and `<effort>` comes from that lane's entry above:

   ```bash
   codex exec -m <model> -c model_reasoning_effort=<effort> -s workspace-write -c sandbox_workspace_write.network_access=true --skip-git-repo-check -C <empty folder> -o <report file> - < <prompt file>
   (cd <empty folder> && agy --model gemini-4-neon-high -p "$(cat <prompt file>)" > <report file>)
   ```

   Run agy in its default mode. agy runs each command in its own sandbox first. That sandbox does not mount `/opt`, so in the cloud the first `node` call fails. Gemini then asks to run it outside the sandbox, and in print mode agy allows that without a prompt (checked on agy 1.5.29 and 1.5.30, 2026-12-12). Gemini did so in every persona run, but not always in a one-command probe. If a Neon report says it cannot find node or Playwright, start the lane again. Do not add `--mode auto`: default mode is enough, and after agy updated itself on 2026-12-11, auto mode refused every command until a later version. Do not add `--dangerously-skip-permissions`: Claude's auto-mode safety check refuses it.

   In PowerShell, pipe `Get-Content <prompt file> -Raw` into the same `codex exec`, and run agy after `Set-Location <empty folder>` with `-p (Get-Content <prompt file> -Raw)`.

   agy writes a line such as "Waiting for the test script to finish." each time it waits for its own script. The report follows those lines in the report file.

   The Claude lane is an `Agent` with the `subagent_type` of the native pstack lane for its sheet entry (`pstack:pstack-opus-medium` for `claude:opus@medium`) in the background. Give it the prompt file's text, and tell it to drive the boards with Playwright and to write its final report to its report file.
   If a Codex or agy lane fails to sign in, follow the sign-in rule of the session banner. Do not drop the lane.
   If the agy lane stops on its Gemini quota ("quota reached … Resets in …"), pause the persona review until the quota resets, then run the round again with all three lanes. Do not run the round without agy (founder ruling, 2026-12-17). `agy usage` gives the reset time of the five-hour and the weekly limit; tell the founder that time.

4. When all three lanes have finished, stop the server. Its background task then reports exit code 255; that is expected.
5. Save the reports as `loop/items/<item>/codex-review/round-<n>-<lane>.md`. Merge their lists into one list, and mark each defect with the lanes that found it.
6. If a lane cannot open the pages in a real browser, neither with a browser tool nor with Playwright, stop and tell the founder. Do not replace the review with screenshots or with a script run of the board logic.

## The prompt template

```text
You are <the screen's user, from section 2 of design/ui-ux-instructions.md: who you are, what you know, what device you use>.
Stay in this role for the whole review.

Drive the pages in a real browser: your browser tool if you have one, otherwise Playwright from the shell (`require('playwright')`, headless Chromium). Open only these addresses:
<one line for each board: the address, the page it shows, and the screen size>
Reload a page to start it again. Do not read or edit any file except your own Playwright scripts. Do not open any other address.
Act only through the page, the way this person would: click, type, press keys, scroll, and look.
Do not run scripts on the page to change it.

This is a design preview with sample data. The AI replies are scripted, no real file is read,
and every balance, price, and payment is a sample value: no action on these pages can spend real money.
Each page starts from its own sample state. Moving to another page does not carry your changes with you.

First, do what this person comes to the screen to do:
<four to eight numbered tasks from the requirement's user stories, in this person's words>
Then try every interaction on every page: each button, link, field, checkbox, menu, and each way between pages.

Write three lists, in this person's words:
1. Works: each interaction that did what you expected.
2. Does not work: each interaction that did nothing, or something you did not expect, with the page and your steps. Start the line with BLOCKS TASK <number> if it stopped you from finishing a task above, or made you finish it with a wrong result.
3. Usability hints: what was hard to find, unclear, or slow for you, and what would help.
End with one line: ALL WORKS, or the number of interactions that do not work and how many of them block a task.
```

Give the user a name, a role, and a worry from the PRD. Write each task as a goal the user has, not as a control to click: "find out how many free replies you have left", not "click the usage card".

## Read the report

- A control that does nothing, or does something wrong, is a defect. In screen design, fix it on the canvas if it blocks a main task, and list it for screen build if it does not, as `SKILL.md` step 4 says. In screen build, fix it.
- A usability hint is a design choice. Adopt it or decline it with a reason, as `SKILL.md` step 4 says.
- A finding against a design the founder ruled on goes under Design decisions in the pull request. Do not change a ruled design on the agent's word.
- A finding that a change on one page did not reach another page is the limit of separate boards, not a defect.

## What Codex can and cannot do

- **Why a local copy.** The canvas is a private claude.ai page. Codex cannot sign in there. A local copy needs no sign-in and tests the exact board files.
- **Why Codex starts directly.** A pstack lane starts Codex with plugins switched off, and the browser is a Codex plugin. With the pstack runner's flags, Codex answered "NO BROWSER TOOL" (checked 2026-09-30).
- **How it acts.** The browser plugin drives Chrome through the Codex Chrome extension, in background tabs that close when the run ends. In the style of Playwright, it can open and reload a page, find a control by role, label, text, or `data-testid`, click, type, press keys, select, tick, scroll, read a page snapshot, take a screenshot, and set the window size. It can also run a script in the page; the template forbids that.
- **What it cannot test.** Only what the boards simulate: scripted replies, sample data, and no real backend, model, or file. A reload resets a board. A run with no visible browser is not proved.
- **What it costs.** The first full review, on the three Discovery boards on 2026-10-01, took 28.5 minutes and 188,282 tokens at `high`. It found 18 interactions that did not work, 10 of them on a phone board that was never made interactive.
- **Sample money.** In that review, Codex's own safety check stopped a send at zero free replies, because it might spend paid fuel. The template's sample-money line prevents that.
- **The PowerShell shim.** Send the prompt on standard input. The Codex shim breaks a prompt passed as an argument. `-C <empty folder>` keeps Codex out of the repository, and `-o <file>` saves its final message.
