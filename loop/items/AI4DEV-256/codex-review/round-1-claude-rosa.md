# Rosa (52, volunteer coordinator, Eastside Food Pantry): usability review of the ai4good "start a project" screens

Screenshots are in /tmp/claude-0/personas-build/rosa/shots. I used the phone size (iPhone 15) for everything except one desktop pass (screenshots 44 to 52).

## A. First impression
I thought it was a place where a small charity like mine writes down a problem so that a volunteer with computer skills can help build something for it. It looked clean, calm and readable on my phone: big letters, big buttons and only one dark button per screen, so I always knew what to press. The large yellow box about what goes public worried me a little at first, but it also made me trust that the site cares about my people's privacy.

## B. Does not work (worst first)
1. **I could not answer the AI chat.** This happened on the Discovery chat screen on the phone and on the desktop, right after posting and again the "next day". Steps: post a project (or open the posted scenario), then tap "Continue the Discovery chat". The AI asks me "Which part should the new tool make easier first?" but there is no box to type in and no send button anywhere, even after waiting 10 seconds and scrolling. I cannot continue the chat at all, and continuing the chat was the whole point of coming back. Screenshots: 16-phone-after-post.png, 17-phone-chat-wait.png, 22-phone-continue-chat.png, 34-phone-next-day-chat.png, 49-desktop-after-post.png.
2. **"Sign in" at the top of the public list did not sign me in.** I was a visitor who is not signed in, on the public project list. I tapped the dark "Sign in" button in the header. It took me to a page saying "You are signed out" with a second "Sign in" button. I expected to sign in or to see a sign-in form, not to be told again that I am signed out. Screenshot: 42-phone-visitor-sign-in-header.png (before it: 40-phone-visitor-public-list.png).
3. **Tapping another charity's card on the public list did nothing.** I was signed in, on the public list. I tapped the "Donation pickup routes" card. Nothing opened, and the page did not change. I expected to read more about it or to see how a volunteer helps. Screenshot: 19-phone-tap-other-card.png.

