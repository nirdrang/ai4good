I reproduced **nine findings** in the sample-data build. Typecheck, the preview build, and all eight fixture selftests passed. The loop run matched the manifest with all eight sign-in screen acceptance tests green. Running those tests with `AT_TIER=integration` reported all eight as `PENDING [sut-missing]`.

The standard loop command hit a read-only Vite cache path. I reran the same manifest check using Vite’s native config loader. The [command log](/home/user/ai4good/.claude/worktrees/interrogate-codex/.interrogate-sign-in/commands.txt) lists every command, its output, and its exit status. The [browser repros](/home/user/ai4good/.claude/worktrees/interrogate-codex/.interrogate-sign-in/browser.cjs) are in the worktree.

### 1. Linking GitHub to a second fixture account changes where GitHub sign-in lands

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ github-link`

The run printed `Sam Rivera · @samrivera (sam.rivera@gmail.com)` on the first GitHub sign-in, `GitHub linked: @samrivera` on the second account, and `Sam Rivera · @samrivera (another-volunteer@example.org)` on the next GitHub sign-in. The permanent link should keep GitHub sign-in attached to `sam.rivera@gmail.com`.

### 2. The reset form inherits a password and returns to the wrong email

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ reset-address`

After requesting a reset for Dana, entering Sam’s credentials on sign-in, and opening Dana’s preview link, the run printed `"newPasswordStartsEmpty":false` and `"signInEmail":"sam.rivera@gmail.com"`. The new password field should start empty, and the sign-in form should prefill `dana@harborkitchen.org` after saving her password.

### 3. Both password forms accept four visible characters

```sh
node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ signup-length
node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ reset-length
```

Both runs printed `"visibleCharacters":4`. Sign-up advanced to `Check your email`, and reset printed `Password changed. Enter your new password below.` Both forms should stay open and show `Use at least 8 characters. It has 4.` The design note specifies `Array.from`, which counts the four decomposed letters as eight code points. That conflicts with the acceptance wording about what the person sees.

### 4. A late resend reply re-enables Finish sign-up while it is saving

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ confirm-resend-race`

The button first printed `"label":"Finishing…","disabled":true`. When the earlier resend answered, it printed `"label":"Finish sign-up","disabled":false` while the finish request was still pending. The button should stay disabled and read `Finishing…` until its own request completes.

### 5. A long organisation name makes the 320 px finish screen scroll sideways

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ ngo-overflow`

The run printed `{"viewport":320,"scrollWidth":437,"authorityWidth":286,"authorityScrollWidth":420}` after editing the organisation name. The consent text should wrap within the form, keeping the document scroll width at 320 px.

### 6. Sending to a second address hides the first address’s resend countdown

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ confirm-countdown`

After two sign-ups to different addresses, the first address’s sign-in screen printed `"beforeClick":{"disabled":false,"waitLines":0}`. Clicking resend then printed `You can send another link in 60 seconds.` The countdown should already be visible and the button disabled when the sign-in screen offers resend for the first address.

### 7. The NGO acceptance test misses a Terms checkbox regression

`bun --no-env-file .interrogate-sign-in/consent-mutation.ts`

A temporary one-line mutation kept the Terms box selected after the organisation name changed. The independent check printed `{"authority":false,"terms":true}` and exited 1. The existing acceptance test printed `1 passed | 7 skipped` and exited 0. It should fail when either box stays selected. I restored the mutation after the run.

### 8. A wrong password moves the email form below the providers after Finish later

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ finish-later-order`

The run printed `"before":"email first"` and `"after":"providers first"` on the same sign-in screen. The email form should stay first while the person corrects the password.

### 9. Sign-in provider buttons keep their idle labels while opening

`node .interrogate-sign-in/browser.cjs http://127.0.0.1:39189/ provider-labels`

Both buttons printed `"busy":true` but kept `Sign in with Google` and `Sign in with GitHub`. The tapped button should read `Opening Google…` or `Opening GitHub…` while the request is pending.