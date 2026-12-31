# Project intake read (your projects)

A signed-in member of an organisation reads what the intake screen needs in one call: who they
are, the organisation's one draft and its posted projects.

## Sub-features

- 200 `{ok: true, viewer: {name, email, orgName}, draft: {projectId, title, description, urgency} | null,
  projects: [{id, title, description, urgency, decline}]}`. `projects` holds the submitted, not
  deleted needs, oldest first. `decline` is null, or `{declinedAt, reason, nextStep}` for a
  request ai4good has declined.
- `viewer.name` is the signer name of the account's latest acknowledgment (the full name the
  NGO finish step collects). Without one it is the auth user's `full_name` or `name` metadata,
  then the part of the email before `@`.
- A caller who is not a member of the organisation: the tenant 404 `{ok: false, reason}`.
- 401 without a bearer. 400 for a body that is not a JSON object or an `organizationId` that is
  not a uuid. 405 for a method other than POST.
- The read runs as the service role through the definer `intake_home(account, organisation)`,
  granted to `service_role` only.

## Driving it with the HTTP harness

`POST {API}/functions/v1/project-intake`, headers `Authorization: Bearer <access_token>` and
`apikey: <ANON_KEY>`, body `{"organizationId"}`.

## What proves it

The answer before and after `project-need` `start`, `submit`, `discard` and `delete`: the draft
appears and leaves, a submitted project moves to `projects`, a deleted one leaves it. A declined one stays and carries its `decline`.
