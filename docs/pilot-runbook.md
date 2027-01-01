# Run the pilot by hand

This page is public. Never write a password, a key, a person's name, or a private link in it.

Two sections wait for something else:

- **An email does not arrive** needs a mail service for the hosted site. Until that service works, no email leaves the hosted site. Before you rely on email, check that a test invitation arrives.
- **Delete a person's data** needs the privacy text.

The steps were tried on a local copy of the app. Nobody has followed them on the hosted site yet.

## Set up your computer once

1. Clone this repository, open a terminal in its folder, and run `bun install`.
2. Create a file named `pilot.local` in that folder. Git ignores it.
3. Copy the lines below into the file, and fill in each value.

```text
SUPABASE_URL=
SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_DB_URL=
PILOT_ADMIN_EMAIL=
PILOT_ADMIN_PASSWORD=
FOUNDER_EMAIL=
FOUNDER_PASSWORD=
```

- Open the Supabase project whose ID stands after `PROJECT_REF` in `.github/workflows/preview.yml`. All Supabase steps on this page use that project.
- `SUPABASE_URL` is the project URL in the dashboard's **Connect** window.
- For the two keys, open **Settings**, then **API Keys**. Copy the legacy `anon` key and the legacy `service_role` key.
- `SUPABASE_DB_URL` is the session pooler string in the **Connect** window, with the database password in it. The dashboard does not show the password again. If you do not have it, ask a project thread before you reset it, because the deploy uses it too.
- `PILOT_ADMIN_EMAIL` and `PILOT_ADMIN_PASSWORD` are your admin account. Choose an email address that has no ai4good account. The first `pilot-admin.ts` command creates the account.
- `FOUNDER_EMAIL` and `FOUNDER_PASSWORD` are the same email and password again. The other scripts read these names.

Use long random passwords with only letters and digits in this file. A `$` or a `#` can change the value without a warning.

Whoever has this file can change everything in the pilot. Keep it on your computer only.

Before each session, run `git pull` and `bun install`.

## Put links in the emails

Until you do this once, the emails go out without links to the app.

1. On GitHub, open **Settings**, **Secrets and variables**, **Actions**, then the **Variables** tab.
2. Add a repository variable named `PREVIEW_APP_PUBLIC_URL`. Its value is the site's address, starting with `https://`, with nothing after the host name, such as `https://app.example.org`.
3. Open **Actions**, then **Preview deploy**, and select **Run workflow**.

If the address is not valid, the emails still go out, without links.

## Take an NGO to a match

### 1. Vet the NGO

1. Check the organisation in a public register or on its own website.
2. Create a file named `vet.local`. Git ignores it. Fill it in like this example:

```json
{
	"organizationName": "Example Food Bank",
	"publicReferenceUrl": "https://register.example.org/example-food-bank",
	"contactName": "Contact's name",
	"contactTitle": "Director",
	"authorityAttestation": "How the contact showed that they may act for the organisation.",
	"evidenceType": "public_registry",
	"note": "What you checked and what matched."
}
```

3. Run the command with the organisation's name exactly as the app shows it:

```sh
bun --env-file=pilot.local scripts/pilot-admin.ts "Example Food Bank" vet.local
```

You see `vetted now`. Delete `vet.local`, because it holds a person's name. The NGO gets an email, and its free replies go up from 10 to 30 a day.

`evidenceType` is `public_registry`, `organization_website`, `ein`, or `emailed_registration_documents`. For emailed documents, delete your copies first. Then put a comma after the `note` line and add these three fields:

```json
	"registrationReceivedAt": "2027-01-15T09:00:00Z",
	"registrationDocumentCount": 2,
	"registrationCopiesDeleted": true
```

### 2. Read a new brief

1. List the briefs that NGOs have confirmed:

```sh
bun --env-file=pilot.local scripts/read-briefs.ts
```

2. Copy the project ID from the list. Put it in place of `PROJECT_ID`, and read that brief in full:

```sh
bun --env-file=pilot.local scripts/read-briefs.ts "PROJECT_ID"
```

