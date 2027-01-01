import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { DesktopBack } from "./DesktopBack";
import { Count, PersonalHint } from "./IntakeForm";
import {
  describedBy,
  DESCRIPTION_MAX,
  EDIT_DECLINED,
  errorSummary,
  fieldCheck,
  formProblems,
  hasProblems,
  publicPlace,
  reviewNotice,
  textLength,
  TITLE_MAX,
  URGENCIES,
} from "./model";
import { testIds } from "./testids";
import {
  actionRow,
  BUTTON,
  ERROR,
  HEADING,
  LEAD,
  MAIN,
  OUTLINE,
  PRIMARY,
  SMALL,
  type ViewProps,
} from "./ui";

const FIELD =
  "rounded-[10px] border-muted-foreground bg-background px-3.5 py-3 text-base leading-6 shadow-none md:text-base";

export function CardEdit({ state, actions, phone }: ViewProps) {
  const project = state.projects.find((item) => item.id === state.current);
  const text = state.cardText;
  const setText = actions.cardText;
  const [tried, setTried] = useState(false);
  const [busy, setBusy] = useState(false);
  const [refusal, setRefusal] = useState("");
  const [confirming, setConfirming] = useState(false);
  const deleteButton = useRef<HTMLButtonElement>(null);
  const keep = useCallback(() => {
    setConfirming(false);
    requestAnimationFrame(() => deleteButton.current?.focus());
  }, []);

  useEffect(() => {
    if (!confirming) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && !busy) keep();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [confirming, keep, busy]);

  if (!project) return null;
  const declined = project.decline !== null;
  const place = publicPlace(project);
  const problems = formProblems(text);
  const notice = reviewNotice(fieldCheck(text.title), fieldCheck(text.description));
  const blocked = notice?.kind === "block";
  const titleError = tried && Boolean(problems.title);
  const descriptionError = tried && Boolean(problems.description);

  const save = async () => {
    if (busy) return;
    if (hasProblems(problems) || !text.urgency) {
      setTried(true);
      return;
    }
    if (blocked) return;
    setBusy(true);
    const result = await actions.saveCard(project.id, {
      title: text.title.trim(),
      description: text.description.trim(),
      ...(declined || text.urgency === project.urgency ? {} : { urgency: text.urgency }),
    });
    if (!result.ok) {
      setRefusal(result.refusal.message);
      setBusy(false);
    }
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    const result = await actions.deleteProject(project.id);
    if (!result.ok) {
      setRefusal(result.refusal.message);
      setBusy(false);
      setConfirming(false);
    }
  };

  return (
    <div className={MAIN}>
      <div className="flex flex-col gap-1.5">
        {phone ? null : <DesktopBack onBack={actions.back} disabled={busy} />}
        <h2 tabIndex={-1} className={HEADING}>
          {declined ? EDIT_DECLINED : "Edit the public card"}
        </h2>
        <p className={LEAD}>
          {declined
            ? "This request is not on the public list any more. Its title and description are still on its public project page. Changes show there as soon as you save."
            : "Changes show on the ai4good project list as soon as you save. The planning chat stays as it is."}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="intake-title" className="text-base font-semibold">
          Project title
        </label>
        <span id="title-hint" className={SMALL}>
          Up to 80 characters.
        </span>
        <Input
          id="intake-title"
          data-testid={testIds.projectTitleInput}
          type="text"
          aria-describedby={describedBy("title", titleError, text.title)}
          aria-invalid={titleError || fieldCheck(text.title).contacts.length > 0}
          value={text.title}
          readOnly={busy}
          onChange={(event) => setText({ ...text, title: event.target.value })}
          className={cn(FIELD, "h-12", titleError && "border-2 border-destructive")}
        />
        <PersonalHint field="title" text={text.title} />
        <div className="flex gap-2">
          {titleError ? (
            <span id="title-error" data-testid={testIds.titleError} className={cn(ERROR, "flex-1")}>
              {problems.title}
            </span>
          ) : null}
          <Count testId={testIds.titleCount} count={textLength(text.title)} max={TITLE_MAX} />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="intake-description" className="text-base font-semibold">
          What is the problem?
        </label>
        <span id="description-hint" className={SMALL}>
          Up to 2,000 characters.
        </span>
        <Textarea
          id="intake-description"
          data-testid={testIds.problemDescriptionInput}
          rows={5}
          aria-describedby={describedBy("description", descriptionError, text.description)}
          aria-invalid={descriptionError || fieldCheck(text.description).contacts.length > 0}
          value={text.description}
          readOnly={busy}
          onChange={(event) => setText({ ...text, description: event.target.value })}
          className={cn(
            FIELD,
            "field-sizing-content max-h-[40dvh] min-h-[132px] resize-y",
            descriptionError && "border-2 border-destructive",
          )}
        />
        <PersonalHint field="description" text={text.description} />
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
            count={textLength(text.description)}
            max={DESCRIPTION_MAX}
          />
        </div>
      </div>

      {declined ? null : (
        <fieldset
          data-testid={testIds.urgencyOptionList}
          className="m-0 flex flex-col gap-2 border-0 p-0"
        >
          <legend id="urgency-legend" className="mb-1 p-0 text-base font-semibold">
            How urgent is it?
          </legend>
          <RadioGroup
            value={text.urgency ?? ""}
            disabled={busy}
            onValueChange={(value) => {
              const picked = URGENCIES.find((item) => item.key === value);
              if (picked) setText({ ...text, urgency: picked.key });
            }}
            aria-labelledby="urgency-legend"
            className={phone ? "flex flex-col gap-2" : "grid grid-cols-3 gap-2.5"}
          >
            {URGENCIES.map((item) => (
              <label
                key={item.key}
                data-testid={testIds.urgencyOption}
                data-testkey={item.key}
                className={cn(
                  "flex min-h-11 cursor-pointer items-start gap-3 rounded-xl border bg-background px-3.5 py-3 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring",
                  text.urgency === item.key
                    ? "border-2 border-foreground"
                    : "border-muted-foreground",
                )}
              >
                <RadioGroupItem value={item.key} className="mt-0.5 size-5 shrink-0" />
                <span className="flex flex-col gap-0.5">
                  <span className="text-[15px] font-semibold">{item.label}</span>
                  <span className={SMALL}>{item.sub}</span>
                </span>
              </label>
            ))}
          </RadioGroup>
        </fieldset>
      )}

      <div className="flex flex-col gap-2">
        {tried && hasProblems(problems) ? (
          <span role="alert" className="text-[15px] leading-[22px] font-semibold text-destructive">
            {errorSummary(problems, "Before you save")}
          </span>
        ) : null}
        {notice?.kind === "block" ? (
          <span role="alert" className="text-[15px] leading-[22px] font-semibold text-destructive">
            Remove {notice.what} before you save.
          </span>
        ) : null}
        {refusal ? (
          <span data-testid={testIds.cardEditError} role="alert" className={ERROR}>
            {refusal}
          </span>
        ) : null}
        <div className={actionRow(phone)}>
          <Button
            type="button"
            data-testid={testIds.cardEditSave}
            onClick={() => void save()}
            disabled={busy || blocked}
            aria-busy={busy}
            className={PRIMARY}
          >
            {declined ? "Save the changes" : "Save the public card"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={actions.back}
            disabled={busy}
            className={cn(BUTTON, OUTLINE)}
          >
            Cancel
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-2.5 border-t border-border pt-5">
        <span className="text-base font-semibold">Delete this project</span>
        <span className={SMALL}>
          This removes the {place} and the planning chat. It cannot be undone.
        </span>
        {confirming ? (
          <div
            data-testid={testIds.projectDeleteConfirm}
            role="alertdialog"
            aria-label="Delete the project?"
            className="flex flex-col gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3"
          >
            <span className="text-[15px] leading-[22px] text-red-900 wrap-anywhere">
              Delete “{project.title}”? The {place} and the planning chat are deleted. This cannot
              be undone.
            </span>
            <div className={actionRow(phone)}>
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.projectDeleteNo}
                onClick={keep}
                disabled={busy}
                autoFocus
                className={cn(BUTTON, OUTLINE)}
              >
                Keep the project
              </Button>
              <Button
                type="button"
                variant="destructive"
                data-testid={testIds.projectDeleteYes}
                onClick={() => void remove()}
                disabled={busy}
                className={BUTTON}
              >
                Delete the project
              </Button>
            </div>
          </div>
        ) : (
          <Button
            type="button"
            variant="outline"
            ref={deleteButton}
            data-testid={testIds.projectDelete}
            onClick={() => setConfirming(true)}
            disabled={busy}
            className={cn(
              BUTTON,
              "self-start border-red-700 bg-background text-red-900 shadow-none",
            )}
          >
            Delete the project
          </Button>
        )}
      </div>
    </div>
  );
}
