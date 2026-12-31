import type { ReactNode } from "react";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  cutoffLine,
  fileCountText,
  formatDate,
  formatShortDate,
  REASON_LABEL,
  statusChip,
  type Consent,
  type Invitation,
  type MatchState,
  type ReferenceFile,
  type TermsStanding,
} from "./model";
import type { NextTarget } from "./next-screens";
import { testIds, type TestId } from "./testids";
import { CARD, HEADING_FOCUS, LINK, PRIMARY, SECONDARY } from "./ui";

export type OpenNext = (
  target: NextTarget,
  from: { testId: TestId; key?: string },
  fileName?: string,
) => void;

export type ConsentActionsProps = {
  invitation: Invitation;
  standing: TermsStanding;
  saving: boolean;
  acceptSaving: boolean;
  onAccept: () => void;
  onDecline: () => void;
  onReadTerms: () => void;
};

type ViewProps = Omit<ConsentActionsProps, "standing"> & {
  phone: boolean;
  match: MatchState;
  onOpen: OpenNext;
};

const CHIP: Record<MatchState["kind"], string> = {
  invited: "border-actor-dev-line bg-actor-dev-soft text-actor-dev",
  started: "border-funds-ok/40 bg-funds-ok/10 text-funds-ok",
  declined: "border-border bg-muted text-foreground/80",
  expired: "border-actor-ngo-line bg-actor-ngo-soft text-funds-warn",
};

const PANEL = "flex flex-col gap-3 rounded-xl border p-4";
const PANEL_TITLE = "text-lg font-bold leading-[26px]";
const PANEL_TEXT = "text-[15px] leading-[22px]";

function termsNote(invitation: Invitation, standing: TermsStanding): string {
  const first =
    standing.kind === "current"
      ? `You agreed to the volunteer terms on ${formatDate(standing.agreedOn)}, so accepting takes one step.`
      : standing.kind === "outdated"
        ? "The volunteer terms changed since you agreed. You read the change before you accept."
        : "This is your first project: you read and agree to the volunteer terms before you accept.";
  return `${first} When you accept, the ${invitation.ngoShortName} is told at once that you are their volunteer.`;
}

function phoneTermsNote(invitation: Invitation, standing: TermsStanding): string {
  const first =
    standing.kind === "current"
      ? `Terms agreed ${formatShortDate(standing.agreedOn)}`
      : standing.kind === "outdated"
        ? "Terms changed, read first"
        : "Terms come first";
  return `${first} · the ${invitation.ngoShortName} is told at once`;
}

export function ReadTermsButton(props: { saving: boolean; onReadTerms: () => void }) {
  return (
    <Button
      type="button"
      variant="link"
      data-testid={testIds.termsReadButton}
      disabled={props.saving}
      onClick={props.onReadTerms}
      className={LINK}
    >
      Read the volunteer terms
    </Button>
  );
}

export function ConsentActions(props: ConsentActionsProps & { layout: "phone" | "desktop" }) {
  const accept = (
    <Button
      type="button"
      data-testid={testIds.consentAcceptButton}
      disabled={props.saving}
      onClick={props.onAccept}
      className={cn(
        PRIMARY,
        "h-[52px] text-[17px] font-bold",
        props.layout === "phone" && "flex-1",
      )}
    >
      {props.acceptSaving ? "Accepting…" : "Accept the project"}
    </Button>
  );
  const decline = (
    <Button
      type="button"
      variant="outline"
      data-testid={testIds.consentDeclineButton}
      disabled={props.saving}
      onClick={props.onDecline}
      className={cn(SECONDARY, props.layout === "phone" && "h-[52px] shrink-0")}
    >
      Decline
    </Button>
  );
  const note = (
    <span
      data-testid={testIds.termsNote}
      className={
        props.layout === "phone"
          ? "text-[13px] leading-[18px] text-muted-foreground"
          : "text-sm leading-5 text-foreground/80"
      }
    >
      {props.layout === "phone"
        ? phoneTermsNote(props.invitation, props.standing)
        : termsNote(props.invitation, props.standing)}
    </span>
  );
  if (props.layout === "phone")
    return (
      <div className="sticky bottom-0 flex flex-col gap-1.5 border-t border-border bg-background px-4 pb-3.5 pt-2.5">
        <span
          data-testid={testIds.barAnswerBy}
          className="text-[13px] font-semibold leading-[18px] text-foreground"
        >
          Answer by {formatShortDate(props.invitation.answerBy)}
        </span>
        {note}
        <div className="flex gap-2.5">
          {accept}
          {decline}
        </div>
      </div>
    );
  return (
    <div className="flex flex-col gap-2.5">
      {note}
      {accept}
      {decline}
      <ReadTermsButton saving={props.saving} onReadTerms={props.onReadTerms} />
    </div>
  );
}

