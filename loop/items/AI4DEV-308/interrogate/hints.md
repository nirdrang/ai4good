# Adversarial review of the usability choices (commit ceb6a31)

Adversaries: Codex gpt-6.2-sol xhigh, Gemini 4 Neon high, Claude Opus medium. Reports and repros stay in
`.claude/worktrees/AI4DEV-308-hints-{codex,agy,opus}` (uncommitted).

1. The top public notice left out the private "Nothing to do now" note for the NGO admin before a match.
   Found by all three. Fixed: the notice now names it.
2. The notice named "opening the files" when the project has no files. Found by Opus and Gemini. Fixed:
   left out when there are no files.
3. With no volunteer name, the consent line used the GitHub name as a first name. Found by Codex and Opus.
   Fixed: "<github> agreed to show this GitHub name here."

After the fix: the repros print "Anyone can see it, except Your workspaces." for a project with no files
and "mlopez-dev agreed to show this GitHub name here." for a volunteer without a name.
