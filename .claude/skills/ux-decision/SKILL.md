---
name: ux-decision
description: Settle an open UX or UI choice with a persona vote, and show the founder a video when a choice does reach them. Use when two ways to build a screen, a label or a flow both fit, when a persona review gives usability hints, when a screen design is finished, and before any UI question goes to the founder.
---

# UX decision

Personas decide UX choices, and a judge decides a split vote. The founder decides what is still unclear after that, and the few choices on the list below. The founder sees each one as a video.

**The founder's newest message always wins over this file.** Follow the message, and correct this file in the next pull request that touches the screen.

A rule with a quote is the founder's own, with its date. Every other rule is a *default*: how agents have run it so far. Change a default when you have a reason, and record the reason. The founder's list under "Who decides?" is not a default: only the founder changes it.

## Who decides?

Check these in order.

1. **The founder decides** when an option or a hint that you would adopt changes the product's scope, money, consent, privacy, accounts or an earlier founder ruling. When you are not sure whether to adopt it, treat it as one you would adopt. Today's behavior stays until they answer. When two options both fit, run the vote first. Then follow "Show", even when the personas agree. (2026-12-18: "without interfering me only on critical usability decisions". The founder approved this list on 2026-12-31: "Add it with the fix".)
2. **Already decided.** The requirement, the screen's contract, `design/ui-ux-instructions.md`, the canvas copy or the review record answers the choice. Follow that answer. Decline a hint that goes against it and gives no new reason, and record it. A hint that only repeats what the founder already ruled on does not go back to them.
3. **You decide** when only one option fits. Record it.
4. **The personas decide** when two options both fit. Settle the choice before you hand the work to a writer, because a writer on another model does not see this skill.

New requirement wording that the choice needs does not bring it to the founder. The vote stands in for the founder ruling that `/doc-sync` asks for.

## Decide

1. **Check the facts.** Confirm on `main` that each option can be built and that each statement about it is true.
2. **Drop what the pilot does not need.** Close the hint, and list it under Not done here in the pull request, where the founder can see it. If you are not sure that it is outside the pilot, vote. (2026-12-31: "Pushing fwd only to get us to pilot".)
3. **Run the persona vote.** (2026-12-31: "When you find ux related decisions you should run a qurum of personas and only if there is no clear decision this comes to me".)
   - Use eight voters who are the screen's own users: NGO and volunteer personas when both use it. Give each a name, a role and a worry.
   - Spread them over Claude, Codex and Gemini, with the commands in `.claude/skills/ui-design/codex-review.md`. When a model has no quota left, give its seats to the others and record it. This is for votes only: the persona review still waits for Gemini, as that file says.
   - Each voter is a fresh session that reads only its own folder: the ballot and the full-size screens. The ballot gives the use case and the options, with no recommendation and no other vote.
   - Six of eight settles it. Write that down before the first vote.
   - Run a voter again only when the answer cannot be read or the screens were not opened, never because of the vote.
   - An option or a wording that nobody voted on needs its own vote.
4. **Send a split to a judge.** (2026-12-29: "Yes, and future splits", to the question "Should the judge decide these three, and future split votes too?") The judge is a fresh agent that did not vote. It reads the ballot, the screens and the votes, and it writes a ruling with its reasons, or says that it finds no clear decision and which option it leans to.
5. **Bring a vote to the founder only when the judge finds no clear decision**, or when the choice is on the founder's list. Follow "Show". Work that does not depend on the answer goes on. A lead in a reused thread stops when it sends a card, so it finishes that work first.
6. **Record it.** Put the choice, the votes and any ruling in the screen's review record, or under Design decisions in the pull request. The founder can reverse any line. If the founder answers while a vote runs, that answer stands.

The vote does not replace the persona review in `codex-review.md`, where the personas operate the screen. Pass every problem a voter reports to the builder.

## A finished screen design

The build does not wait for the founder. (2026-12-31: "No, don't wait for me", to the question "Should the build wait for your yes on each new screen?") This replaces every line in an item or a brief written before that day that waits for the founder on a finished design or brings them each usability hint.

1. Follow the `ui-design` skill to its merge, with the persona review ending as its step 4 says.
2. The merge unblocks screen build. `/controller done` says how it starts.
3. Send the founder a short phone-size video of the finished screens for each role that uses them, the NGO and the volunteer. When the phone version moves to screen build, send the desktop video now and the phone video from screen build, before its merge. Neither waits for an answer. A change they ask for is a ruling: record it in their words and make it.

## Show

Any UI choice that reaches the founder comes as a video. (2026-12-31: "when decisions come to me for any ui related thing it should be constructed in a visual video fashion".) This replaces text cards, still screenshots and option pages. Run the personas before you make the video. (2026-12-19: "I want before the video that you run codex and agy personas".) When Gemini has no quota left, a vote without it stands, but the video waits for Gemini's persona. Tell the founder when the quota resets, and go on with work that does not depend on the answer.

**In the video**

- Record it with Playwright, on the canvas or the sample-data shell.
- Show today's screen, then each option in use, labelled A and B, with the recommended one marked.
- Show the whole screen at the size its user has, usually a phone. Start from the current build. Make an option that does not exist yet on the canvas in screen design, and in the sample-data shell from screen build on. (2026-12-18: "I want to see the full thing not the trimmed"; 2026-12-19: "Your screens are not the real ai4good screens at mobile screen size".)
- Show each touch with a circle, and show every step the person takes. (2026-12-19: "there should be a circle hovering showing how the person is interacting with app".)
- When the NGO and the volunteer both use the flow, make two videos. (2026-12-19: "One video for ngo one video for dev".)
- Let the picture carry the difference. (2026-12-26: "It should be very clear what are the options without too much wording always prefer visual cues for selection".)

**With the video**

- Ask one plain question, and say in a line what the person on the screen is trying to do. (2026-12-18: "give me more context about the use case".) Name the thing in words, not by its item number.
- Say in a line which option you recommend and why. After a split, that is the one the judge leans to. (2026-12-18: "tell me which is the recommended one and why".)
- Put the buttons for A and B and a place for a comment right below the video, where the founder is reading. When only a card can be sent, send the video with it and say that a reply can hold a comment. (2026-12-17: "You have to let me select the option from the hint with an option to add comments to it".)
- Send one choice at a time. (2026-12-18: "In one page show only a single hint with a send button".)
- Look at the video's frames yourself before you send it: right scale, whole screen, readable text.

**After the answer**

- Act on it at once, then send the next choice. (2026-12-18: "take the response and push the work fwd".)
- When the founder says that it is not clear, show it again more simply. Do not add text.
- When the founder rejects every option and names another, build that one.