function ConsentPanel({
  invitation,
  match,
  onOpen,
}: {
  invitation: Invitation;
  match: Extract<MatchState, { kind: "started" }>;
  onOpen: OpenNext;
}) {
  const ngo = invitation.ngoShortName;
  const coordinator = `${match.coordinator.name}, the ${ngo}’s ${match.coordinator.role}`;
  return (
    <section
      data-testid={testIds.consentConfirmed}
      role="status"
      className={cn(PANEL, "border-funds-ok/40 bg-funds-ok/5 text-funds-ok")}
    >
      <h2 className={PANEL_TITLE}>You accepted this project</h2>
      <p className={PANEL_TEXT}>
        You accepted on {formatDate(match.consent.acceptedOn)}. {invitation.ngoName} has been told
        that you are their volunteer, and the project has started.
      </p>
      <ol data-testid={testIds.nextStepsList} className="flex flex-col gap-2 text-foreground">
        <NextStep step="accepted" mark="✓" done label="Done:" text={doneLine(match.consent)} />
        <NextStep
          step="kickoff"
          mark="2"
          label="Now:"
          text={`write the requirements document (the PRD) with ${coordinator}, in the PRD workspace. The AI helps you both.`}
        />
        <NextStep
          step="prd"
          mark="3"
          label="Later:"
          text={`when the PRD is finished, you design the screens and build the tool. Your project AI key (the key that lets your AI tools work on this project) is ready on the project page.`}
        />
      </ol>
      <div className="flex flex-wrap gap-2.5">
        <Button
          type="button"
          data-testid={testIds.prdWorkspaceOpen}
          onClick={() => onOpen("prd", { testId: testIds.prdWorkspaceOpen })}
          className={cn(PRIMARY, "font-bold")}
        >
          Open the PRD workspace
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.projectPageLink}
          onClick={() => onOpen("project-page", { testId: testIds.projectPageLink })}
          className={SECONDARY}
        >
          Open the project page
        </Button>
      </div>
    </section>
  );
}

function doneLine(consent: Consent): string {
  const terms = consent.terms;
  if (terms.kind === "earlier")
    return `you accepted. You agreed to the volunteer terms on ${formatDate(terms.agreedOn)}.`;
  return terms.renewed
    ? `you agreed to version ${terms.version} of the volunteer terms and accepted.`
    : "you agreed to the volunteer terms and accepted.";
}

function NextStep(props: {
  step: string;
  mark: string;
  label: string;
  text: string;
  done?: boolean;
}) {
  return (
    <li
      data-testid={testIds.nextStep}
      data-testkey={props.step}
      className="flex gap-2.5 text-[15px] leading-[22px]"
    >
      <span
        aria-hidden="true"
        className={cn(
          "flex size-[22px] shrink-0 items-center justify-center rounded-full text-xs font-bold",
          props.done
            ? "bg-funds-ok text-actor-on"
            : props.step === "kickoff"
              ? "border-2 border-funds-ok text-funds-ok"
              : "border-2 border-muted-foreground text-foreground/80",
        )}
      >
        {props.mark}
      </span>
      <span>
        <strong>{props.label}</strong> {props.text}
      </span>
    </li>
  );
}

function EndActions({ onOpen, children }: { onOpen: OpenNext; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap gap-2.5">
      <Button
        type="button"
        data-testid={testIds.browsePublicButton}
        onClick={() => onOpen("public", { testId: testIds.browsePublicButton })}
        className={PRIMARY}
      >
        See other public projects
      </Button>
      {children}
      <Button
        type="button"
        variant="outline"
        data-testid={testIds.helpOpen}
        onClick={() => onOpen("help", { testId: testIds.helpOpen })}
        className={SECONDARY}
      >
        Contact the ai4good team
      </Button>
    </div>
  );
}

