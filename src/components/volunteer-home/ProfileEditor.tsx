import { ChevronLeft, X } from "lucide-react";
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  BIO_MAX,
  CAUSES,
  FIELD_NAME,
  figuresLine,
  HOURS_MAX,
  HOURS_MIN,
  skillKey,
  SKILL_MAX,
  validateDraft,
  type CauseId,
  type DraftField,
  type GitHubAccount,
  type GitHubFigures,
  type ProfileDraft,
} from "./model";
import type { FormState } from "./navigation";
import { NewTabLink } from "./ProjectCard";
import { testIds } from "./testids";
import { CARD, FIELD_ID, FOCUS, OUTLINE, SMALL_MAIN } from "./ui";

export type ProfileEditorProps = {
  form: FormState;
  phone: boolean;
  github: GitHubAccount;
  figures: GitHubFigures;
  onBack: () => void;
  onCancel: () => void;
  onSave: () => void;
  onDraft: (patch: Partial<ProfileDraft>) => void;
  onTyped: (text: string) => void;
  onAddSkill: () => void;
  onRemoveSkill: (skill: string) => void;
};

const INPUT = `h-11 rounded-[10px] border-muted-foreground bg-background px-3 text-base md:text-base aria-[invalid=true]:border-destructive ${FOCUS}`;
const HEADING = "text-[15px] font-bold";

