# Wired Discovery screen

The signed-in NGO administrator opens `/discovery/:organizationId/:projectId` for a submitted project need. This is the planning chat. The route mounts `DiscoveryScreen`, and `DiscoveryReview` when the address ends in `#review`. The port calls edge functions only: conversation, message, brief, file and allowance. The screen holds no service-role key. Technical scope belongs to the PRD step.

The screen has a desktop layout and a phone layout (the phone redesign). On desktop, the header button that opens the review is "Finish chat". On a phone, it is "Review", beside "Questions", "Your brief" and "Your files". The review is one page: the open questions, the brief sections, the files, the cause label and the "Finish chat" card. After Finish, the same page shows the project status, "Find a volunteer", and the Publish preview.

## Rules the screen shows

- The transcript starts with a user line "From your request" that holds the intake text.
- A reply whose answers are all "I'm not sure yet. Keep it open." and whose typed message is empty is free. It uses no free reply and no fuel, also after the free replies are used up. A note may follow the lead in the answer text. The turn's billing is `kept-open`, the topic stays not sure with the note kept, and the transcript shows "Kept open · no charge".
- Finish needs the three key topics agreed: Main priority, Information handled and Maintenance owner. "Not sure" does not count. The review marks a missing key topic "Needed to finish", and the server refuses Finish with 409 `key-topics-open`. Other open topics may stay open.
- "Use the suggestion" agrees a topic at no charge. "Undo" then returns the topic to its state before the suggestion.
- Publish needs the current revision finished and the organisation vetted. Otherwise the review shows the refusal (`not-confirmed` or `not-vetted`).
- The usage carries the fuel hold (`reservedMicros`) and the fuel spent today (`spentTodayMicros`).

The function behind the review actions is described in [discovery-brief.md](discovery-brief.md).

## Prepare and reach the screen

The one local stack must already be running from this checkout. Run the Doctor checks in the verify skill and confirm the functions mount. Do not restart a stack someone else started. Edge function changes need the stack owner to load the committed files. An integration acceptance run resets the database; finish that run before driving the screen.

Run `bun .claude/skills/verify-ai4good/scripts/prepare-chat-page.ts`. It follows email signup, mail confirmation, password sign-in, NGO completion, the organisation profile, need start and submit. It prints a throwaway email, password and screen URL; keep those credentials out of evidence. Its setup transcript is redacted. The need describes volunteer scheduling across three kitchens.

Set the app's `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` to the local status values, then run `bun run dev` and open the printed URL. Sign in using the printed credentials. The automatic drive passes these settings directly to the app process it starts; it writes no environment file.

## Drive on desktop and phone

Run `bun .claude/skills/verify-ai4good/scripts/drive-discovery-screen.ts [outDir]`. It prepares two independent projects, starts its own app and browser processes, and stops only those processes. It drives the real route at 1440 by 1000 and 390 by 844. It writes redacted setup and run transcripts, the edge-function calls of each run (`desktop-calls.json`, `phone-calls.json`) and screenshots. It exits 0 only if every end state below holds. It spends real provider usage using `DISCOVERY_PROVIDER` and `DISCOVERY_MODEL` from the edge environment. File ingestion costs no Discovery reply or fuel.

Publish needs a vetted organisation, and vetting needs a platform administrator. The drive makes one through the sanctioned operator bypass (the admin users API and one insert into `public.accounts`), and the transcript says so. The administrator then vets each organisation through `set-organization-vetting`.

1. Open the chat signed out: the real sign-in screen opens. Sign in: the chat opens again. The first AI reply and answerable question cards appear. The transcript starts with "From your request". Daily replies equal the grant: the opening was free. The usage has `reservedMicros` and `spentTodayMicros`.
2. Select a Suggested answer and Send. The answer is agreed in the stored brief, the brief revision rises, and exactly one daily reply is used.
3. Select "I'm not sure yet. Keep it open." on an open question (a key topic when one is asked) and Send with an empty message. The topic is not sure, the daily count and the fuel spent today do not change, and "Kept open · no charge" shows. The database has one turn with billing `kept-open` and no credit reserved or charged.
4. Add a sample PDF, on desktop through the file chooser and on a phone from the "Your files" page. The page shows the sample-data warning above "Add a file", stays open during the read, and "Back to chat" returns to the chat. Reading progresses to Ready with facts. Its facts reach the stored brief, and usage stays unchanged. The chat then shows "I finished reading sample-rota.pdf" with the facts and "Anything to add or correct?". Select "Add or correct", type a correction and Send. The file's facts change, the reply lists the change, and one daily reply is used.
5. Reload and open the review. A missing key topic shows "Needed to finish". The same function refuses Finish (`key-topics-open`), Publish (`not-confirmed`) and Undo of a topic with no used suggestion (`no-suggestion`).
6. Agree each missing key topic with "Use the suggestion", or with "Answer in the chat" when the topic has no suggestion. After the first suggestion, an Undo with an old revision is refused `stale-revision`. Then "Undo" returns the topic to its earlier state at no charge, and the suggestion is used again.
7. Tick the boxes and select "Finish chat". Finish records the current revision, approver, time and accepted gaps. Reload keeps "Planning chat finished". Usage is unchanged by the review and Finish.
8. Select "Find a volunteer", then "Publish brief". The organisation is not vetted, so the page shows the refusal and the function answers `not-vetted`. The administrator vets the organisation. "Publish brief" then shows "Published · volunteers can see it", the state has `published: true` and `publishedBrief` at the finished revision, and reload keeps "Your project is published". The database has the publication row.
9. Exact refusals after Finish: `finished` for a further reply and for an Undo, `stale-revision` for an edit against an old revision, `invalid-request` for missing finish acknowledgements, and `no-such-project` for a project outside the named organisation.

The acceptance suite separately covers role and verification gates, the organisation kill switch, stale cost previews, limits, retries, paid USD display, file limits, both themes and dependent-topic review. This drive is the real product path. Its only direct database write is the platform administrator account row. Database reads prove the file facts, the kept-open turn, the publication and the vetting.
