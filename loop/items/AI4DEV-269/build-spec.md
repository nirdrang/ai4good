# Build spec: sample-data agreement before a file, for sensitive projects

Goal: an NGO whose project holds sensitive personal data (Tier 2) must agree to three statements before its first file is stored. Everyone else keeps today's screen. The smallest change that makes AT-032.06 true.

## Shape chosen

One rule, owned by one SQL function: `sample_data_agreement_needed(project)` is true when the latest `brief_revisions` document has `dataTier.tier = 2` and no agreement is stored for the project. The agreement travels with the upload and is stored in the same transaction as the file. There is no separate "agree" call. Rejected: a separate agree action, because it adds a second write, a saving state, and an agreement with no file.

The agreement is given once for each project.

## Database: one new migration

- `public.acknowledgments` gets `project_id uuid references public.projects(id) on delete cascade`, a check that `project_id` is set exactly when `kind = 'sample_data_files'`, and a partial unique index on `project_id` for that kind.
- `sample_data_agreement_needed(p_project_id uuid) returns boolean`, security definer, granted to nobody. `viewer_sample_data_agreement_needed(p_project_id uuid)`, granted to `authenticated`, returns it for a member of the project's organisation and false for others.
- `discovery_file_commit` gets two more arguments, `p_agreement_version text` and `p_ip inet`. Drop the old signature and recreate it from the newest body (`20261226130100_project_file_audit_and_restore.sql`), with the same grants. For `add`, before the other `add` checks: when the agreement is needed and `p_agreement_version` is null, raise `P0001` with detail `sample-data-agreement-needed`. When needed and given, insert the acknowledgment with the account, project, ip, version, and the signer name, title and authority attestation copied from that account's newest `platform_tos_and_promise` row. When not needed, ignore the version.

## Edge

- `supabase/functions/_shared/acknowledgment-copy.ts` gets `SAMPLE_DATA_AGREEMENT` with `version: 'sample-data-files-v1'`, `title`, `statements` (three), `agree`:
  - title: This tool will handle sensitive personal data
  - Add only sample, made-up or anonymized records. Do not add real records of the people you serve.
  - After the tool is finished, your NGO connects the real data itself, in its own environment.
  - If a file does contain real data, your NGO is responsible for that risk. ai4good does not check files for it.
  - agree: I understand and agree for our NGO.
- `discovery-file` reads the form field `agreementVersion`. `decideDiscoveryFile` passes it only when it equals the current version, else null, and passes the caller ip.
- `prepare` refuses with 409 `sample-data-agreement-needed` BEFORE the file goes to storage when the agreement is needed and no version came. The database check stays as the authority for a race. Add the reader to `callerReads`. A failed read refuses; it never lets the upload pass.
- `discovery-conversation` puts `sampleDataAgreementNeeded: boolean` in `state`.

## Screen (option A)

- `DiscoveryState.sampleDataAgreementNeeded: boolean`, also in `ServerChange`, checked in `isDiscoveryState`.
- `DiscoveryPort.addFile(file, { agreed: boolean })`. The real port sends the current version when `agreed`.
- In the Add a file panel, when needed, a section above the file button holds the title, the list of statements and one checkbox, never pre-ticked. "Choose a file" is disabled and a dropped file is ignored until it is ticked. Today's accepted-types line and sample-data line stay, for every project. Reuse the checkbox in `DiscoveryReview.tsx` by moving it to its own file, unchanged.
- A refusal keeps the panel open with the tick kept. After a stored file the next panel has no section.
- Phone (390 by 844) and desktop. Prototype for the look: `/tmp/proto/src/components/discovery/FilePanel.tsx`, `GATE === "a"`. It is throwaway; take the look, not the code.
- `design/astra` fixtures: the world applies the same rule, needed when the brief is Tier 2 and no agreed file was added.

## Tests

- Move AT-032.06 out of `tests/at/suites/req-032/z-pending.test.ts` to a new `f-sample-data-agreement.test.ts`, real at both tiers, and declare it green in both tiers of `tests/at/expected/req-032.json`. Follow the acceptance text in `.taskmaster/docs/acceptance/at-req-032.md`.
- loop: the shell screen, driven the way `tests/at/suites/req-004/_screen.ts` does. Tier 2: all three statements are in the rendered text, the button is off, ticking enables it, the file is added, the next open has no section. Tier 1: the sample-data line shows, there is no checkbox, and the file is added.
- integration: Tier 2 project, upload without agreement gives 409 with no `discovery_files` row and no object in the `discovery-files` bucket; the same file with the agreement gives 200; the stored acknowledgment names the account, project, version, signer, ip and time; a second file without it gives 200. An old version string is refused. A Tier 1 project uploads with no agreement. Also drive the real signed-in screen for the Tier 2 refusal-to-success path, the way `tests/at/suites/req-004/_screen-live.ts` does.
- Fix every other caller or test that the new signature or state field breaks. Add no harness machinery.

## Rules

- Code carries almost no comments. No feature beyond this spec. Read `CLAUDE.md`.
- Do not touch the board, push, or open a pull request.

## Change of 2026-12-28: option C

Nir chose "Upload agreement: After the file". This replaces every screen rule above; the server and database rules stay.

- On a Tier 2 project with no stored agreement, a chosen or dropped file is held in the browser. Nothing is sent.
- The panel names the file, says that it has not been sent yet, and shows the three statements, an unticked box, "Add this file" (off until ticked) and "Choose another file".
- "Choose another file" drops the held file and the tick.
- An unsupported file type is refused in the browser, before any agreement.
- If the server asks for the agreement because the tier changed while the panel was open, the panel holds the file and asks.