## C. Usability hints (worst first)
1. **No way to change or take down my card after I post it.** This is the projects list and the public list after posting (21-phone-projects-after-post.png, 28-phone-public-from-projects.png). My card is public with my charity's name, but the only button is "Continue the Discovery chat". If I spot a mistake or a name I should not have written, I have no way to fix it, and that is exactly what I am scared of. Proposed change: put two buttons on my card in "Your projects" and on the "Your project" card in the public list: "Edit public card" and "Take down card". Add a confirmation that says "Your card will no longer be visible to anyone."
2. **The name warning only talks about "people you help". My volunteers are people too.** This is the form after I wrote a volunteer's name (08-phone-name-warning.png), and the tick box on the preview (12-phone-preview-bottom.png). The site caught "Maria Lopez", which was good, but it said "If it is about someone you help, remove it." Maria is a volunteer, not someone we help, so I did not know whether her name was allowed. I removed it to be safe, but I was unsure. The tick box also says only "the people we help". Proposed change: warning text "This may be a person's name ("Maria Lopez"). Please leave out the names of everyone: the people you help, volunteers and staff." Tick box text: "The title and description name no one and hold no phone numbers, addresses or health details."
3. **"Intake" and "Discovery" are words I do not understand.** They appear on the preview, the public list and the projects list (11-phone-preview.png, 18-phone-public-list.png, 21-phone-projects-after-post.png). The blue badge on my public card says "Intake", my project says "Intake card public", and the chat is called "Discovery chat". These sound like office words, and the explanation sits in small grey text under the card. Proposed change: rename the badge to "Just posted" and "Intake card public" to "Public card is live". Call the chat "Chat with our AI helper" (or "Questions from our AI") everywhere, including the button "Post and start the chat with our AI helper".
4. **The phone does not show "What happens next".** This is the form on the phone compared with the desktop (02-phone-new-project.png against 46-desktop-form-filled.png). On the desktop there is a helpful box: 1) preview and post, 2) the chat writes a brief with you, 3) you choose to publish the brief. On my phone that box is missing, so I did not know there was a third step or that volunteers only help after the brief. Proposed change: add the same three steps on the phone, folded under the intro as "What happens next?", or as a short 3-step line at the top of the form.
5. **The privacy box pushes the form below the screen on the phone.** This is the form when it first opens on the phone (02-phone-new-project.png). The first screen is all heading, intro and a big yellow box. The title field starts at the very bottom edge, and I had to scroll before I could start. Proposed change: shorten the yellow box to two lines ("Title, description and urgency will be public, with your charity's name. Leave out names, phone numbers, addresses and health details.") and keep "What stays private?" folded. Move "All three questions are needed." into the field labels as "(needed)".
6. **The save indicator shows a tick before anything is saved.** This is the form (02-phone-new-project.png, 38-phone-title-too-long.png). Before I typed anything it said "✓ Saves automatically as you type", and while saving it showed "✓ Saving…". A tick means "done" to me, so I could not tell if my words were safe. Proposed change: show no tick before typing ("Your words are saved as you type"), a small spinner with "Saving…", and a tick only with "Saved · only your admins can see this draft".
7. **"Posted on the day you post" on the preview reads oddly.** This is the preview (11-phone-preview.png). I read it twice. Proposed change: "Harbor Community Kitchen · Posted today (once you post)".
8. **"Start a new project" disappears while a draft exists.** This is the projects list with a draft (24-phone-projects-with-draft.png). The button vanished, and only a grey sentence under the draft explains why. I first thought something broke. Proposed change: keep the "Start a new project" button visible but greyed out, with the reason next to it: "Finish or discard your draft first."
9. **Nothing tells me what happens next in the chat or how long it takes.** This is the chat screen (16-phone-after-post.png). Apart from the missing reply box (B1), there is no line saying how many questions to expect, whether I can stop and come back, or that it saves. Proposed change: under the heading, add "About 10 short questions. You can stop anytime. We save your answers."

## D. Works
- "Start a new project" opened a clear form. The counters, the required-field errors (05) and the too-long title error (39) all made sense.
- The site caught a person's name (08) and a phone number (46, 47), and on the desktop it blocked posting until I fixed the phone number. "Edit the description" took me straight to the description box.
- The urgency choices showed clearly which one I picked (09).
- Preview showed exactly what would be public. "Edit project details" kept everything I typed (14).
- Posting without the tick showed a clear red message (13). Ticking by tapping the sentence worked (15).
- After posting, the green "Posted" message and "See it on the public list" showed me my own card, outlined and marked "Your project" (18).
- The draft saved automatically. "Discard draft" asked me first, "Keep the draft" kept it, and discarding showed "Draft discarded." (25 to 27)
- The Account menu showed who I am. Close, Escape and tapping outside closed it, and Sign out and Sign in worked (29 to 32).
- Coming back the "next day", my project was easy to find with "Continue the Discovery chat" (33, 34). "View your public card" and "Back to the Discovery chat" moved me between the two.
- The visitor's public list explains the two badges and hides drafts (40).

## E. If I could change only three things
1. Give the chat a reply box so I can actually answer the AI.
2. Let me edit or take down my public card after posting.
3. Make the name warning and the tick box cover everyone's names (volunteers too), and swap "Intake" and "Discovery" for plain words.

## F. Scores
- Looks: 8/10. Calm, big, readable and well spaced on the phone, though the first form screen is mostly warning box.
- Clarity: 6/10. Each step said what it does, but "Intake" and "Discovery" were unclear, the phone hides "what happens next", and the chat left me stuck with no way to answer.
- How safe I felt about what becomes public: 7/10. The yellow box, the preview, the name and phone checks and the tick box made me feel careful, but I lost points because I cannot take my card down once it is out, and I was unsure about volunteers' names.

3
