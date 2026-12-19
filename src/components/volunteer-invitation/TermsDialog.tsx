import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import { DialogFrame } from "./DialogFrame";
import { formatDate, type Terms, type TermsStanding } from "./model";
import { testIds } from "./testids";
import { ANSWER_NOT_SAVED, ERROR, PRIMARY, SECONDARY } from "./ui";

export type TermsDialogProps = {
  phone: boolean;
  container: HTMLElement | null;
  mode: "accept" | "read";
  terms: Terms;
  standing: TermsStanding;
  ticked: boolean;
  tried: boolean;
  failed: boolean;
  saving: boolean;
  onTick: (ticked: boolean) => void;
  onSubmit: () => void;
  onClose: () => void;
};

function subtitle(mode: "accept" | "read", standing: TermsStanding): string | null {
  if (mode === "read") return null;
  return standing.kind === "outdated"
    ? "They changed since you agreed"
    : "Before your first project";
}

function lead(mode: "accept" | "read", standing: TermsStanding): string {
  if (mode === "read")
    return standing.kind === "current"
      ? `You agreed to these terms on ${formatDate(standing.agreedOn)}. They apply to every project you take.`
      : "You agree to these terms when you accept the project. They apply to every project you take.";
  return standing.kind === "outdated"
    ? "Read the change and agree again to accept this project."
    : "You agree to these terms once, before you see any project details beyond the brief. They apply to every project you take.";
}

export function TermsDialog(props: TermsDialogProps) {
  const { terms, standing, phone } = props;
  const error = props.tried && !props.ticked;
  const changed = standing.kind === "outdated" ? standing.changedPointIds : [];
  const footer = cn(
    "flex flex-col gap-2.5",
    phone &&
      "sticky bottom-[-18px] -mb-[18px] border-t border-border bg-background pb-[18px] pt-2.5",
  );
  return (
    <DialogFrame
      testId={testIds.termsDialog}
      described
      phone={phone}
      container={props.container}
      locked={props.saving}
      initialFocus={null}
      onClose={props.onClose}
    >
      <DialogTitle className="flex flex-col text-xl font-bold leading-7 tracking-normal">
        Volunteer terms
        {subtitle(props.mode, standing) ? (
          <span className="text-[15px] font-semibold leading-[22px] text-muted-foreground">
            {subtitle(props.mode, standing)}
          </span>
        ) : null}
      </DialogTitle>
      <DialogDescription className="text-[15px] leading-[22px] text-foreground/80">
        {lead(props.mode, standing)}
      </DialogDescription>
      {standing.kind === "outdated" ? (
        <p
          data-testid={testIds.termsChangedNote}
          className="rounded-[10px] border border-actor-ngo-line bg-actor-ngo-soft px-3 py-2.5 text-[15px] leading-[22px] text-funds-warn"
        >
          <strong>
            What changed in version {terms.version} ({formatDate(terms.date)}) since you agreed on{" "}
            {formatDate(standing.agreedOn)}:
          </strong>{" "}
          {standing.change}
        </p>
      ) : null}
      <ol
        data-testid={testIds.termsPoints}
        className="flex list-decimal flex-col gap-2 pl-[22px] text-[15px] leading-[22px]"
      >
        {terms.points.map((point) => (
          <li key={point.id} data-testid={testIds.termsPoint} data-testkey={point.id}>
            {changed.includes(point.id) ? (
              <span className="mr-1.5 inline-block rounded-md bg-actor-ngo-line px-1.5 text-xs font-bold leading-[18px] text-funds-warn">
                Changed
              </span>
            ) : null}
            {point.text}
          </li>
        ))}
      </ol>
      <span className="text-sm leading-5 text-muted-foreground">
        Volunteer terms, version {terms.version}, {formatDate(terms.date)}. You agree once; we ask
        again only if these terms change.
      </span>
      {props.mode === "read" ? (
        <div className={footer}>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.termsCloseButton}
            onClick={props.onClose}
            className={cn(SECONDARY, "self-start")}
          >
            Close
          </Button>
        </div>
      ) : (
        <div className={footer}>
          <label
            data-testid={testIds.termsAgree}
            className={cn(
              "flex min-h-11 cursor-pointer items-start gap-2.5 rounded-[10px] p-3 has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-actor-dev",
              error ? "border-2 border-destructive" : "border border-muted-foreground",
            )}
          >
            <Checkbox
              data-testid={testIds.termsAgreeCheckbox}
              checked={props.ticked}
              onCheckedChange={(checked) => props.onTick(checked === true)}
              disabled={props.saving}
              aria-describedby={error ? testIds.termsError : undefined}
              className="mt-px size-[22px] rounded-[5px] border-muted-foreground focus-visible:ring-0 data-[state=checked]:border-funds-ok data-[state=checked]:bg-funds-ok"
            />
            <span className="text-[15px] leading-[22px]">
              I have read the volunteer terms and I agree to them.
            </span>
          </label>
          {error ? (
            <span
              id={testIds.termsError}
              data-testid={testIds.termsError}
              role="alert"
              className={ERROR}
            >
              Tick the box to agree before you accept.
            </span>
          ) : null}
          {props.failed ? (
            <span data-testid={testIds.answerError} role="alert" className={ERROR}>
              {ANSWER_NOT_SAVED}
            </span>
          ) : null}
          <div className={cn("flex gap-2.5", phone ? "flex-col" : "flex-wrap")}>
            <Button
              type="button"
              data-testid={testIds.termsSubmitButton}
              disabled={props.saving}
              onClick={props.onSubmit}
              className={cn(PRIMARY, "font-bold")}
            >
              {props.saving ? "Accepting…" : "Agree and accept"}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.termsCancelButton}
              disabled={props.saving}
              onClick={props.onClose}
              className={SECONDARY}
            >
              Not now
            </Button>
          </div>
        </div>
      )}
    </DialogFrame>
  );
}