function StoppedPanel(props: {
  invitation: Invitation;
  saving: boolean;
  onDecline: () => void;
  onOpen: OpenNext;
}) {
  return (
    <section
      data-testid={testIds.invitationStopped}
      role="status"
      className={cn(PANEL, "border-border bg-muted/60")}
    >
      <h2 className={PANEL_TITLE}>This project is not going ahead</h2>
      <p className={cn(PANEL_TEXT, "text-foreground/80")}>
        You can no longer accept this invitation. It is not because of you. You do not have to do
        anything: the invitation ends by itself on {formatDate(props.invitation.answerBy)}. You can
        decline it now if you want it closed. ai4good can still invite you to other projects.
      </p>
      <EndActions onOpen={props.onOpen}>
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.consentDeclineButton}
          disabled={props.saving}
          onClick={props.onDecline}
          className={SECONDARY}
        >
          Decline
        </Button>
      </EndActions>
    </section>
  );
}

function DeclinedPanel({
  invitation,
  match,
  onOpen,
}: {
  invitation: Invitation;
  match: Extract<MatchState, { kind: "declined" }>;
  onOpen: OpenNext;
}) {
  const ngo = invitation.ngoShortName;
  return (
    <section
      data-testid={testIds.invitationDeclined}
      role="status"
      className={cn(PANEL, "border-border bg-muted/60")}
    >
      <h2 className={PANEL_TITLE}>You declined this project</h2>
      <p className={cn(PANEL_TEXT, "text-foreground/80")}>
        Your reason:{" "}
        <span data-testid={testIds.declinedReason} className="font-semibold text-foreground">
          {REASON_LABEL[match.reason]}
        </span>
        .
      </p>
      {match.note ? (
        <p data-testid={testIds.declinedNote} className={cn(PANEL_TEXT, "text-foreground/80")}>
          Your note: “{match.note}”
        </p>
      ) : null}
      <p className={cn(PANEL_TEXT, "text-foreground/80")}>
        {match.note
          ? `Only the ai4good team sees your reason and note; the ${ngo} never does.`
          : `Only the ai4good team sees your reason; the ${ngo} never does.`}{" "}
        {invitation.projectStopped
          ? "This project is not going ahead."
          : "The team will offer the project to someone else."}{" "}
        Thank you for answering.
      </p>
      <EndActions onOpen={onOpen} />
    </section>
  );
}

function ExpiredPanel({ invitation, onOpen }: { invitation: Invitation; onOpen: OpenNext }) {
  return (
    <section
      data-testid={testIds.invitationExpired}
      role="status"
      className={cn(PANEL, "border-actor-ngo-line bg-actor-ngo-soft text-funds-warn")}
    >
      <h2 className={PANEL_TITLE}>This invitation has ended</h2>
      <p className={PANEL_TEXT}>
        You did not answer by {formatDate(invitation.answerBy)}, so the invitation ended
        {invitation.projectStopped
          ? ". This project is not going ahead."
          : ", and the ai4good team may match the project with another volunteer."}{" "}
        The brief is no longer shown to you. Missing the date does not count against you. You can
        mark interest in other projects, and the ai4good team reads every one. If you were away and
        still want this kind of project, tell the team.
      </p>
      <EndActions onOpen={onOpen} />
    </section>
  );
}