Projects under **No match yet** wait for you, the longest wait first. **Already matched** means that an invitation is open or that a volunteer accepted.

If the list says that the NGO has changed the brief and has not confirmed the change, stop. Do not move credit or invite anyone. Ask the NGO to tick the boxes and press **Finish chat** again. Then read the new version.

### 3. Give credit

A project needs credit before you can invite a volunteer.

1. Give dollars to the organisation:

```sh
bun --env-file=pilot.local scripts/pilot-admin.ts credit "Example Food Bank" 50 "Pilot credit"
```

2. Move dollars from the organisation to the project. Write the project title exactly as the app shows it:

```sh
bun --env-file=pilot.local scripts/pilot-admin.ts allocate "Example Food Bank" "Volunteer shift scheduling" 20
```

After `allocate` you see both balances. `donation credit` is what the organisation still holds. To move dollars back to the organisation, use a negative number, such as `-5`.

Run `credit` once for each gift. A second run gives the money again.

### 4. Match a volunteer

1. In the Supabase dashboard, open **Authentication**, then **Users**. Find the volunteer by email address and copy the value under **UID**.
2. Put the project ID, the UID, and your reason in this command, and run it. Put nothing private in the reason.

```sh
bun --env-file=pilot.local scripts/match-volunteer.ts "PROJECT_ID" "VOLUNTEER_UID" "Why this volunteer fits"
```

You see `"state": "invited"`. The volunteer gets an email and can answer until the end of the seventh day after the invitation. If you also see `"changed": false`, the invitation was already open and no new email went out.

You get no message about the answer. To see it, open **Table Editor** in the Supabase dashboard, then `volunteer_matches`, and find the newest row with the project ID. In `state`, `invited` means that the volunteer has not answered, `consented` means that they accepted, and `declined` means that they said no. `answer_by` is the last moment to answer. After a decline or after that moment, the project is back under **No match yet**. Then invite someone else.

If the command refuses, `kind` in the answer says why:

| `kind` | What to do |
|---|---|
| `not-confirmed` | Ask the NGO to finish its planning chat. If it changed the brief afterwards, it must tick the boxes and press **Finish chat** again. |
| `no-project-credit` | Move credit to the project first. |
| `already-matched` | Another volunteer holds an open invitation. Wait for the answer. |
| `already-assigned` | The project has its volunteer. |
| `volunteer-not-linked` | Ask the volunteer to link GitHub. |
| `not-a-volunteer` | Check the UID. If it is right, the person has an NGO account or has not finished signing up. Ask which account they volunteer with, or ask them to sign in, link GitHub, and finish. |

For any other `kind`, read `reason` in the answer.

If a script answers `400` with `invalid_credentials`, check the project URL and both copies of the email and password in `pilot.local`. If you have never run a `pilot-admin.ts` command, the admin account does not exist yet. Your first vet or credit creates it.

## When something breaks

When these steps do not help, ask a project thread. Give it the link to the failed run or the time of the problem. Give no names and no keys.

### The deploy fails

1. On GitHub, open **Actions**, then **Preview deploy**, then the newest run.
2. Read the run's summary, even when the run is green. If it says `nothing deployed`, one of the three secrets that it names is missing. Add it on GitHub under **Settings**, **Secrets and variables**, **Actions**. Then open **Preview deploy** again and select **Run workflow**.
3. If a step is red, open it. If **Seed the sample NGO and project** says that a password is missing, add the secret `PREVIEW_NGO_PASSWORD` and select **Run workflow**. For any other step, select **Re-run failed jobs** once.
4. If it fails again, stop. Give a project thread the link to the run.

This run deploys the database and the functions. The web pages deploy separately, through Vercel. After a failed run, the parts of the site can be at different versions, and the database and the functions can already be live.

### An email does not arrive

