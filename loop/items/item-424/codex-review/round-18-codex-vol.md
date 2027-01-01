I tested all 15 previews in Chromium at the specified phone and laptop sizes.

## 1. Works

- **Screen list and coverage.** I found Find a shift, Shift details, My shifts, and Sign in. All four started out waiting for Maya. The coverage check showed that the coordinator’s cancellation and volunteer email had no screen. Drafting **Cancel a shift** cleared the gap. **It needs no screen** and **Undo** also worked.
- **Navigation and practice controls.** I used the phone’s screen strip and **All**, the laptop’s sidebar and arrows, and the links into and back from **Questions**. **Large view** opened and closed on the laptop. I changed weeks with the keyboard, opened shifts, claimed and cancelled places, and added and removed a friend. The place counts followed those choices. Sign-in caught missing or malformed input and accepted the practice code.
- **Adding and removing screens.** The add form required a name and a requirement, and **Cancel** returned me to the list. Removing My shifts asked for confirmation and flagged the affected requirements and incoming links. **Put the screen back** restored it.
- **AI edits and comparison.** I asked for bigger Open buttons, switched between **Before** and **Draft**, and kept v2. Maya was asked to review it. **Point at a part** attached the control I chose. **Show the draft**, **Discard**, **Undo**, and the version-history links let me get back to the view I wanted. My unsent chat text stayed with its screen when I switched away.
- **Persona suggestions.** Ruth’s preview enlarged the buttons. Dana’s showed descriptions under the shifts, and declining her idea saved my reason. Omar’s action filled in a question to Maya. Using her answer in a draft asked me to decide whether the idea changed the plan.
- **Maya’s request.** I compared the bring-a-friend draft with v1, tried the new-scope and existing-requirement choices, and accepted it as a nice-to-have. The new criterion appeared in the plan and v2 went back to Maya. I could also edit the draft, ask a follow-up, decline with a reason, or close and reopen it with my changes intact.
- **Questions and decisions.** I attached a question to the Serving shift’s Cancel button, tested the reminder and withdrawal, and used Maya’s sample 24-hour answer in a draft. When she was unsure, I wrote the rule myself. I could draft that decision or choose **No change needed**.
- **Sign-off and revisions.** **Not yet** backed out of sign-off. **Yes, sign off v2** locked Shift details, showed the board update, and then showed the build starting and running. I could start, compare, discard, or confirm a v3 draft while v2 kept building. I also tested closing Maya’s problem with a reason and signing off a replacement version.
- **Recovery.** I retried the failed My shifts draft from the list and its screen. Drafting resumed after the sample credit top-up. A credit-blocked edit kept my prompt so I could resend it. The board outage kept my sign-off and resumed the build when the board answered. On the all-signed-off page, **Retry** finished the remaining build-plan items. **Open the build** and **Open the build plan** reached their preview endpoint notices.

## 2. Does not work

1. **Questions misses a draft I still need to review.** On `Main.dc.html`, I asked for bigger Open buttons, left v2 unconfirmed, and opened **Questions**. It said “Nothing needs you now” and listed v1 under **Waiting for Maya**. The screen list showed that I had an unconfirmed draft. I saw the same mismatch on `Desk.dc.html` after clicking Ruth’s **Preview the fix**.
2. **Maya’s problem is marked fixed before the replacement build is approved.** On `VolProblem.dc.html`, I clicked **Start a v3 draft from this**, then **Confirm v3 and reopen**. After Maya’s sample OK, I opened **Questions** before signing off. It said “Maya’s problem, fixed in v3” even though v3 was still **Ready to sign off** and v2 was still being built.
3. **The original My shifts screen has no way back to shift search.** On `Main.dc.html`, I opened **My shifts** from inside the Find a shift sketch. There was no return link inside My shifts, so I had to use the editor’s screen controls. I verified that the drafted **Find another shift** link took me back once I added it.

## 3. Usability hints

1. **Show me the cost before the final Yes.** I could see that sign-off uses the kitchen’s credit, but I could not see the estimated charge or what balance would be left. On Maya’s request, I’d put “Saves v2 for Maya to review” next to **Accept** and show the cost at sign-off.
2. **Keep the approval receipt in view on my phone.** After I signed off, the green card could sit partly below the message box. I’d bring the locked version, board status, and build status into view together.
3. **Put the request and its decision closer together.** On the train-sized screen, I had to scroll past the sketch to reach Maya’s full request and the plan choices. A **Review Maya’s request** link above the sketch would save that trip.
4. **Flag conflicting instructions in a draft.** The scripted shoe-cover edit added a note that contradicted “Bring closed-toe shoes.” I’d show both lines together at review so I can spot what still needs replacing before I commit the kitchen’s credit.

3 interactions do not work.