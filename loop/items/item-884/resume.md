# Resume: item 884 (planning chat fails to load)

- Built: only a failed read (`request-failed`, `signed-out`, `turn-in-flight`) gets the new message in `LoadFailed`; `useLoadedDiscovery` tries again in place.
- Real app: all 64 checks in `evidence/drive.txt` pass. Script: /mnt/project-files/item-884/drive.ts, with the dev server on 8080.
- Loop suite as declared (65 green, 8 declared red).
- Persona vote 884: 8 of 8 for the longer text. Comment audit: nothing. Claude and Codex reviews: wrong link fixed; a later read that drops shows the message again, as intended. Grok: in the reviews thread.
- Next: Grok, database suite, CI, hold check, squash-merge, `/controller done 884`.
- Known limit: an expired sign-in while offline goes to the sign-in page, as before.
