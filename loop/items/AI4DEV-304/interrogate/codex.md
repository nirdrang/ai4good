I reproduced five defects in the volunteer home. All nine screen acceptance tests passed, and the loop run matched its expected results. Typecheck passed across all four projects.

### 1. Browser Back and Forward can discard a profile draft without asking

Back goes straight to the PRD workspace after reloading that workspace, opening the editor, and editing the bio. Forward does the same when the volunteer selects the workspace from the browser’s Forward history menu. Both reproduced on desktop and an emulated phone.

```sh
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tmp/volunteer-home-review/probe.mjs back-after-workspace-reload
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tmp/volunteer-home-review/probe.mjs forward-to-workspace
```

Both printed:

```text
Observed {"discardPrompt":false,"editor":false,"workspace":true}
Required {"discardPrompt":true,"editor":true,"workspace":false}
```

The editor should hold the draft and ask before opening the workspace. [VolunteerHomeScreen.tsx](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/src/components/volunteer-home/VolunteerHomeScreen.tsx:108) · [VolunteerHomeShell.tsx](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/design/astra/src/VolunteerHomeShell.tsx:147)

### 2. Save silently drops edits typed while it runs

```sh
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tmp/volunteer-home-review/probe.mjs edit-during-save
```

```text
Field accepted while saving "Second edit, entered while saving."
Reopened bio "First edit, submitted."
Observed {"banner":"Your profile is saved.","discardPrompt":false,"homeBio":"First edit, submitted."}
```

An edit the field accepts should stay in the editor, be saved, or be discarded only after confirmation. [VolunteerHomeScreen.tsx](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/src/components/volunteer-home/VolunteerHomeScreen.tsx:197) · [navigation.ts](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/src/components/volunteer-home/navigation.ts:234)

### 3. Browser Forward lets a volunteer decline an invitation they already accepted

```sh
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tmp/volunteer-home-review/probe.mjs stale-invitation
```

```text
After acceptance "You accepted. Volunteer shift scheduling is your project now, and the PRD workspace is open."
After declining from stale page {"banner":"You declined the invitation. ai4good will look for another match for you.","projectCard":true}
Observed {"canDeclineAcceptedInvitation":true}
Required {"canDeclineAcceptedInvitation":false}
```

Revisiting a resolved invitation should leave the accepted project in place and offer no decline action. [VolunteerHomeShell.tsx](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/design/astra/src/VolunteerHomeShell.tsx:70)

### 4. Keep editing sends keyboard focus to the bio instead of the control that opened the dialog

```sh
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tmp/volunteer-home-review/probe.mjs keep-editing-focus
```

```text
Observed {"profile-form-cancel":"profile-form-cancel","nav-work":"profile-form-bio","header-home":"profile-form-bio"}
Required {"profile-form-cancel":"profile-form-cancel","nav-work":"nav-work","header-home":"header-home"}
```

The design record calls for focus to return to the control that opened the discard dialog. [VolunteerHomeScreen.tsx](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/src/components/volunteer-home/VolunteerHomeScreen.tsx:157)

### 5. Save gives no feedback for a duplicate skill

Typing `rEaCt` and pressing Save shows the saved banner without saying React was already present.

```sh
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node tmp/volunteer-home-review/probe.mjs duplicate-on-save
```

```text
Observed {"savedBanner":"Your profile is saved.","duplicateNote":false}
Required The duplicate stays out of the skills list and the screen says React was already present.
```

[Navigation and save handling](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/src/components/volunteer-home/navigation.ts:109)

The Account dismissal and focus checks, reload warning, and sign-out/sign-in round trip also passed. I stopped Vite and verified port 4321 was closed. Git status was clean.

[Full command transcript](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/tmp/volunteer-home-review/commands.md) · [Repro script](/home/user/ai4good/.claude/worktrees/AI4DEV-304-interrogate-codex/tmp/volunteer-home-review/probe.mjs)