# Architecture: a reply about each file

Goal: when a file read ends, the planning chat says at once what the AI took from the file and invites the NGO to add or correct. A correction updates that file's digest, and the brief follows.

## Shapes considered

1. **A stored chat row per file.** The read writes a message row. The transcript then has two owners, turns and rows, and a removed file needs its row cleaned up.
2. **A message derived from the file (chosen).** `discovery_files` keeps when the read ended and what it first reported. The transcript derives the message from the file. The digest has one owner, a removed file takes its message with it, and a correction cannot rewrite what the chat said earlier.

A correction is a normal reply that names a file. It is not a new kind of call: reserve, stream, settle, billing and replay stay the ones every reply uses.

## Data

- `discovery_files.read_at timestamptz` and `read_facts jsonb` (the fact list at the end of the read). `finish` sets both. Later corrections change only `digest` and `facts_count`.
- `discovery_turns.request_settings.about_file = {fileId, fileName}`, set by reserve from the file row, absent on other replies.
- Transcript parts (`src/lib/discovery-stream.ts`):
  - `data-file-report {fileId, fileName, facts: string[]}`: the only part of the assistant message `file-report:<fileId>`.
  - `data-about-file {fileId, fileName}`: first part of the NGO's message, before its text.
  - `data-file-corrected {fileId, fileName, changed: string[], removed: string[], kept: number}`: in the tail of the AI reply. Absent when the fact list did not change.
  - `data-charge` gains `{kind: 'none'}` for the opening and for a kept-open reply, because neither uses a free reply.
- Request body gains `aboutFileId?: string`.

## Server

- Transcript order: a file message goes before the first turn whose `openedAt` is later than `read_at`, else at the end. `finish` never runs while a turn is open, so this order is total. A file with no `read_at` (read before this change) has no message.
- `fileReport`, `fileReports` and the report prefix of the next reply are deleted. The next reply does not repeat the report.
- Decide: `aboutFileId`, when present, is a uuid, `message` is not empty and `answers` is empty; else `invalid-request`.
- Reserve: the file is in the project, not removed and read, else `no-such-file` / "The file is not in this project." (409). A reply about a file is allowed when every required topic is agreed (skip `discovery-ready`). A digest that changed after the request was prepared refuses with `stale-revision`, so a second correction cannot undo the first. Finished, frozen, declined, turn in flight, allowance and expected charge refuse as for every reply.
- Model: for a reply about a file, the reply tool also requires `fileFacts: {sectionId, text}[]`, the complete corrected fact list, with the section ids the file read accepts. On any other reply the key is refused. The user text reaches the model, now and in later context, as `About the file "<name>": <text>`; the stored message stays the NGO's words.
- Prompt: the AI may take a correction to a file; it still never asks the NGO to interpret or approve a file, and a digest still never agrees a topic. The chat already shows each file's facts, so the reply does not list them.
- Brief: inside `applyReplyTurn`, one revision per reply. `reviseFileFacts` drops this file's `fileFacts`, clears `usersToday` / `successMeasure` only when their source is this file, then applies the corrected facts by the existing rule. A section the NGO edited by hand is not touched.
- Settle: in the same transaction, update `digest` and `facts_count` of the file. If the file was removed meanwhile, fail the turn (`no-such-file`), which releases the reserved free reply.

## Screen

- The file message: "I finished reading <name>. Here is what I took from it:", the facts as a list, then "Anything to add or correct?" with the cost of the next reply, and the button "Add or correct". With no facts: "I finished reading <name>. I found nothing in it about your need."
- Cost sentence follows the next reply: free "It uses 1 free reply."; paid "It uses credit."; none available, no cost sentence.
- "Or just answer the next question." shows only while a question is open.
- The button shows only while the file is in the project and the chat is open (not finished, frozen or declined). A message for a removed file is not shown.
- The reply about a file has its own state, `about: {fileId, text} | null`, separate from the question the box is bound to. Cancel, or a successful send, gives the box back exactly as it was. It is saved with the draft. The target is derived from the file list, so a removed file ends it.
- The box shows "About: <name>" and Cancel. Send posts only this text; answers picked for questions stay as drafts.
- When every topic is agreed the box is hidden; "Add or correct" shows it until the reply is sent or cancelled.
- The sent bubble is headed "About <name>". The AI reply lists what changed: "I corrected what I took from <name>:" and the changed facts, "It no longer says:" and the facts that went away, then "The other facts stay as they were." when some stay. When facts only went away: "I removed this from what I took from <name>:".
- A file message is not a reply to the NGO's answers: `latestAsks` skips it, and it does not count as the first reply.
- Scroll: when the NGO is following the chat and has typed nothing, the file message scrolls into view and the screen does not jump on to the question card. While text is in the box the screen does not move.
- A file message that arrives while a reply is in flight goes before the message being answered. The AI SDK replaces the last message while it streams, so nothing may be added after it.
- Receipt of a free reply: "Used 1 free reply". Receipt of `none`: "No charge".

## Not in this item

- How files stay in view while chatting ("Your files" button or a line above the box). The founder's decision is open.
- A chat message for a read that failed. The file row keeps showing the reason.
