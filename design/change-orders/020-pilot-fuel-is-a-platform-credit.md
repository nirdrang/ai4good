# Change order 020: In the pilot, fuel is a platform credit

Date: 2026-12-18. Decision d117. Builds on d115 (fuel before the invitation).

## Founder ruling, in the founder's words

On 2026-12-18 the founder ruled d115 on the volunteer invitation screen: an invitation is sent only when the project has fuel, and fuel spending starts at consent. That left a question open. In the project notes of 2026-11-27 the founder said the system pays in the pilot (not logged as a decision), and d111 says the pilot has no funding step.

Asked whether the pilot is an exception to d115, the founder ruled the same day: "in the pilot the system will credit NGO with money it can use as fuel only in the system later this will be true money from ngo".

## What this means

- The pilot follows d115. A project has fuel before its invitation is sent.
- In the pilot that fuel is a credit that the platform gives the NGO. It can be used as fuel only inside ai4good.
- Later the fuel is real money from the NGO. The ruling does not say when or how.

## What changes, and where

This change order records the decision only. It changes no requirement text. Follow-up work is on the dev board, named here in words:

- The requirement and test text that still has the volunteer consent first and kickoff wait for funding: REQ-007 (kickoff on funding, AT-007.14 and AT-007.15), REQ-006 (AT-006.45 and AT-006.20, which use the `matched_pending_fuel` state), and REQ-005 (AT-005.08, fuel needed only at acceptance). The `matched_pending_fuel` state itself is defined in the lifecycle requirement REQ-005.5, which is parked, and other suites use it; those change when it is unparked.
- The d111 pilot match gate sentence in REQ-007, which is a separate case (see below).
- A pilot item that lets the platform grant the credit to an NGO and lets replies draw it down. How REQ-006's ledger and provider-budget rules apply to a platform credit is a question for that item, not part of this decision.
- The founder's match call refuses a project that has no fuel.

## Text already merged that this decision touches

- d111 (REQ-007, "Pilot match gate"): "the pilot has no `open` state and no funding step". d111 has no funding wait: consent assigns the project. Under d117 the NGO still pays nothing for the pilot's fuel, but the project needs a platform credit before the invitation. The sentence needs a clause about the credit when the REQ-007 text changes.
- The volunteer invitation screen: "You pay nothing: the AI costs are paid before the project starts." The first half fits. The second half is loose: before the start the credit is in place, but the costs are spent after the volunteer accepts. A closer wording would be "the AI costs are covered before the project starts". Not changed here.

## Amendment, 2026-12-19: two levels of credit

On 2026-12-19 the founder refined the ruling: "What I want is that in the billing aspect of an NGO there is a platform donation credit which the platform top up . NGO manages its project credit regularly but it will take money from that platform granted money".

- The NGO has a donation credit. Only the platform tops it up.
- Each project has its own project credit. The NGO moves money from its donation credit into a project, and back.
- A project's replies spend only that project's credit.

The pilot fuel credit item builds this: one ledger with platform top-ups, moves between the donation credit and a project, and reply spends; both balances derive from its rows. Until the NGO has a screen for moving money, the pilot admin script moves it for the NGO. That screen needs its own design pass.

## Amendment, 2026-12-19: top-ups happen on one account page

Nir, 2026-12-19: "All project top up is from a single page of the ngo account. There users can buy credit or use the platform donated credits ." And: "We don’t need add fuel buttons it’s clear that user uses their account settings to top up this is how chat apps operate"

- One billing page in the NGO account holds the donation credit, buying credit (later, with real money) and each project's credit.
- The planning chat has no Add fuel button. Reply limits shows the balances only.
