import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { DesktopBack } from "./DesktopBack";
import { fieldCheck, reviewNotice, urgencyChip } from "./model";
import { testIds } from "./testids";
import {
  BLOCK_BOX,
  BUTTON,
  CHIP_INTAKE,
  ERROR,
  HEADING,
  LEAD,
  MAIN,
  OUTLINE,
  PRIMARY,
  SMALL,
  urgencyChipClass,
  WARN_BOX,
  type ViewProps,
} from "./ui";

export function CardPreview({ state, actions, phone }: ViewProps) {
  const { draft, posting } = state;
  const title = fieldCheck(draft.title);
  const description = fieldCheck(draft.description);
  const notice = reviewNotice(title, description);
  const blocked = notice?.kind === "block";
  const ackError = state.ackTried && !state.ack;

  return (
    <div className={MAIN}>
      <div className="flex flex-col gap-1.5">
        {phone ? null : <DesktopBack onBack={actions.back} disabled={posting} />}
        <h2 tabIndex={-1} className={HEADING}>
          Preview your public card
        </h2>
        <p className={LEAD}>
          Not posted yet. Check the card, then confirm below to post it. After you post, anyone can
          see it on the ai4good project list.
        </p>
      </div>
      {notice?.kind === "block" ? (
        <div
          data-testid={testIds.intakePersonalBlock}
          role="alert"
          className={cn("flex flex-col gap-1.5 rounded-xl border px-3.5 py-3", BLOCK_BOX)}
        >
          <span className="text-[15px] leading-[22px] font-bold">
            Remove {notice.what} before you post
          </span>
          <span className="text-sm leading-5">
            The {notice.where} {notice.verb} to hold {notice.what}. Contact details and addresses
            never go on a public card.
          </span>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.intakePersonalFix}
            onClick={() => actions.fix(title.contacts.length > 0 ? "title" : "description")}
            disabled={posting}
            className={cn(
              BUTTON,
              "self-start border-red-700 bg-background text-red-900 shadow-none",
            )}
          >
            Edit the {notice.where}
          </Button>
        </div>
      ) : null}
      {notice?.kind === "warn" ? (
        <div
          data-testid={testIds.intakePersonalWarning}
          role="status"
          className={cn(
            "flex flex-col gap-2 rounded-xl border px-3.5 py-3 text-sm leading-5",
            WARN_BOX,
          )}
        >
          <span className="wrap-anywhere">{notice.text}</span>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.intakeNameFix}
            onClick={() => actions.fix(title.name || title.health ? "title" : "description")}
            disabled={posting}
            className={cn(
              BUTTON,
              "self-start border-amber-700 bg-background text-amber-900 shadow-none",
            )}
          >
            Edit the {notice.where}
          </Button>
        </div>
      ) : null}
      {blocked ? null : (
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.intakeEditButton}
          onClick={actions.form}
          disabled={posting}
          className={cn(BUTTON, OUTLINE, "self-start")}
        >
          Edit project details
        </Button>
      )}
      <article
        data-testid={testIds.publicCardPreview}
        className="flex flex-col gap-2.5 rounded-[14px] border-2 border-dashed border-muted-foreground/60 bg-card p-4"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className={CHIP_INTAKE}>New request</span>
          {draft.urgency ? (
            <span className={urgencyChipClass(draft.urgency)}>{urgencyChip(draft.urgency)}</span>
          ) : null}
        </div>
        <h3 className="m-0 text-lg leading-6 font-bold wrap-anywhere">{draft.title.trim()}</h3>
        <span className="text-sm text-muted-foreground">
          {state.viewer?.orgName} · Posted on the day you post
        </span>
        <p className="m-0 text-[15px] leading-[22px] whitespace-pre-wrap text-foreground/80 wrap-anywhere">
          {draft.description.trim()}
        </p>
      </article>
      <span className={SMALL}>
        <b>New request</b> tells visitors your need is posted and the brief is being shaped.
      </span>
      <div className="flex flex-col gap-1 rounded-xl border border-border bg-card px-3.5 py-3 text-sm leading-5 text-foreground/80">
        <span>
          <b>Not on the card:</b> your account name and email, the planning chat and any files. Only
          your organisation's admins and the ai4good team see them.
        </span>
      </div>
      <label
        data-testid={testIds.intakeConfirmNoPersonal}
        className={cn(
          "flex min-h-12 items-start gap-3 rounded-xl p-3.5",
          blocked
            ? "cursor-not-allowed border border-dashed border-muted-foreground/60 bg-muted"
            : cn(
                "cursor-pointer border bg-card",
                ackError ? "border-2 border-destructive" : "border-muted-foreground",
              ),
        )}
      >
        <Checkbox
          checked={state.ack}
          disabled={posting || blocked}
          onCheckedChange={(checked) => actions.ack(checked === true)}
          onFocus={(event) => {
            if (event.target.matches(":focus-visible"))
              event.target.closest("label")?.scrollIntoView({ block: "nearest" });
          }}
          aria-describedby={ackError ? "ack-error" : undefined}
          className="size-6 rounded-[5px] [&_svg]:size-5"
        />
        <span
          className={cn(
            "text-[15px] leading-[22px]",
            blocked ? "text-foreground/80" : "text-foreground",
          )}
        >
          The title and description hold no names, contact details, health details or other personal
          details of the people we help.
        </span>
      </label>
      {ackError ? (
        <span
          id="ack-error"
          data-testid={testIds.intakeConfirmError}
          role="alert"
          className={ERROR}
        >
          Tick the box to confirm, then post.
        </span>
      ) : null}
      <div className={cn("flex flex-col gap-2.5", phone ? "items-stretch" : "items-start")}>
        <Button
          type="button"
          data-testid={testIds.intakeSubmitButton}
          onClick={() => void actions.post()}
          disabled={posting || blocked}
          aria-busy={posting}
          className={cn(PRIMARY, posting && "disabled:opacity-100")}
        >
          {posting ? "Posting…" : "Post and start the planning chat"}
        </Button>
      </div>
      <span className={SMALL}>Posting starts the planning chat. The chat is free.</span>
    </div>
  );
}
