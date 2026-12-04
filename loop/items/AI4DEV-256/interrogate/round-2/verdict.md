# Interrogate verdict, round 2: the eight usability picks

Scope: the change from f66ae51 to e5534bb. Three adversaries ran: Codex gpt-6.2-sol at xhigh, Gemini 4 Neon at high and Claude Opus at medium. I reran each finding below on the fixed build and checked that it no longer happens.

## Fixed

- With a long first card, the public list scrolled its heading out of view. Found by all three. The list now scrolls only far enough to show the card's title.
- The "Saved" mark sat far from the counter, and it came back by the title after only the urgency changed. Found by all three. The mark now sits next to the counter and clears when an urgency is picked.
- Navigation and Account stayed enabled while a card was saving or deleting, and the result then moved the user back to Your projects. Found by Opus and Gemini. Save and delete now lock navigation, the same way posting does.
- In the sample data, a delete followed by a new post could reuse a project id. Found by Codex and Gemini. Ids now come from a counter.
- A phone number written with a non-breaking hyphen passed the check. Found by Codex. Unicode dashes and spaces are now normalised before the phone check, and two selftest cases cover this.
- Text typed during a save was dropped. Found by Codex. The fields are read-only while a save runs.
- On a phone, the bold notice line wrapped to two lines. Found by Codex. The shorter phone wording now fits on one line at 390 px.
- Pressing Escape during a delete hid the question, but the delete still happened. The edit errors said "Before the preview". Focus went to the page body after "Keep the project". An old "Draft discarded." line stayed on screen. Found by Gemini. All four are fixed.

## Not fixed

- A lower-case address with "drive", such as "14 maple drive", is not caught. Lower-case "drive" also appears in sentences like "3 volunteers drive", so it stays out of the lower-case check. The confirmation tick is the backstop.
- Pressing Escape in the Account dialog also closes an open delete question. The project is kept, so nothing is lost.
