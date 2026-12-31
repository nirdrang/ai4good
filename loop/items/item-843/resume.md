# Resume note for item 843 (pstack check on reuse)

- Built: the reset script names no loaded version when a process is listed under two; the `reuse-thread` skill reads the loaded version from a pstack skill's "Base directory" line; one selftest.
- The claim was checked first. Two threads saw the double listing on 2026-12-31, and one of them still loaded 1.22.0. An isolated `claude mcp serve` run kept its marker on the old version only, so the trigger of the double listing is not known.
- Gemini is a recorded dropout: no allowance until 2 January, 21:55 Israel time.
- Next: comment audit, interrogate with Codex and Claude, pull request, merge, `/controller done 843`.
