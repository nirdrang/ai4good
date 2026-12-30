---
name: blocked
description: Mark the bound (or named) PM requirement blocked — a LABEL plus an explanatory comment, never a status change.
---

# /blocked — flag a blocked requirement (PM board)

1. Target = the bound item, or the item the founder names.
2. `bun loop/work/board.ts label <item> --add blocked`.
3. `bun loop/work/board.ts comment <item> --body-file <path>`: what is blocked,
   on whom/what, since when, and the unblock condition.
4. Report. The item's STATUS does not move — Blocked is information, not a state (the
   way-of-work bars status theater). When unblocked: remove the label with `--remove blocked`, comment the resolution.
