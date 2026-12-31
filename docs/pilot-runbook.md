# Run the pilot by hand

This page is public. Never write a password, a key, a person's name, or a private link in it.

Two sections wait for something else:

- **An email does not arrive** needs a mail service for the hosted site.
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

Use only letters and digits in the passwords in this file. A `$` or a `#` cuts off the rest of the line without a warning.

Whoever has this file can change everything in the pilot. Keep it on your computer only.

Before each session, run `git pull` and `bun install`.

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

2. Copy the project ID from the list, and read that brief in full:

```sh
bun --env-file=pilot.local scripts/read-briefs.ts <project ID>
```

Projects under **No match yet** wait for you, the longest wait first. **Already matched** means that an invitation is open or that a volunteer accepted.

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
2. Run the command with the project ID, the user ID, and your reason. Put nothing private in the reason.

```sh
bun --env-file=pilot.local scripts/match-volunteer.ts <project ID> <UID> "Why this volunteer fits"
```

You see `"state": "invited"`. The volunteer gets an email and has 7 days to answer. If you also see `"changed": false`, the invitation was already open and no new email went out.

You get no message about the answer. To see it, open **Table Editor** in the Supabase dashboard, then `volunteer_matches`, and find the newest row with the project ID. In `state`, `invited` means that the volunteer has not answered, and `consented` means that they accepted. After a decline or after 7 days, the project is back under **No match yet**. Then invite someone.

If the command refuses, `kind` in the answer says why:

| `kind` | What to do |
|---|---|
| `not-confirmed` | Ask the NGO to finish its planning chat. If it changed the brief afterwards, it must tick the boxes and press **Finish chat** again. |
| `no-project-credit` | Move credit to the project first. |
| `already-matched` | Another volunteer holds an open invitation. Wait for the answer. |
| `already-assigned` | The project has its volunteer. |
| `volunteer-not-linked` | Ask the volunteer to link GitHub. |
| `not-a-volunteer` | Check the UID. If it is right, the person has not finished signing up. Ask them to sign in, link GitHub, and finish. |

For any other `kind`, read `reason` in the answer.

If a script answers `signing in answered 400`, the email or password in `pilot.local` is wrong, or the admin account does not exist yet. Vet an NGO first, because that creates the account.

## When something breaks

When these steps do not help, ask a project thread. Give it the link to the failed run or the time of the problem. Give no names and no keys.

### The deploy fails

1. On GitHub, open **Actions**, then **Preview deploy**, then the newest run.
2. Read the run's summary, even when the run is green. If it says `nothing deployed`, one of the three secrets that it names is missing. Add it on GitHub under **Settings**, **Secrets and variables**, **Actions**. Then open **Preview deploy** again and select **Run workflow**.
3. If a step is red, select **Re-run failed jobs** once.
4. If it fails again, stop. Give a project thread the link to the run.

This run deploys the database and the functions. The web pages deploy separately, through Vercel. After a failed run, the parts of the site can be at different versions.

### An email does not arrive

1. Ask the person to look in the spam folder.
2. For a sign-up or password email, go to [A person cannot sign in](#a-person-cannot-sign-in). The steps below are for all other emails.
3. In the Supabase dashboard, open **Table Editor**, then `notification_deliveries`. Filter `recipient_address` by the person's email address.
4. Find the row with `email` under `channel` and the right `subject`:

| `state` | What it means |
|---|---|
| no row | The app did not send this email. |
| `pending` | The email goes out within about a minute. If it stays `pending`, ask a project thread. |
| `retrying` | The mail service refused it or did not answer. The app tries again by itself, first after 2 minutes and later once an hour. Check the mail service. |
| `sent` | The mail service took it. Look for the email in the mail service's own log. |

Never delete or change a row here.

### The AI is down, or a spending cap is reached

Both look the same to an NGO. In the planning chat, it sees a line such as `the provider answered 429`. Its message stays in the box, and it loses no free reply. In a new planning chat, it sees "You can't open this planning chat" and a sentence about a wrong link. The link is fine.

The number tells you the cause. A new planning chat shows no number, and neither does a lost connection. Then check your OpenAI account and the OpenAI status page.

| Number | Cause | What to do |
|---|---|---|
| 429 | The spending cap is reached, the prepaid credit is used up, or too many calls came at once. | Look at the usage and the limits in your OpenAI account. Raise the cap, or decide to wait. |
| 401 | The key is wrong or switched off. | On GitHub, replace `PREVIEW_OPENAI_API_KEY` under **Settings**, **Secrets and variables**, **Actions**. Then open **Actions**, **Preview deploy**, and select **Run workflow**. |
| 500 or higher | OpenAI has a problem. | Look at the OpenAI status page and wait. |

Then write to the NGOs that are in a planning chat. Tell them that the AI is not available, that their answers are saved, and when to try again. After it works again, they reload the page and press **Send**.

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
