I tried all six starting pages on desktop (1280 × 900) and touch phone (390 × 844). I counted each failed interaction once across both sizes. [Sam Rivera’s review](/tmp/claude-0/-home-user/65ea0594-e68a-5614-a5b6-693dc1564540/scratchpad/personas/codex-sam/sam-review.md)

## Works

- **Create your account.** I could switch between Nonprofit and Volunteer developer by picking a card or using the arrow keys on desktop. Create account and Continue with Google both asked me to pick a role when I skipped it. The email form flagged missing fields and a short password. Show and Hide worked on sign-up, sign-in, and reset.
- **Volunteer sign-up.** I signed up with email and password, opened the preview confirmation link, linked GitHub, and finished as `@samrivera`. Before linking, I could see which public profile details nonprofits would see and that the link was permanent. I could open and close the Terms and Platform Promise and toggle the agreement with Space. Finish sign-up prompted me to agree when I left it unchecked. In a fresh run, Continue with GitHub took me straight to Review and finish, where I completed sign-up. Continue with Google took me to the right setup screen for either role.
- **Check your email.** Resend the email confirmed the resend. Use a different email let me edit and submit a replacement address. The on-page Back buttons returned me to the previous form or inbox. The preview link opened the right finish screen for each role. When I tried to sign in with the unconfirmed nonprofit sample, Send the confirmation link again took me back to the inbox with a resend message.
- **Finish later.** I could sign back in and pick up before or after linking GitHub. I could also resume with the Google or GitHub sign-in I’d used to start. The nonprofit sample kept all three fields and both checkbox selections.
- **Nonprofit setup.** I could edit the organisation name, full name, and role, open and close the full terms, and toggle both checkboxes. The form flagged missing details and each missing agreement. Finish sign-up showed the sample organisation account and who agreed on its behalf.
- **Sign in and sign out.** GitHub and email/password both opened my volunteer profile. Google opened the sample nonprofit’s projects. On desktop, the malformed email got a clear example of the expected format. Sign in and Create an account took me between the forms. Sign out returned me to Sign in with “You are signed out.” Browser Back kept me out of my profile.
- **Password reset.** I used only the keyboard to request and open the link, show and hide the password, and save it. The new password signed me in at both sizes. On desktop, I also verified that the old password was rejected. Forgot password?, both Back to sign in buttons, Send another reset link, and the inbox’s Back button worked. Browser Back worked from the reset inbox and from the first reset form when I entered it from Sign in.

## Does not work

1. **After volunteer email confirmation, desktop and phone.** I created an account with email, opened the confirmation link, and used browser Back from Link your GitHub account. I stayed on the GitHub screen. I expected to return to Check your email.
2. **After nonprofit email confirmation, desktop and phone.** I opened the standalone Check your email sample after the forgotten-password sample, then opened the confirmation link. Browser Back from Set up your organisation skipped Check your email and took me to the forgotten-password sample.
3. **After direct GitHub sign-up, desktop and phone.** I opened Create your account after the forgotten-password sample, chose Volunteer developer, and selected Continue with GitHub. Browser Back from Review and finish skipped Create your account and took me to the forgotten-password sample.
4. **Choose a new password, desktop and phone.** I requested a reset, opened the preview link, and used browser Back twice before saving. Both attempts left me on Choose a new password. I expected to get back to the reset inbox.

## Usability hints

- I saw the permanent-link warning as soon as I chose Volunteer developer. Before selecting Continue with GitHub, I wanted the same specifics the email route gave me about my handle, top languages, public repo count, contributions, and who would see them. Put those details above the GitHub button.
- On my phone, the preview inbox was below a large blank area on both email screens. Put it right below the main controls so I can find the link.
- The malformed-email message told me how to fix it, but keyboard focus stayed on Sign in. Send focus back to Email so I can correct it and submit again.
- After Finish later, “sign in the same way” made me remember which method I’d used. Name that method in the message.

4