function Brief({
  invitation,
  match,
  terms,
}: {
  invitation: Invitation;
  match: Extract<MatchState, { kind: "invited" | "started" }>;
  terms: ReactNode;
}) {
  const ngo = invitation.ngoShortName;
  const count = fileCountText(invitation.fileCount);
  return (
    <section
      data-testid={testIds.brief}
      aria-labelledby="brief-title"
      className="flex min-w-0 flex-col gap-3.5"
    >
      <div className="flex flex-col gap-0.5">
        <h2 id="brief-title" className="text-xl font-bold leading-7">
          The brief
        </h2>
        <span className="text-sm leading-5 text-muted-foreground">
          Written by the {ngo} with the ai4good AI and confirmed by them on{" "}
          {formatDate(invitation.brief.confirmedOn)}.
        </span>
      </div>
      {invitation.brief.sections.map((section) => (
        <div
          key={section.key}
          data-testid={testIds.briefSection}
          data-testkey={section.key}
          className={cn(CARD, "flex flex-col gap-1 p-3.5")}
        >
          <h3 className="text-[15px] font-bold leading-[22px] text-funds-ok">{section.heading}</h3>
          <p className="text-[15px] leading-[23px]">{section.text}</p>
        </div>
      ))}
      {invitation.brief.openQuestions.map((question) => (
        <div
          key={question.key}
          data-testid={testIds.briefOpenQuestion}
          data-testkey={question.key}
          className="flex flex-col gap-1 rounded-xl border border-actor-ngo-line bg-actor-ngo-soft p-3.5"
        >
          <span className="self-start rounded-full bg-actor-ngo-line px-2 py-0.5 text-[13px] font-semibold leading-[18px] text-funds-warn">
            Still to decide · {question.importance} importance
          </span>
          <h3 className="text-[15px] font-bold leading-[22px]">{question.question}</h3>
          <p className="text-[15px] leading-[23px] text-foreground/80">{question.why}</p>
        </div>
      ))}
      {match.kind === "invited" ? (
        <div
          data-testid={testIds.briefFilesLocked}
          className="flex gap-2.5 rounded-xl border border-dashed border-muted-foreground bg-muted/60 p-3.5"
        >
          <LockKeyhole
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-muted-foreground"
          />
          <span className="text-[15px] leading-[22px] text-foreground/80">
            After you accept, you see the coordinator's name. Once the project starts, you also see{" "}
            <strong className="text-foreground">{count}</strong> from the {ngo} and the project
            messages on the project page. The project starts as soon as you accept.
          </span>
        </div>
      ) : null}
      {terms}
    </section>
  );
}

function Files({
  files,
  ngo,
  onOpen,
}: {
  files: readonly ReferenceFile[];
  ngo: string;
  onOpen: OpenNext;
}) {
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-xl font-bold leading-7">Reference files</h2>
      <ul data-testid={testIds.referenceFileList} className="flex flex-col gap-2">
        {files.map((file) => (
          <li
            key={file.id}
            data-testid={testIds.referenceFileItem}
            data-testkey={file.id}
            className="flex flex-wrap items-center gap-2.5 rounded-[10px] border border-border px-3 py-2.5"
          >
            <span className="min-w-0 flex-[1_1_180px] text-[15px] leading-[22px]">
              <strong>{file.name}</strong>
              <br />
              <span className="text-muted-foreground">{file.meta}</span>
            </span>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.referenceFileDownload}
              aria-label={`Open ${file.name}`}
              onClick={() =>
                onOpen("file", { testId: testIds.referenceFileDownload, key: file.id }, file.name)
              }
              className={cn(SECONDARY, "h-11 px-3.5 text-[15px]")}
            >
              Open
            </Button>
          </li>
        ))}
      </ul>
      <span className="text-sm leading-5 text-muted-foreground">
        The {ngo} was asked to upload sample or redacted data only. Keep what you see confidential.
      </span>
    </div>
  );
}

function Facts({ invitation }: { invitation: Invitation }) {
  const { facts } = invitation;
  return (
    <section aria-labelledby="facts-title" className={cn(CARD, "flex flex-col gap-2.5 p-4")}>
      <h2 id="facts-title" className="text-base font-bold leading-6">
        About the project
      </h2>
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-sm leading-5">
        <dt className="text-muted-foreground">Size</dt>
        <dd data-testid={testIds.projectTier}>{facts.tier}</dd>
        <dt className="text-muted-foreground">Skills</dt>
        <dd data-testid={testIds.projectSkills}>{facts.skills.join(", ")}</dd>
        <dt className="text-muted-foreground">Cause</dt>
        <dd data-testid={testIds.projectCauses}>{facts.causes.join(", ")}</dd>
        <dt className="text-muted-foreground">Data</dt>
        <dd data-testid={testIds.projectDataTier}>{facts.dataTier}</dd>
      </dl>
    </section>
  );
}

function IfYouAccept({ ngo }: { ngo: string }) {
  return (
    <section aria-labelledby="means-title" className={cn(CARD, "flex flex-col gap-2 p-4")}>
      <h2 id="means-title" className="text-base font-bold leading-6">
        If you accept
      </h2>
      <ul className="flex list-disc flex-col gap-1.5 pl-[18px] text-sm leading-5">
        <li>
          You build the first version with the AI tools ai4good gives you, starting with the
          requirements, written with the {ngo}.
        </li>
        <li>
          You work at your own pace. There is no deadline, and nobody can hold you to a delivery
          date.
        </li>
        <li>All code is public and open source (MIT license: anyone may reuse it).</li>
        <li>You pay nothing: the AI costs are covered before the project starts.</li>
      </ul>
    </section>
  );
}

