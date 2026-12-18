import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { DialogTitle } from "@/components/ui/dialog";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DialogFrame } from "./DialogFrame";
import {
  DECLINE_REASONS,
  declineProblems,
  NOTE_MAX,
  REASON_LABEL,
  textLength,
  type DeclineDraft,
  type DeclineReason,
} from "./model";
import { testIds } from "./testids";
import { ANSWER_NOT_SAVED, DANGER, ERROR, FOCUS, SECONDARY } from "./ui";

export type DeclineDialogProps = {
  phone: boolean;
  container: HTMLElement | null;
  ngoShortName: string;
  draft: DeclineDraft;
  kept: boolean;
  failed: boolean;
  saving: boolean;
  onReason: (reason: DeclineReason) => void;
  onNote: (note: string) => void;
  onClear: () => void;
  onSubmit: () => void;
  onClose: () => void;
};

export function DeclineDialog(props: DeclineDialogProps) {
  const { draft, saving } = props;
  const wasKept = useRef(props.kept);
  useEffect(() => {
    if (wasKept.current && !props.kept)
      document
        .querySelector<HTMLElement>(`[data-testid="${testIds.declineReason}"] [role="radio"]`)
        ?.focus();
    wasKept.current = props.kept;
  }, [props.kept]);
  const problems = declineProblems(draft);
  const reasonError = draft.tried ? problems.reason : null;
  const noteError = draft.tried ? problems.note : null;
  const noteDescribedBy = noteError
    ? `${testIds.declineNoteError} ${testIds.declineNoteCount}`
    : testIds.declineNoteCount;
  return (
    <DialogFrame
      testId={testIds.declineDialog}
      described={false}
      phone={props.phone}
      container={props.container}
      locked={saving}
      initialFocus={null}
      onClose={props.onClose}
    >
      <DialogTitle className="text-xl font-bold leading-7 tracking-normal">
        Decline this project?
      </DialogTitle>
      <p className="text-[15px] leading-[22px] text-foreground/80">
        The ai4good team uses your reason to match better. The {props.ngoShortName} never sees it.{" "}
        <strong className="text-foreground">You cannot undo a decline.</strong> You can still mark
        interest in other projects.
      </p>
      {props.kept ? (
        <p
          data-testid={testIds.declineDraftKept}
          className="flex flex-wrap items-center gap-x-2 text-[15px] leading-[22px] text-foreground/80"
        >
          We kept your draft from before.
          <Button
            type="button"
            variant="link"
            data-testid={testIds.declineDraftClear}
            disabled={saving}
            onClick={props.onClear}
            className={cn("min-h-11 px-1 text-[15px] font-semibold underline", FOCUS)}
          >
            Clear
          </Button>
        </p>
      ) : null}
      <div className="flex flex-col gap-2">
        <span id="decline-legend" className="mb-1.5 text-[15px] font-semibold">
          Why are you declining?
        </span>
        <RadioGroup
          aria-labelledby="decline-legend"
          aria-describedby={reasonError ? testIds.declineError : undefined}
          value={draft.reason ?? ""}
          onValueChange={(value) => props.onReason(value as DeclineReason)}
          disabled={saving}
          className="flex flex-col gap-2"
        >
          {DECLINE_REASONS.map((reason) => (
            <label
              key={reason}
              data-testid={testIds.declineReason}
              data-testkey={reason}
              className={cn(
                "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] px-3 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-actor-dev",
                reasonError
                  ? "border-2 border-destructive"
                  : draft.reason === reason
                    ? "border-2 border-funds-ok"
                    : "border border-border",
              )}
            >
              <RadioGroupItem
                value={reason}
                className="size-5 border-muted-foreground text-funds-ok focus-visible:ring-0 [&_svg]:size-3 [&_svg]:fill-funds-ok"
              />
              <span className="text-[15px] leading-[22px]">{REASON_LABEL[reason]}</span>
            </label>
          ))}
        </RadioGroup>
      </div>
      {reasonError ? (
        <span
          id={testIds.declineError}
          data-testid={testIds.declineError}
          role="alert"
          className={ERROR}
        >
          {reasonError}
        </span>
      ) : null}
      {noteError ? (
        <span
          id={testIds.declineNoteError}
          data-testid={testIds.declineNoteError}
          role="alert"
          className={ERROR}
        >
          {noteError}
        </span>
      ) : null}
      <label htmlFor={testIds.declineNote} className="text-[15px] font-semibold">
        {draft.reason === "other"
          ? 'Tell us in a few words (needed for "Something else")'
          : "Anything to add? (optional)"}
      </label>
      <Textarea
        id={testIds.declineNote}
        data-testid={testIds.declineNote}
        rows={3}
        value={draft.note}
        maxLength={textLength(draft.note) >= NOTE_MAX ? draft.note.length : undefined}
        disabled={saving}
        aria-describedby={noteDescribedBy}
        onChange={(event) => props.onNote(event.target.value)}
        className={cn(
          "min-h-[88px] resize-y rounded-[10px] border-muted-foreground px-3 py-2.5 text-base leading-[22px] md:text-base",
          FOCUS,
        )}
      />
      <span
        id={testIds.declineNoteCount}
        data-testid={testIds.declineNoteCount}
        className="text-[13px] leading-[18px] text-muted-foreground"
      >
        {textLength(draft.note)} of {NOTE_MAX} characters
      </span>
      {props.failed ? (
        <span data-testid={testIds.answerError} role="alert" className={ERROR}>
          {ANSWER_NOT_SAVED}
        </span>
      ) : null}
      <div className={cn("flex gap-2.5", props.phone ? "flex-col" : "flex-wrap")}>
        <Button
          type="button"
          data-testid={testIds.declineSubmitButton}
          disabled={saving}
          onClick={props.onSubmit}
          className={DANGER}
        >
          {saving ? "Declining…" : "Decline the project"}
        </Button>
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.declineCancelButton}
          disabled={saving}
          onClick={props.onClose}
          className={SECONDARY}
        >
          Keep the invitation
        </Button>
      </div>
    </DialogFrame>
  );
}
