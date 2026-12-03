I reproduced **eight findings** on commit `f5e4fdf`. The review contains the exact commands, their output, and the expected result for each finding. [Findings and repro instructions](/tmp/claude-0/interrogate-256/wt-sol/.intake-review-findings.md) · [Complete command log](/tmp/claude-0/interrogate-256/wt-sol/.intake-review-commands.md)

1. **A phone number goes public.** `01234 - 567890` appeared on the first public card. The preview should block posting.
2. **Street addresses go public.** `20 Martin Luther King Jr. Boulevard` drew only a name warning, and `14 maple court` drew no hint. Both appeared on public cards. Both should block posting, and the address words should produce no name warning.
3. **Signing out during autosave loses edits or brings back cleared text.** The new draft came back with `drafts: 0`, while the cleared draft came back as “Volunteer scheduling.” The new draft should survive, and the cleared draft should stay gone.
4. **A discarded draft comes back.** The screen said “Draft discarded.” After signing back in, the draft reappeared. The draft should stay deleted.
5. **Ordinary numbers block posting.** Dates, `500-20000`, adjacent shift times, and two plain seven-digit IDs all produced `postDisabled: true`. Posting should remain available for those inputs.
6. **An accented name draws no warning.** “José García” produced `hint: []` and `warning: []`. Both warnings should appear, with posting still available.
7. **Public-list Sign in skips the sign-in screen.** The click went straight to “Your projects” with Account visible. It should open the signed-out sign-in screen first.
8. **Signing back in loses the draft’s preview step.** Continue reopened “Tell us what you need.” It should reopen “Preview your public card.”

All eight existing intake loop tests passed with Vitest’s runner-based config loader. The standard runner stopped at a read-only cache directory. The browser used a temporary Vite cache, and the autosave repros used the shell’s `pace=demo` setting.