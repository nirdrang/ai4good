import { Button } from "@/components/ui/button";
import { AUTHORITY_STATEMENT, ngoProblems } from "./model";
import {
  Failure,
  Heading,
  Intro,
  Lead,
  Term,
  TermsDetails,
  TextField,
  TickBox,
  ViaNote,
  primaryButton,
  quietButton,
} from "./parts";
import type { FinishProps } from "./step-props";

export function FinishNgoStep({ draft, dispatch, act, account }: FinishProps) {
  const busy = draft.busy !== null;
  const problems = ngoProblems(draft);
  const shown = (problem: string | null) => (draft.tried ? problem : null);
  const orgName = draft.orgName.trim() || "your organisation";
  return (
    <form
      data-testid="finish-ngo-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        act.finishNgo();
      }}
      className="flex flex-col gap-5"
    >
      <Intro>
        <ViaNote account={account} />
        <Heading>Set up your organisation</Heading>
        <Lead>
          One account per organisation, and it is yours. You act for the organisation on ai4good, so
          we record who you are.
        </Lead>
        <Lead>You can finish later and continue from this step when you sign in again.</Lead>
      </Intro>
      <TextField
        id="org-name"
        testId="finish-org-name"
        label="Organisation name"
        autoComplete="organization"
        value={draft.orgName}
        onChange={(value) => dispatch({ type: "edit-org", value })}
        error={shown(problems.orgName)}
      />
      <TextField
        id="full-name"
        testId="finish-full-name"
        label="Your full name"
        autoComplete="name"
        value={draft.fullName}
        onChange={(value) => dispatch({ type: "edit", field: "fullName", value })}
        error={shown(problems.fullName)}
      />
      <TextField
        id="job-title"
        testId="finish-title"
        label="Your role at the organisation"
        autoComplete="organization-title"
        value={draft.title}
        onChange={(value) => dispatch({ type: "edit", field: "title", value })}
        error={shown(problems.title)}
        hint="For example Director, Operations lead or Volunteer coordinator."
      />
      <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-background p-4">
        <span className="text-base font-semibold">What you agree to</span>
        <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-5">
          <li>
            ai4good connects you with volunteers and pays for AI. Nobody promises a finished product
            or a deadline.
          </li>
          <li>All code is open source (MIT) and public.</li>
          <li>The account is yours alone. Do not share your sign-in with colleagues.</li>
        </ul>
        <TermsDetails summary="Read the full Terms and Platform Promise" boxed={false}>
          <Term title="1. A coordination relationship.">
            ai4good connects the parties and funds AI compute. No party owes a specific outcome.
            Volunteers donate their time.
          </Term>
          <Term title="2. Open source.">
            Every repository is MIT-licensed and public. Closed or confidential codebases are not in
            scope.
          </Term>
          <Term title="3. No service level.">There is no warranty and no delivery guarantee.</Term>
          <Term title="4. Your data.">
            Your organisation&rsquo;s private data is visible only to you, your assigned volunteer,
            and the ai4good team.
          </Term>
          <Term title="5. One person, one account.">
            Agreements are made by a named person. Shared credentials are prohibited.
          </Term>
        </TermsDetails>
      </div>
      {draft.consentReset && !(draft.authority && draft.terms) ? (
        <p role="status" data-testid="consent-reset" className="text-sm leading-5 text-orange-800">
          You changed the organisation name, so tick both boxes again for {orgName}.
        </p>
      ) : null}
      <TickBox
        testId="finish-authority"
        checked={draft.authority}
        onToggle={() => dispatch({ type: "tick", field: "authority" })}
        invalid={draft.tried && !draft.authority}
        error="Confirm you may act for the organisation."
      >
        For <strong>{orgName}</strong>: {AUTHORITY_STATEMENT}
      </TickBox>
      <TickBox
        testId="finish-terms"
        checked={draft.terms}
        onToggle={() => dispatch({ type: "tick", field: "terms" })}
        invalid={draft.tried && !draft.terms}
        error="Agree to the Terms and the Platform Promise to finish."
      >
        I have read and agree to the Terms and the Platform Promise for {orgName}.
      </TickBox>
      <Failure message={draft.failure} />
      <Button type="submit" data-testid="finish-submit" disabled={busy} className={primaryButton}>
        {draft.busy === "submit" ? "Finishing…" : "Finish sign-up"}
      </Button>
      <Button
        type="button"
        variant="link"
        data-testid="finish-later"
        disabled={busy}
        onClick={act.finishLater}
        className={quietButton}
      >
        Finish later
      </Button>
    </form>
  );
}
