# Change the Discovery brief

The NGO administrator changes the live brief of the planning chat without a model call or a charge. The administrator can edit a section, use a suggestion, ask about a topic, remove a cause label, finish the chat, publish the finished brief, and undo a used suggestion. The wired Discovery screen calls this function for every one of these actions.

## How to reach it

Send `POST /functions/v1/discovery-brief` with `{ organizationId, projectId, action, ... }` and the administrator's bearer. The project must have a submitted need and a brief (the opening reply makes it). The action fields are:

- `edit`: `sectionId`, `text`, `baseRevision`.
- `accept` (use the suggestion): `topicId`, `baseRevision`.
- `ask` (answer in the chat): `topicId`.
- `remove-label`: `label`, `baseRevision`.
- `finish`: `revision`, `acks: { reviewed: true, openGaps, data }`.
- `publish`: `revision`, the finished revision.
- `undo`: `topicId`, `revision`, the revision the suggestion made.

## Drive and readback

Success is 200 `{ ok: true, brief, confirmation, lines, published }`. `published` is `{ revision }` or `null`. A change writes a new row in `brief_revisions` with the next revision. `edit`, `accept` and `undo` also write a person line for the transcript, such as `You undid the suggestion for Main priority`. An action that changes nothing returns the current brief and writes nothing. `finish` writes the confirmation (revision, approver, time and the open topics accepted as gaps). `publish` writes one `discovery_publications` row. A second publish, or a later Finish, keeps that row; the published brief is the brief at the latest confirmed revision. No action changes `discovery_spend` or `discovery_turns`.

Read the result with `discovery-conversation`. Its `state` carries `published` (true or false) and `publishedBrief`. `undo` returns the topics and questions of the revision before the suggestion, so the topic goes back to its earlier state.

Finish needs the three key topics agreed: Main priority, Information handled and Maintenance owner. A topic kept open as "not sure" does not count. Publish needs the current revision finished and the organisation vetted. Vetting needs a platform administrator (see `set-organization-vetting.md`).

`scripts/drive-discovery-screen.ts` drives `accept`, `undo`, `finish` and `publish` through the screen, and the refusals below through the same function.

## Refusals

The shared write pipeline runs first (see the README). The route then refuses 400 `invalid-request` for a missing project, an unknown action, or a missing field of the action. A caller who is not the organisation administrator gets 403. With no brief yet, the answer is 409 `invalid-request`.

Then these rules apply, in this order, each as 409 unless named:

- `finished`: `accept`, `ask`, `remove-label` or `undo` after Finish at the current revision.
- `not-confirmed`: `publish` when the current revision is not finished, or when `revision` is not the current revision.
- `stale-revision`: `edit`, `accept`, `remove-label`, `finish` or `undo` with a revision that is not the current one.
- `declined`, `file-reading`: Finish on a declined need, or while a file is read.
- `key-topics-open`: Finish while a key topic is not agreed. The reason names the missing topics, for example `Finish needs an agreed answer for: Main priority, Information handled.`
- `invalid-request` (400): Finish without the review acknowledgement. `open-gaps` and `data-ack`: Finish without the open-questions or the data acknowledgement when the brief needs it.
- `no-suggestion`: `accept` on a topic that is not in the brief or has no suggestion, or `undo` when the topic is not agreed from a used suggestion.
- `unknown-topic` for `ask`, `unknown-section` for `edit`: a topic or section that is not in the brief.
- `not-vetted`: `publish` for an organisation that is not vetted.
- From the database: `not-a-member`, `not-an-admin`, `discovery-disabled`, `email-unverified`, `no-such-project`, `need-not-in-discovery` and `turn-in-flight` (a reply is still running).