export function ProfileEditor(props: ProfileEditorProps) {
  const { form, phone } = props;
  const { draft } = form;
  const saving = form.saving !== null;
  const problems = form.tried ? validateDraft(draft, form.typed) : [];
  const error = (field: DraftField) => problems.find((problem) => problem.field === field)?.message;
  const skillsError = error("skills");
  const hoursError = error("hours");

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!saving) props.onSave();
  }

  function toggleCause(id: CauseId) {
    props.onDraft({
      causes: draft.causes.includes(id)
        ? draft.causes.filter((cause) => cause !== id)
        : [...draft.causes, id],
    });
  }

  return (
    <main>
      {phone ? (
        <Button
          type="button"
          variant="ghost"
          data-testid={testIds.profileBack}
          onClick={props.onBack}
          className={cn("-mt-1 mb-2 h-11 gap-1 pl-1 pr-2.5 text-[15px] font-semibold", FOCUS)}
        >
          <ChevronLeft aria-hidden="true" className="size-[18px]" />
          Your work
        </Button>
      ) : null}
      <form
        data-testid={testIds.profileForm}
        noValidate
        onSubmit={submit}
        className={cn(
          CARD,
          "flex flex-col gap-5",
          phone ? "p-[18px]" : "mx-auto max-w-[640px] p-7",
        )}
      >
        <div className="flex flex-col gap-1">
          <h1
            tabIndex={-1}
            className={cn(
              "rounded font-bold",
              phone ? "text-2xl leading-[30px]" : "text-[28px] leading-[34px]",
              FOCUS,
            )}
          >
            Your profile
          </h1>
          <p className="text-[15px] leading-[22px] text-muted-foreground">
            ai4good uses this to match you with a project. Only ai4good sees it.
          </p>
        </div>
        {problems.length > 0 ? (
          <div
            data-testid={testIds.profileErrorSummary}
            tabIndex={-1}
            role="alert"
            className={cn(
              "flex flex-col gap-1 rounded-xl border border-destructive/40 bg-destructive/5 px-3.5 py-3 text-[15px] leading-[22px] text-destructive",
              FOCUS,
            )}
          >
            <span className="font-semibold">
              Fix {problems.length === 1 ? "1 problem" : `${problems.length} problems`} before you
              save:
            </span>
            {problems.map((problem) => (
              <button
                key={problem.field}
                type="button"
                data-testid={testIds.profileErrorLink}
                data-testkey={problem.field}
                onClick={() => document.getElementById(FIELD_ID[problem.field])?.focus()}
                className={cn("min-h-9 cursor-pointer self-start text-left underline", FOCUS)}
              >
                {FIELD_NAME[problem.field]}: {problem.message}
              </button>
            ))}
          </div>
        ) : null}
        <div className="flex flex-col gap-1 rounded-[10px] border border-border bg-muted/50 px-3.5 py-3">
          <span className="text-sm font-bold">
            From GitHub:{" "}
            <NewTabLink testId={testIds.profileFormGithub} href={props.github.url}>
              {props.github.login}
            </NewTabLink>
          </span>
          <span className="text-sm leading-5 text-foreground/80">{figuresLine(props.figures)}</span>
          <span className="text-[13px] leading-[18px] text-muted-foreground">
            We read these from your public GitHub profile. You change them on GitHub, not here.
          </span>
        </div>

        <fieldset disabled={saving} className="contents">
          <fieldset className="flex min-w-0 flex-col gap-2">
            <legend className={cn(HEADING, "mb-2")}>Skills</legend>
            <ul className="flex flex-wrap gap-1.5">
              {draft.skills.map((skill) => (
                <li
                  key={skill}
                  data-testid={testIds.profileFormSkill}
                  data-testkey={skillKey(skill)}
                  className="inline-flex max-w-full min-w-0 items-center gap-0.5 rounded-full border border-border bg-muted pl-3 pr-0.5 text-sm [overflow-wrap:anywhere]"
                >
                  {skill}
                  <button
                    type="button"
                    data-testid={testIds.profileFormSkillRemove}
                    data-testkey={skillKey(skill)}
                    aria-label={`Remove ${skill}`}
                    onClick={() => props.onRemoveSkill(skill)}
                    className={cn(
                      "flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-foreground/80",
                      FOCUS,
                    )}
                  >
                    <X aria-hidden="true" className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <label htmlFor={FIELD_ID.skills} className="text-sm text-foreground/80">
              Add a skill (up to {SKILL_MAX} characters)
            </label>
            <div className="flex gap-2">
              <Input
                id={FIELD_ID.skills}
                data-testid={testIds.profileFormSkillInput}
                value={form.typed}
                placeholder="For example: React"
                aria-invalid={skillsError ? true : undefined}
                aria-describedby="vh-skills-error vh-skills-note"
                onChange={(event) => props.onTyped(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key !== "Enter") return;
                  event.preventDefault();
                  props.onAddSkill();
                }}
                className={cn(INPUT, "min-w-0 flex-1")}
              />
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.profileFormSkillAdd}
                onClick={props.onAddSkill}
                className={OUTLINE}
              >
                Add
              </Button>
            </div>
            {form.note ? (
              <span
                id="vh-skills-note"
                data-testid={testIds.profileFormSkillNote}
                role="status"
                className={cn(
                  "text-sm",
                  form.note.error ? "text-destructive" : "text-muted-foreground",
                )}
              >
                {form.note.text}
              </span>
            ) : null}
            {skillsError ? (
              <span
                id="vh-skills-error"
                data-testid={testIds.profileFormSkillsError}
                className="text-sm text-destructive"
              >
                {skillsError}
              </span>
            ) : null}
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor={FIELD_ID.hours} className={HEADING}>
              Hours a week you can give
            </label>
            <Input
              id={FIELD_ID.hours}
              data-testid={testIds.profileFormHours}
              type="number"
              inputMode="numeric"
              min={HOURS_MIN}
              max={HOURS_MAX}
              value={draft.hours}
              aria-invalid={hoursError ? true : undefined}
              aria-describedby="vh-hours-help"
              onChange={(event) => props.onDraft({ hours: event.target.value })}
              className={cn(INPUT, "w-[120px]")}
            />
            <span
              id="vh-hours-help"
              data-testid={testIds.profileFormHoursHelp}
              className={cn("text-sm", hoursError ? "text-destructive" : "text-muted-foreground")}
            >
              {hoursError ?? `From ${HOURS_MIN} to ${HOURS_MAX}. A guess is fine.`}
            </span>
          </div>

          <fieldset className="min-w-0">
            <legend className={cn(HEADING, "mb-1")}>Causes you care about (optional)</legend>
            <p className="mb-2 text-sm leading-5 text-muted-foreground">
              Pick from the causes our NGOs work on.
            </p>
            <div className={cn("grid gap-2", phone ? "grid-cols-1" : "grid-cols-2")}>
              {CAUSES.map((cause) => (
                <label
                  key={cause.id}
                  data-testid={testIds.profileFormCause}
                  data-testkey={cause.id}
                  className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-[10px] border border-border bg-background px-2.5 text-[15px] has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-actor-dev"
                >
                  <Checkbox
                    checked={draft.causes.includes(cause.id)}
                    onCheckedChange={() => toggleCause(cause.id)}
                    className="size-5 border-muted-foreground data-[state=checked]:border-funds-ok data-[state=checked]:bg-funds-ok data-[state=checked]:text-white"
                  />
                  {cause.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="vh-bio-input" className={HEADING}>
              About you (optional)
            </label>
            <Textarea
              id="vh-bio-input"
              data-testid={testIds.profileFormBio}
              rows={4}
              maxLength={BIO_MAX}
              value={draft.bio}
              aria-describedby="vh-bio-count"
              onChange={(event) => props.onDraft({ bio: event.target.value.slice(0, BIO_MAX) })}
              className={cn(INPUT, "h-auto resize-y py-2.5 leading-[22px]")}
            />
            <span
              id="vh-bio-count"
              data-testid={testIds.profileFormBioCount}
              className="text-[13px] text-muted-foreground"
            >
              {draft.bio.length} of {BIO_MAX} characters
            </span>
          </div>
        </fieldset>

        <div className="flex flex-wrap gap-2">
          <Button
            type="submit"
            data-testid={testIds.profileFormSave}
            aria-disabled={saving || undefined}
            className={SMALL_MAIN}
          >
            {saving ? "Saving…" : "Save profile"}
          </Button>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.profileFormCancel}
            onClick={props.onCancel}
            className={OUTLINE}
          >
            Cancel
          </Button>
        </div>
        {form.failed ? (
          <span role="alert" className="text-sm font-semibold text-destructive">
            The profile was not saved. Check your connection and try again.
          </span>
        ) : null}
      </form>
    </main>
  );
}