1. Ask the person to look in the spam folder.
2. For a sign-up or password email, go to [A person cannot sign in](#a-person-cannot-sign-in). The steps below are for all other emails.
3. In the Supabase dashboard, open **Table Editor**, then `notification_deliveries`. Filter `recipient_address` by the person's email address.
4. Find the row with `email` under `channel` and the right `subject`:

| `state` | What it means |
|---|---|
| no row | The app did not send this email. |
| `pending` | The email goes out within about a minute. If it stays `pending`, ask a project thread. |
| `retrying` | The mail service refused it or did not answer. The app tries again by itself, first after 2 minutes and later once an hour. `available_at` is the time of the next try. Check the mail service. |
| `sent` | The mail service took it. Look for the email in the mail service's own log. |

Never delete or change a row here.

### The AI is down, or a spending cap is reached

Both look the same to an NGO. In a chat under way, it sees "Your answer was not sent, because the AI isn't available right now." Its message goes back into the box, and it loses no free reply. In a new planning chat, it sees "The planning chat can't start right now" and a **Try again** button.

If the screen says **No free replies left today**, nothing is broken. The NGO waits for the next day (UTC), or you move credit to its project.

The NGO's screen does not show the cause. In the Supabase dashboard, open **Edge Functions**, then `discovery-message`, then **Logs**. Look for a line such as `discovery-message: the provider answered 429`. If the line has no number, such as one about a reply that did not finish, check your OpenAI account and the OpenAI status page.

| Number | Cause | What to do |
|---|---|---|
| 429 | The spending cap is reached, the prepaid credit is used up, or too many calls came at once. | Look at the usage, the credit, and the limits in your OpenAI account to see which one it is. Do not raise the cap before you know. If the cap is reached, decide whether to raise it or to wait. |
| 401 | The key is wrong or switched off. | On GitHub, replace `PREVIEW_OPENAI_API_KEY` under **Settings**, **Secrets and variables**, **Actions**. Then open **Actions**, **Preview deploy**, and select **Run workflow**. |
| 500 or higher | OpenAI has a problem. | Look at the OpenAI status page and wait. |

Then write to the NGOs that are in a planning chat. Tell them that the AI is not available and when to try again. Ask them to keep the page open and to copy an answer that is not sent yet. When the AI works again, they check that the answer is still in the box and press **Send**.

### The AI answers, but the app can't use the answer

In a chat under way, the NGO sees "Your answer was not sent, because something went wrong with the AI's reply." In a new planning chat, it sees "The planning chat can't start right now" and "Something went wrong with the AI's first message." The NGO keeps its text and pays nothing.

1. Ask the NGO to try again now. The next reply is usually good.
2. If it fails again, look in the same **Logs** for a line such as `discovery-message: The model did not record a valid reply tool answer.` or `discovery-message: the model refused the request`.
3. Give that line and the time to a project thread. A new key or a higher cap does not help.

### A person cannot sign in

Ask what the screen says. Never ask for a password.

| What happens | What to do |
|---|---|
| The email and password do not match. | They select **Forgot password?** on the sign-in page. If they signed up with Google or GitHub, they use that button instead. |
| The screen asks them to confirm their email. | They open the link in the sign-up email. The link works for 1 hour. For a new link, they select **Send the confirmation link again** on the sign-in page, or **Resend the email** on the page after sign-up. |
| The screen says to check the email, but nothing comes. | Look for the address in **Authentication**, then **Users**. If it is confirmed, they already have an account. They sign in, or select **Forgot password?**. If a new link does not arrive either, look in the mail service's own log. |
| A volunteer is asked to link GitHub. | They select **Link GitHub**. A volunteer account needs GitHub. |
| GitHub is already linked to another account. | They sign in with **Sign in with GitHub**. |
| Sign-in is refused after many tries. | They wait 5 minutes and try once. |

If none of these fits, open **Authentication**, then **Users** in the Supabase dashboard, and search for the email address. If it is not there, they signed up with another address or not at all.

## Delete a person's data

This section has no steps yet. The privacy text decides what is deleted and how fast, and the steps follow it. Do not invite a real NGO or volunteer before the steps are here.

Do not delete a person or a row in the Supabase dashboard.