export function InvitationView(props: ViewProps) {
  const { invitation, match, phone, onOpen } = props;
  const stopped = match.kind === "invited" && invitation.projectStopped;
  return (
    <>
      <div className="flex flex-col gap-1.5">
        <span
          data-testid={testIds.invitationStatus}
          className={cn(
            "self-start rounded-full border px-2.5 py-1 text-[13px] font-semibold leading-[18px]",
            CHIP[stopped ? "declined" : match.kind],
          )}
        >
          {statusChip(match, invitation.projectStopped)}
        </span>
        <h1
          data-testid={testIds.projectTitle}
          tabIndex={-1}
          className={cn(
            "font-bold",
            phone ? "text-2xl leading-8" : "text-[30px] leading-[38px]",
            HEADING_FOCUS,
          )}
        >
          {invitation.projectTitle}
        </h1>
        <p className="text-[15px] leading-[22px] text-foreground/80">
          <span data-testid={testIds.ngoName} className="font-semibold text-foreground">
            {invitation.ngoName}
          </span>
          {invitation.ngoPlace === "" ? null : ` · ${invitation.ngoPlace}`}
          {invitation.ngoVetted ? (
            <>
              {" · "}
              <span className="font-semibold text-funds-ok">Vetted by ai4good</span>
            </>
          ) : null}
        </p>
      </div>
      {match.kind === "invited" && !stopped ? (
        <p data-testid={testIds.invitationIntro} className="text-base leading-6">
          The ai4good team invites you to build this project.{" "}
          {invitation.interestOn === null
            ? null
            : `You marked interest on ${formatDate(invitation.interestOn)}. `}
          Read the brief, then accept or decline{" "}
          <span data-testid={testIds.invitationAnswerBy} className="font-semibold">
            by {formatDate(invitation.answerBy)}
          </span>
          . Until you accept, nothing is shared with you beyond this page.
        </p>
      ) : null}
      {match.kind === "invited" && !stopped ? (
        <p data-testid={testIds.invitationCutoff} className="text-base leading-6">
          {cutoffLine(invitation.answerBy)}
        </p>
      ) : null}
      {match.kind === "started" ? (
        <ConsentPanel invitation={invitation} match={match} onOpen={onOpen} />
      ) : null}
      {stopped ? (
        <StoppedPanel
          invitation={invitation}
          saving={props.saving}
          onDecline={props.onDecline}
          onOpen={onOpen}
        />
      ) : null}
      {match.kind === "declined" ? (
        <DeclinedPanel invitation={invitation} match={match} onOpen={onOpen} />
      ) : null}
      {match.kind === "expired" ? <ExpiredPanel invitation={invitation} onOpen={onOpen} /> : null}
      {(match.kind === "invited" && !stopped) || match.kind === "started" ? (
        <div
          className={
            phone ? "flex flex-col gap-4" : "grid grid-cols-[minmax(0,1fr)_340px] items-start gap-7"
          }
        >
          <div className="flex min-w-0 flex-col gap-4">
            {match.kind === "started" ? (
              <Files files={match.files} ngo={invitation.ngoShortName} onOpen={onOpen} />
            ) : null}
            <Brief
              invitation={invitation}
              match={match}
              terms={
                match.kind === "invited" && phone ? (
                  <ReadTermsButton saving={props.saving} onReadTerms={props.onReadTerms} />
                ) : null
              }
            />
          </div>
          <aside className={cn("flex flex-col gap-3.5", !phone && "sticky top-4")}>
            {match.kind === "invited" && !phone ? (
              <ConsentActions
                layout="desktop"
                invitation={invitation}
                standing={match.terms}
                saving={props.saving}
                acceptSaving={props.acceptSaving}
                onAccept={props.onAccept}
                onDecline={props.onDecline}
                onReadTerms={props.onReadTerms}
              />
            ) : null}
            <Facts invitation={invitation} />
            {match.kind === "invited" ? <IfYouAccept ngo={invitation.ngoShortName} /> : null}
          </aside>
        </div>
      ) : null}
    </>
  );
}
