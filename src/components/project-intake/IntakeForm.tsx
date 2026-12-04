import { Check, ChevronRight } from "lucide-react";
import { useState, type FocusEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DesktopBack } from "./DesktopBack";
import {
  describedBy,
  DESCRIPTION_MAX,
  errorSummary,
  fieldCheck,
  fieldHint,
  formatCount,
  formProblems,
  hasProblems,
  textLength,
  TITLE_MAX,
  URGENCIES,
  type Field,
} from "./model";
import { testIds } from "./testids";
import {
  BLOCK_BOX,
  ERROR,
  HEADING,
  LEAD,
  MAIN,
  PRIMARY,
  SMALL,
  WARN_BOX,
  type ViewProps,
} from "./ui";

const PRIVATE_TEXT =
  "Your account name and email, the planning chat, and any files you share in it. Only your organisation's admins and the ai4good team can see them. The brief from the chat becomes public only if you choose to publish it at the end.";

const LEAVE_OUT_TEXT =
  'When you post, anyone can read them on the ai4good project list, with your organisation\'s name. Leave out names, contact details, addresses and health details of the people you help. Write "a family of four", not their name.';

const NEXT_STEPS = [
  "You preview the public card and post it.",
  "The planning chat with our AI asks the details and writes a brief with you. It is free.",
  "You choose whether to publish the brief. Once it is published, volunteers can offer to help.",
];

function Fold({
  testId,
  summary,
  children,
}: {
  testId: string;
  summary: string;
  children: ReactNode;
}) {
  return (
    <details data-testid={testId} className="group text-sm leading-5">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-semibold [&::-webkit-details-marker]:hidden">
        <ChevronRight
          aria-hidden="true"
          className="size-4 transition-transform group-open:rotate-90"
        />
        {summary}
      </summary>
      <div className="pt-0.5">{children}</div>
    </details>
  );
}

function revealOnKeyboard(event: FocusEvent<HTMLElement>, container: string) {
  if (event.target.matches(":focus-visible"))
    event.target.closest(container)?.scrollIntoView({ block: "nearest" });
}

export function PersonalHint({ field, text }: { field: Field; text: string }) {
  const hint = fieldHint(field, fieldCheck(text));
  if (!hint) return null;
  return (
    <div
      id={`${field}-personal`}
      data-testid={testIds.personalDetailHint}
      data-testkey={field}
      role="status"
      className={cn(
        "rounded-[10px] border px-3 py-2 text-sm leading-5 wrap-anywhere",
        hint.tone === "block" ? BLOCK_BOX : WARN_BOX,
      )}
    >
      {hint.text}
    </div>
  );
}

export function Count({
  testId,
  count,
  max,
  saved = false,
}: {
  testId: string;
  count: number;
  max: number;
  saved?: boolean;
}) {
  return (
    <span className="ml-auto flex items-center gap-2">
      {saved ? (
        <span
          data-testid={testIds.fieldSaved}
          className="flex items-center gap-1 text-[13px] font-semibold text-green-800"
        >
          Saved <Check aria-hidden="true" className="size-3.5" />
        </span>
      ) : null}
      <span
        data-testid={testId}
        className={cn(
          "text-[13px]",
          count > max ? "font-bold text-destructive" : "text-muted-foreground",
        )}
      >
        {formatCount(count)} / {formatCount(max)}
      </span>
    </span>
  );
}

