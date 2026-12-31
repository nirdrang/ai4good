# Resume note, item 611 (PRD chats spend project credit)

State: PR 706 open, rebased on main after the NGO credit screen PR merged. deslop: no changes.
Comment audit: no comments. Interrogate: Opus and Codex no verified findings; Gemini dropped out
(usage quota, 2026-12-31 07:27Z). Selftests on a reset stack: PRD money 28/28, project credit
12/12 (needs functions served).
Left: CI green on the head, then wait for Nir's fee answer, then squash-merge and /controller done 611.
Holds: no merge until Nir answers the platform fee question (coordinator, 2026-12-31 06:50Z).
If Nir rules no fee: new migration with
`update public.prd_money_config set value = 0 where key = 'fee-basis-points';`
