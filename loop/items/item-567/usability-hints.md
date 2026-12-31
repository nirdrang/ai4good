# Item 567 (coordinator screens build): usability hints for the persona vote

From the Codex user reviews of the built screens on sample data (`codex-review/`, rounds 7 to 11). Personas: Priya Raman (volunteer, laptop and phone) and Maya Okafor (kitchen, phone). Branch `claude/project-thread-cgzo6p`. The sample app runs with `bun run design:astra:build`, then `bunx vite preview --config design/astra/vite.config.ts --configLoader native --host 127.0.0.1 --port 4320`, at `/?coordinator=volunteer|ngo&start=<page>#coordinator`.

## For the vote

| # | Hint | Seen in | Lead recommendation |
| --- | --- | --- | --- |
| H1 | A "Pause everything" button beside the push pill, with the count of threads still running, and a matching "Resume all". | Volunteer, every round 7 to 10 | Yes. The review record already lets screen build place it there without a contract change. Today it is one press later, on the chat card, or typed as "stop all". |
| H2 | On the phone, put Tonight's decisions and reviews above the board history. | Volunteer, rounds 7 and 10 | Yes. The review record lets screen build reorder without a contract change. |
| H3 | Before Post, Invite, Send reminder and Accept: show the exact words, who can see them, and when Maya gets them (with the time zone). | Volunteer, rounds 7, 9, 10 | Yes for the delivery time beside each button, because rules already compute it. The exact words are already shown under an unread rule (confirm strip). Showing them always would add a press to every message. |
| H4 | When resuming, let the volunteer pick which paused threads may spend again. | Volunteer, rounds 7 and 10 | No for now. Each thread has its own Resume, and "Resume paused threads" resumes all. A picker is new behaviour. |
| H5 | Phone layout: keep the full project name in the header; let step names wrap on the progress buttons. | Volunteer, rounds 9 and 10 | Yes, layout polish. |
| H6 | In the Questions confirm strip, show the three choices so a misread answer is corrected in one tap. | Volunteer, round 9 | Yes. No and a new answer work today; this shortens the path. |
| H7 | NGO: a visible "Menu" label on the menu button. | NGO, round 11 | Yes. |
| H8 | NGO progress: put "Answer Priya's question" beside "1 from you". | NGO, round 11 | Yes. |
| H9 | NGO credits: show which items used the most, at a glance. | NGO, round 11 | Yes, as an order (most first) with the share bars that are already there. No amounts. |

## Not for the vote

- Numbers for the credits: balance, amounts per thread or per item. The founder ruled a bar only, with no amounts (review record, design decision 4).
- Chat answers to "How much is done?", "What needs my approval tonight?" and "Is a spot guaranteed?". At this stage the replies are scripted samples; screen wiring gives them a real model, tested under AT-026.42.
- Live pull request and preview pages: the sample app has no GitHub. Screen wiring links out.