export function IntakeForm({ state, actions, phone }: ViewProps) {
  const { draft } = state;
  const [lastField, setLastField] = useState<Field | null>(null);
  const savedBy = (field: Field) => lastField === field && state.hasDraft && state.save === "saved";
  const problems = formProblems(draft);
  const titleError = state.tried && Boolean(problems.title);
  const descriptionError = state.tried && Boolean(problems.description);
  const urgencyError = state.tried && Boolean(problems.urgency);
  const fieldClass = (error: boolean) =>
    cn(
      "rounded-[10px] border-muted-foreground bg-background px-3.5 py-3 text-base leading-6 shadow-none md:text-base",
      error && "border-2 border-destructive",
    );
  const saveText = !state.hasDraft
    ? "Saves automatically as you type"
    : state.save === "saving"
      ? "Saving…"
      : "Draft saved · private to your admins";

  return (
    <>
      <div className={MAIN}>
        <div className="flex flex-col gap-1.5">
          {phone ? null : <DesktopBack onBack={actions.back} disabled={state.posting} />}
          <h2 tabIndex={-1} className={HEADING}>
            Tell us what you need
          </h2>
          <p className={LEAD}>
            Plain words are fine. After this, a short private planning chat with our AI asks for the
            details.
          </p>
          {phone ? (
            <Fold testId={testIds.intakeNextSteps} summary="What happens next?">
              <ol className="m-0 flex list-decimal flex-col gap-1.5 pl-5 text-foreground/80">
                {NEXT_STEPS.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </Fold>
          ) : null}
          <p
            data-testid={testIds.draftSaveState}
            role="status"
            className="m-0 flex items-center gap-1.5 text-sm leading-5 text-foreground/80"
          >
            {state.hasDraft && state.save !== "saving" ? (
              <Check aria-hidden="true" className="size-4" />
            ) : null}
            {saveText}
          </p>
        </div>

        <div
          data-testid={testIds.intakePublicNotice}
          role="note"
          className={cn(
            "flex flex-col rounded-xl border px-3.5",
            phone ? "gap-0 py-2" : "gap-2 py-3",
            WARN_BOX,
          )}
        >
          <span className="text-[15px] leading-[22px] font-bold">
            {phone
              ? "Title, description and urgency will be public."
              : "The title, description and urgency will be public"}
          </span>
          {phone ? (
            <>
              <Fold testId={testIds.intakeLeaveOut} summary="What to leave out">
                {LEAVE_OUT_TEXT}
              </Fold>
              <Fold testId={testIds.intakePrivateDetails} summary="What stays private?">
                {PRIVATE_TEXT}
              </Fold>
            </>
          ) : (
            <span className="text-sm leading-5">{LEAVE_OUT_TEXT}</span>
          )}
        </div>

        <p className="m-0 text-sm text-foreground/80">All three questions are needed.</p>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="intake-title" className="text-base font-semibold">
            Project title
          </label>
          <span id="title-hint" className={SMALL}>
            A short name for what you need, for example "Volunteer scheduling". Up to 80 characters.
          </span>
          <Input
            id="intake-title"
            data-testid={testIds.projectTitleInput}
            type="text"
            required
            aria-required="true"
            aria-describedby={describedBy("title", titleError, draft.title)}
            aria-invalid={titleError || fieldCheck(draft.title).contacts.length > 0}
            value={draft.title}
            onChange={(event) => {
              setLastField("title");
              actions.title(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key !== "Enter") return;
              event.preventDefault();
              actions.review();
            }}
            className={cn(fieldClass(titleError), "h-12")}
          />
          <PersonalHint field="title" text={draft.title} />
          <div className="flex gap-2">
            {titleError ? (
              <span
                id="title-error"
                data-testid={testIds.titleError}
                className={cn(ERROR, "flex-1")}
              >
                {problems.title}
              </span>
            ) : null}
            <Count
              testId={testIds.titleCount}
              count={textLength(draft.title)}
              max={TITLE_MAX}
              saved={savedBy("title")}
            />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="intake-description" className="text-base font-semibold">
            What is the problem?
          </label>
          <span id="description-hint" className={SMALL}>
            Who has the problem, how often, and what you do about it today. Up to 2,000 characters.
          </span>
          <Textarea
            id="intake-description"
            data-testid={testIds.problemDescriptionInput}
            rows={5}
            required
            aria-required="true"
            aria-describedby={describedBy("description", descriptionError, draft.description)}
            aria-invalid={descriptionError || fieldCheck(draft.description).contacts.length > 0}
            value={draft.description}
            onChange={(event) => {
              setLastField("description");
              actions.description(event.target.value);
            }}
            className={cn(
              fieldClass(descriptionError),
              "field-sizing-content max-h-[40dvh] min-h-[132px] resize-y",
            )}
          />
          <PersonalHint field="description" text={draft.description} />
          <div className="flex gap-2">
            {descriptionError ? (
              <span
                id="description-error"
                data-testid={testIds.descriptionError}
                className={cn(ERROR, "flex-1")}
              >
                {problems.description}
              </span>
            ) : null}
            <Count
              testId={testIds.descriptionCount}
              count={textLength(draft.description)}
              max={DESCRIPTION_MAX}
              saved={savedBy("description")}
            />
          </div>
        </div>

        <fieldset
          data-testid={testIds.urgencyOptionList}
          aria-describedby={urgencyError ? "urgency-hint urgency-error" : "urgency-hint"}
          className="m-0 flex flex-col gap-2 border-0 p-0"
        >
          <legend id="urgency-legend" className="mb-1 p-0 text-base font-semibold">
            How urgent is it?
          </legend>
          <span id="urgency-hint" className={SMALL}>
            Your answer shows on the public card.
          </span>
          <RadioGroup
            value={draft.urgency ?? ""}
            onValueChange={(value) => {
              const picked = URGENCIES.find((item) => item.key === value);
              if (!picked) return;
              setLastField(null);
              actions.urgency(picked.key);
            }}
            onFocus={(event) => revealOnKeyboard(event, "fieldset")}
            aria-labelledby="urgency-legend"
            className={phone ? "flex flex-col gap-2" : "grid grid-cols-3 gap-2.5"}
          >
            {URGENCIES.map((item) => {
              const checked = draft.urgency === item.key;
              return (
                <label
                  key={item.key}
                  data-testid={testIds.urgencyOption}
                  data-testkey={item.key}
                  className={cn(
                    "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border bg-background px-3.5 py-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                    checked
                      ? "border-2 border-foreground"
                      : urgencyError
                        ? "border-2 border-destructive"
                        : "border-muted-foreground",
                  )}
                >
                  <RadioGroupItem value={item.key} className="mt-0.5 size-5 shrink-0" />
                  <span className="flex flex-col gap-0.5">
                    <span className="text-[15px] font-semibold">{item.label}</span>
                    <span className={SMALL}>{item.sub}</span>
                  </span>
                </label>
              );
            })}
          </RadioGroup>
          {urgencyError ? (
            <span id="urgency-error" data-testid={testIds.urgencyError} className={ERROR}>
              Choose how urgent it is.
            </span>
          ) : null}
        </fieldset>

        <p className="m-0 text-sm leading-5 text-muted-foreground">
          No files are needed here. If you share a sample later in the private planning chat, use a
          blank form or a spreadsheet with made-up entries.
        </p>

        <div className="flex flex-col gap-2">
          {state.tried && hasProblems(problems) ? (
            <span
              data-testid={testIds.intakeErrorSummary}
              role="alert"
              className="text-[15px] leading-[22px] font-semibold text-destructive"
            >
              {errorSummary(problems)}
            </span>
          ) : null}
          <Button
            type="button"
            data-testid={testIds.intakeReviewButton}
            onClick={actions.review}
            className={cn(PRIMARY, !phone && "self-start")}
          >
            Preview the public card
          </Button>
          <span className={SMALL}>
            Nothing is posted yet. You check the card on the next screen.
          </span>
        </div>
      </div>
      {phone ? null : (
        <aside className="sticky top-6 flex flex-[0_0_300px] flex-col gap-3">
          <div className="flex flex-col gap-2.5 rounded-[14px] border border-border bg-card p-4">
            <span className="text-[15px] font-semibold">What happens next</span>
            <ol className="m-0 flex list-decimal flex-col gap-2 pl-5 text-sm leading-5 text-foreground/80">
              {NEXT_STEPS.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <div
            data-testid={testIds.intakePrivateDetails}
            className="flex flex-col gap-2 rounded-[14px] border border-border bg-card p-4"
          >
            <span className="text-[15px] font-semibold">What stays private</span>
            <span className="text-sm leading-5 text-foreground/80">{PRIVATE_TEXT}</span>
          </div>
        </aside>
      )}
    </>
  );
}
