import { Button } from "@/components/ui/button";
import {
  Failure,
  GithubIcon,
  Heading,
  Intro,
  Lead,
  Term,
  TermsDetails,
  TickBox,
  ViaNote,
  primaryButton,
  quietButton,
} from "./parts";
import type { FinishProps } from "./step-props";

export function FinishVolunteerStep({ draft, dispatch, act, account }: FinishProps) {
  const busy = draft.busy !== null;
  const github = account.github;
  return (
    <form
      data-testid="finish-volunteer-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        act.finishVolunteer();
      }}
      className="flex flex-col gap-5"
    >
      <Intro>
        <ViaNote account={account} />
        <Heading>{github ? "Review and finish" : "Link your GitHub account"}</Heading>
        <Lead>
          {github
            ? "Read the Terms and Platform Promise, then finish signing up."
            : "Volunteers build on GitHub, so a GitHub account is needed to finish signing up."}
        </Lead>
      </Intro>
      {github ? (
        <div
          data-testid="github-linked"
          role="group"
          tabIndex={-1}
          aria-labelledby="github-linked-title"
          className="flex flex-col gap-2.5 rounded-xl border border-green-300 bg-green-50 p-4"
        >
          <span
            id="github-linked-title"
            className="flex items-center gap-2 text-[15px] font-semibold text-green-800"
          >
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 6L9 17l-5-5" />
            </svg>
            GitHub linked: @{github.handle}
          </span>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm leading-5">
            <dt className="font-semibold">Top languages</dt>
            <dd>{github.languages.join(", ")}</dd>
            <dt className="font-semibold">Public repositories</dt>
            <dd>{github.repositories}</dd>
            <dt className="font-semibold">Contributions</dt>
            <dd>{github.contributions} in the last year</dd>
          </dl>
          <span className="text-[13px] text-muted-foreground">This link is permanent.</span>
        </div>
      ) : (
        <div className="flex flex-col gap-3 rounded-xl border border-border bg-background p-4">
          <ul className="flex list-disc flex-col gap-1.5 pl-5 text-sm leading-5">
            <li>
              We read your public profile: your handle, top languages, repository count and
              contributions. Nothing private.
            </li>
            <li>Your profile shows them so nonprofits can see your work.</li>
            <li>The link is permanent. You cannot unlink GitHub from this account later.</li>
          </ul>
          <Button
            type="button"
            data-testid="link-github"
            disabled={busy}
            onClick={act.linkGithub}
            className={`${primaryButton} gap-2.5 [&_svg]:size-5`}
          >
            <GithubIcon />
            {draft.busy === "link" ? "Opening GitHub…" : "Link GitHub"}
          </Button>
        </div>
      )}
      {draft.tried && !github ? (
        <p role="alert" className="text-sm text-destructive">
          Link GitHub to finish. Volunteers need a GitHub account.
        </p>
      ) : null}
      <TermsDetails summary="Read the Terms and Platform Promise" boxed>
        <Term title="1. You donate your time.">
          You are not an employee or contractor of ai4good or the nonprofit, and nothing you build
          is paid work.
        </Term>
        <Term title="2. Open source.">
          Every repository is MIT-licensed and public, so your work is a public portfolio.
        </Term>
        <Term title="3. No service level.">No party owes a specific outcome or deadline.</Term>
        <Term title="4. Nonprofit data.">
          You see a nonprofit&rsquo;s private information only on the project you are assigned to.
        </Term>
        <Term title="5. Acceptable use.">
          No closed-source resale work, surveillance tools, spam or illegal use.
        </Term>
      </TermsDetails>
      <TickBox
        testId="finish-terms"
        checked={draft.terms}
        onToggle={() => dispatch({ type: "tick", field: "terms" })}
        invalid={draft.tried && !draft.terms}
        error="Agree to the Terms and the Platform Promise to finish."
      >
        I agree to the Terms and the Platform Promise: I donate my time, nothing I build is paid
        work, and all code is open source (MIT).
      </TickBox>
      <Failure message={draft.failure} />
      {github ? (
        <Button type="submit" data-testid="finish-submit" disabled={busy} className={primaryButton}>
          {draft.busy === "submit" ? "Finishing…" : "Finish sign-up"}
        </Button>
      ) : null}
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
