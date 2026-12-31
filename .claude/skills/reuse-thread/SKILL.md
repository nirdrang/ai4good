---
name: reuse-thread
description: Start a new task in an old project thread that is still signed in to Codex and Gemini. Resets the checkout and the local database, then hands the task to a fresh agent that has none of the thread's earlier context. Use for /reuse-thread, "reuse this thread", or whenever a finished thread gets a new item.
---

# reuse-thread

Reusing a signed-in thread is the default, so that no new Codex or Gemini sign-in is needed
(founder 2026-12-28: "make this our default behavior to reuse old threads in order to reutlize
their logins"). The new task runs in a new agent (founder 2026-12-28: "make sure the new task
runs on a new agent inside the thread to not use old context").

You are the thread's main session. You are the host: you reset the machine, start the lead, and
do the few things the lead has no tool for. The fresh agent is the lead: it makes every decision
about the task.

## 1. Reset

Run it from GitHub's main, because an old checkout may not have it. It takes about a minute, so
give the command a 10 minute timeout.

```bash
cd /home/user/ai4good && git fetch origin main && git show FETCH_HEAD:scripts/thread-reset.sh > /tmp/thread-reset.sh && bash /tmp/thread-reset.sh
```

When it ends with `RESTART NEEDED:` or `CLEAN SLATE READY`, first check the loaded pstack yourself
(founder 2026-12-31: "Also when you reuse a thread and reset you should verify it's pstack version
comparing to latest"). The script reads marker files, and they can list one process under two
versions.

1. Load `pstack:principle-prove-it-works` with the Skill tool and the current time as its argument.
   A repeat load without a new argument can print no "Base directory" line. The version in the path
   of the line that this load prints is the one this session runs. The latest one is in the
   script's `RESTART NEEDED:` or `pstack:` line.
2. Start your first status line in the thread with both: `pstack: <loaded> loaded, <latest> latest`.
3. If they differ, do what `RESTART NEEDED:` says below, also after `CLEAN SLATE READY`.

Then act on the script's last line:

- `STOP:` means the old task left something, or a step failed. Report the line and start nothing.
  Do not clean up around it.
- `RESTART NEEDED:` means that the newest pstack is installed, but this session runs an older one,
  or the script cannot tell which one it runs. The newest loads only when the thread's container
  wakes with a new Claude process. Schedule a wake with `send_later` 30 minutes ahead, end the
  turn, and run the same command again on that wake. The second time, schedule one more wake an
  hour ahead. The third time, report the line to the founder and the coordinator and start nothing.
- `stored` means that a sign-in file is there, not that it still works. Prove each one with a live
  prompt: `codex exec "Reply OK"` and `agy -p "Reply OK"`.
- `NOT signed in` or a failed prompt for Codex or Gemini: ask for the sign-in as this project's sign-in rule says.
- `CLEAN SLATE READY`: go on. The script deletes no branch and no worktree. Report the worktrees
  and the free disk it lists. Only the founder decides what to delete.

## 2. Start the lead

Rename the thread and start a new checklist for the new task. Then start one agent: type
`claude`, a name such as `lead-dev-19`, no `model`, no `isolation`. Its prompt holds only this:

```text
Read /home/user/ai4good/.claude/skills/reuse-thread/lead.md before anything else.
Task: <the founder's messages about the new task, word for word, with their ids>
Open holds: <holds on a merge or a board change that cover this task and are still open, as lead.md defines it, word for word, with their ids, or "none">
Item: <board id and title, or "none">
Thread: <thread id> · Checkout: /home/user/ai4good on branch <branch>
First push: <"plain", or "needs --force-with-lease", from the reset report>
Pull request: <the attribution lines and body rules this session was given>
Project instructions: <the project's own instructions, word for word>
```

Add no summary of the thread's earlier work, no opinion about the task, and no advice.

## 3. Serve the lead

The lead ends its run with `REQUEST` lines when it needs you. Do every line, then resume it once
with `SendMessage`. Give one status for each request, and one line that says what else changed on
the machine, or "nothing else changed".

| Request | What you do |
|---|---|
| `REQUEST lane id=.. agent=.. cwd=.. prompt=.. result=..` | Start that agent type. The first line of its prompt is `Read <poteto-mode folder>/worker.md before anything else.`, then the working folder, the prompt file and the result file. Start all lanes of one message together. Status: `done`, `failed` or `partial`, and the result path. |
| `REQUEST card file=..` | When the file names a video, send the video first, and hold the card until the video is delivered. Post the file's question and options with `request_decision`, unchanged. Return the founder's answer word for word, with the message or card id. |
| `REQUEST watch pr=..` | Call `subscribe_pr_activity`. Forward each event that needs work. |
| `STOPPED ..` | Check the reason, then tell the founder and the coordinator. For `STOPPED hold`, resume the lead when the hold is no longer open, with the message or the fact that ended it. |
| `DONE ..` | Check the pull request or the result yourself, then post it. When the line names a screen build that is now unblocked, start it with this skill from step 1, with a fresh lead. |

- Never answer a question that is meant for the founder, and never answer from the old task.
- Forward each new founder message about the task to the lead, word for word, with its id.
- Do not edit the checkout or use the database while the lead has the task.
- If the lead asks for a compact at a gate, or a resume fails, start a new lead with the prompt
  from step 2 plus `Resume from: <the resume note>`.
