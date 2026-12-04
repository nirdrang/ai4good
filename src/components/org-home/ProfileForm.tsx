import { ChevronLeft, ChevronRight } from "lucide-react";
import type { FormEvent, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { COUNTRIES } from "./countries";
import {
  FIELD_ORDER,
  isWebAddress,
  MISSION_MAX,
  NAME_MAX,
  textLength,
  validateProfile,
  type ProfileField,
} from "./model";
import type { FormState } from "./navigation";
import { LogoMark } from "./OrgCard";
import { testIds } from "./testids";
import {
  ACTION,
  CARD,
  DANGER,
  DISCLOSURE,
  FIELD_ERROR,
  FOCUS,
  HINT,
  LABEL,
  MAIN_ACTION,
  OUTLINE,
  REQUIRED,
} from "./ui";

export type ProfileFormProps = {
  mode: "setup" | "edit";
  form: FormState;
  phone: boolean;
  backTo: string;
  onBack: () => void;
  onField: (field: ProfileField, value: string) => void;
  onLogoFile: (file: File) => void;
  onRemoveLogo: () => void;
  onSave: () => void;
  onCancel: () => void;
  onKeepEditing: () => void;
  onDiscard: () => void;
  onDismissCancel: () => void;
  reveal: (element: HTMLElement) => void;
};

const FIELD_ID: Readonly<Record<ProfileField, string>> = {
  name: "org-name",
  mission: "org-mission",
  country: "org-country",
  website: "org-website",
};

const FIELD_ERROR_ID: Readonly<Record<ProfileField, string>> = {
  name: testIds.orgNameError,
  mission: testIds.orgMissionError,
  country: testIds.orgCountryError,
  website: testIds.orgWebsiteError,
};

const INPUT = `h-12 rounded-[10px] border-muted-foreground bg-background px-3.5 text-base md:text-base aria-[invalid=true]:border-2 aria-[invalid=true]:border-destructive ${FOCUS}`;

const PUBLIC_FIELDS =
  "your organisation's name, what it does, country, website and logo appear beside every project you post. Your own name and email stay private.";

function Field({
  field,
  label,
  required,
  hint,
  hintBelow = false,
  error,
  children,
  after,
}: {
  field: ProfileField;
  label: string;
  required: boolean;
  hint: ReactNode;
  hintBelow?: boolean;
  error: string | undefined;
  children: ReactNode;
  after?: ReactNode;
}) {
  const id = FIELD_ID[field];
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={LABEL}>
        {label} <span className={REQUIRED}>{required ? "(required)" : "(optional)"}</span>
      </label>
      {hintBelow ? null : hint}
      {children}
      {hintBelow ? hint : null}
      {after}
      {error ? (
        <span
          id={FIELD_ERROR_ID[field]}
          data-testid={FIELD_ERROR_ID[field]}
          className={FIELD_ERROR}
        >
          {error}
        </span>
      ) : null}
    </div>
  );
}

function describedBy(field: ProfileField, ...extra: string[]): string {
  return [`${FIELD_ID[field]}-hint`, ...extra, FIELD_ERROR_ID[field]].join(" ");
}

function Counter({ id, length, max }: { id: string; length: number; max: number }) {
  return (
    <span
      id={id}
      className={cn(
        "text-[13px]",
        length > max ? "font-semibold text-destructive" : "text-muted-foreground",
      )}
    >
      {length.toLocaleString("en-US")} of {max} characters
    </span>
  );
}

export function ProfileForm(props: ProfileFormProps) {
  const { mode, form, phone } = props;
  const { draft, saving } = form;
  const errors = form.tried ? validateProfile(draft) : {};
  const problems = FIELD_ORDER.filter((field) => errors[field]);
  const nameLength = textLength(draft.name.trim());
  const missionLength = textLength(draft.mission.trim());
  const setup = mode === "setup";

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!saving) props.onSave();
  }

  function goToField(field: ProfileField) {
    const element = document.getElementById(FIELD_ID[field]);
    if (!element) return;
    element.focus({ preventScroll: true });
    props.reveal(element);
  }

  const invalid = (field: ProfileField) => (errors[field] ? true : undefined);

  return (
    <div className={cn("flex", phone ? "flex-col" : "items-start gap-8")}>
      <form
        data-testid={testIds.orgProfileForm}
        noValidate
        onSubmit={submit}
        className={cn(CARD, "flex min-w-0 flex-1 flex-col gap-5", phone ? "p-[18px]" : "p-7")}
      >
        {setup || phone ? null : (
          <Button
            type="button"
            variant="link"
            data-testid={testIds.orgProfileBack}
            disabled={saving}
            onClick={props.onBack}
            className={cn(ACTION, "-mb-2 self-start gap-1 px-1 text-foreground underline")}
          >
            <ChevronLeft aria-hidden="true" />
            Back to {props.backTo}
          </Button>
        )}
        <div className="flex flex-col gap-1.5">
          {setup ? (
            <span className="text-[13px] font-semibold text-funds-ok">
              Account created · one last step
            </span>
          ) : null}
          <h1 tabIndex={-1} className={cn("text-2xl font-bold leading-[30px]", FOCUS)}>
            {setup ? "Finish your organisation profile" : "Edit the organisation profile"}
          </h1>
          <p className="text-[15px] leading-[22px] text-muted-foreground">
            {setup
              ? "Volunteers see this beside your projects. It takes about two minutes."
              : "Changes show on your public project cards as soon as you save."}
          </p>
        </div>
        {phone ? (
          <div
            data-testid={testIds.orgPublicNote}
            className="rounded-xl border border-actor-ngo-line bg-actor-ngo-soft px-3.5 py-3 text-sm leading-5 text-foreground"
          >
            <strong>Public:</strong> {PUBLIC_FIELDS}
          </div>
        ) : null}

        {problems.length > 0 ? (
          <div
            data-testid={testIds.orgProfileErrorSummary}
            role="alert"
            tabIndex={-1}
            className={cn(
              "flex flex-col gap-1.5 rounded-xl border border-destructive/40 bg-destructive/5 px-3.5 py-3",
              FOCUS,
            )}
          >
            <span className="text-[15px] font-semibold leading-[22px] text-destructive">
              {problems.length === 1
                ? "There is 1 problem to fix"
                : `There are ${problems.length} problems to fix`}
            </span>
            {problems.map((field) => (
              <button
                key={field}
                type="button"
                onClick={() => goToField(field)}
                className={cn(
                  "min-h-11 text-left text-[15px] leading-[22px] text-destructive underline",
                  FOCUS,
                )}
              >
                {errors[field]}
              </button>
            ))}
          </div>
        ) : null}

        <Field
          field="name"
          label="Organisation name"
          required
          hintBelow
          error={errors.name}
          hint={
            <span id="org-name-hint" className={HINT}>
              As people know it. Up to 120 characters.
            </span>
          }
          after={<Counter id="org-name-count" length={nameLength} max={NAME_MAX} />}
        >
          <Input
            id="org-name"
            data-testid={testIds.orgName}
            aria-required="true"
            aria-invalid={invalid("name")}
            aria-describedby={describedBy("name", "org-name-count")}
            autoComplete="organization"
            value={draft.name}
            disabled={saving}
            onChange={(event) => props.onField("name", event.target.value)}
            className={INPUT}
          />
        </Field>

        <Field
          field="mission"
          label="What your organisation does"
          required
          error={errors.mission}
          hint={
            <span id="org-mission-hint" className={HINT}>
              What you do, for whom and where, in a sentence or two. For example: “We cook free hot
              meals three evenings a week for people in Harbourside who are homeless or short of
              money.” Volunteers read it, and the AI in the planning chat reads it to understand
              your work. Do not name the people you help.
            </span>
          }
          after={<Counter id="org-mission-count" length={missionLength} max={MISSION_MAX} />}
        >
          <Textarea
            id="org-mission"
            data-testid={testIds.orgMission}
            aria-required="true"
            aria-invalid={invalid("mission")}
            aria-describedby={describedBy("mission", "org-mission-count")}
            rows={4}
            value={draft.mission}
            disabled={saving}
            onChange={(event) => props.onField("mission", event.target.value)}
            className={cn(INPUT, "h-auto min-h-28 resize-y px-3.5 py-3 leading-[22px]")}
          />
        </Field>

        <Field
          field="country"
          label="Country"
          required
          error={errors.country}
          hint={
            <span id="org-country-hint" className={HINT}>
              Where your organisation works. If it works in several, choose where it is registered.
            </span>
          }
        >
          <select
            id="org-country"
            data-testid={testIds.orgCountry}
            aria-required="true"
            aria-invalid={invalid("country")}
            aria-describedby={describedBy("country")}
            value={draft.country}
            disabled={saving}
            onChange={(event) => props.onField("country", event.target.value)}
            className={cn(INPUT, "w-full border disabled:opacity-50")}
          >
            <option value="">Choose a country</option>
            {COUNTRIES.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </Field>

        <Field
          field="website"
          label="Website"
          required={false}
          hintBelow
          error={errors.website}
          hint={
            <span id="org-website-hint" className={HINT}>
              Your site or a page about you, such as a charity register entry or a Facebook page.
              For example: harborkitchen.org.uk
            </span>
          }
        >
          <Input
            id="org-website"
            data-testid={testIds.orgWebsite}
            inputMode="url"
            autoComplete="url"
            aria-invalid={invalid("website")}
            aria-describedby={describedBy("website")}
            value={draft.website}
            disabled={saving}
            onChange={(event) => props.onField("website", event.target.value)}
            className={INPUT}
          />
        </Field>

        <LogoField {...props} />

        {phone ? (
          <details className="group">
            <summary className={cn(DISCLOSURE, FOCUS)}>
              <ChevronRight
                aria-hidden="true"
                className="size-4 transition-transform group-open:rotate-90"
              />
              Preview how volunteers see this
            </summary>
            <div className={cn(CARD, "mt-1 p-4")}>
              <CardPreview form={form} />
            </div>
          </details>
        ) : null}

        {form.confirming ? (
          <CancelConfirm
            onKeep={props.onKeepEditing}
            onDiscard={props.onDiscard}
            onDismiss={props.onDismissCancel}
          />
        ) : (
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="submit"
              data-testid={testIds.orgProfileSave}
              aria-disabled={saving}
              className={MAIN_ACTION}
            >
              {saving ? "Saving…" : setup ? "Save and continue" : "Save changes"}
            </Button>
            {setup ? null : (
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.orgProfileCancel}
                disabled={saving}
                onClick={props.onCancel}
                className={cn(MAIN_ACTION, OUTLINE)}
              >
                Cancel
              </Button>
            )}
          </div>
        )}
        {saving ? (
          <span role="status" className="text-sm text-muted-foreground">
            Saving the profile…
          </span>
        ) : null}
        {form.saveFailed ? (
          <span role="alert" className={FIELD_ERROR}>
            The profile was not saved. Check your connection and try again.
          </span>
        ) : null}
      </form>

      {phone ? null : <FormAside setup={setup} form={form} />}
    </div>
  );
}

const LOGO_STATUS = { added: "Logo added.", removed: "Logo removed." } as const;

function LogoField({ form, onLogoFile, onRemoveLogo }: ProfileFormProps) {
  const { draft, saving, logoError } = form;
  const logo = draft.logo;
  return (
    <div className="flex flex-col gap-2">
      <span id="org-logo-label" className={LABEL}>
        Logo <span className={REQUIRED}>(optional)</span>
      </span>
      <div className="flex flex-wrap items-center gap-3.5">
        <LogoMark
          logo={logo}
          name={draft.name}
          size="xl"
          testId={testIds.orgLogoPreview}
          alt="Your logo"
        />
        <div className="flex flex-wrap gap-2">
          <label
            data-testid={testIds.orgLogoChoose}
            className={cn(
              ACTION,
              OUTLINE,
              "relative inline-flex cursor-pointer items-center border has-[input:disabled]:cursor-not-allowed has-[input:disabled]:opacity-50 has-[input:focus-visible]:ring-[3px] has-[input:focus-visible]:ring-actor-dev has-[input:focus-visible]:ring-offset-2",
            )}
          >
            <input
              data-testid={testIds.orgLogoInput}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              disabled={saving}
              aria-label={
                logo
                  ? "Logo (optional): logo added. Replace the logo"
                  : "Logo (optional): choose a logo"
              }
              aria-describedby={`org-logo-hint ${testIds.orgLogoError}`}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) onLogoFile(file);
              }}
              className="sr-only"
            />
            {logo ? "Replace the logo" : "Choose a logo"}
          </label>
          {logo ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.orgLogoRemove}
              disabled={saving}
              onClick={onRemoveLogo}
              className={cn(ACTION, OUTLINE)}
            >
              Remove
            </Button>
          ) : null}
        </div>
      </div>
      <span role="status" className="sr-only">
        {form.logoStatus ? LOGO_STATUS[form.logoStatus] : ""}
      </span>
      <span id="org-logo-hint" className={HINT}>
        PNG, JPEG or WebP, up to 2 MB. A square image looks best. Without a logo, your initials
        show.
      </span>
      {logoError ? (
        <span
          id={testIds.orgLogoError}
          data-testid={testIds.orgLogoError}
          tabIndex={-1}
          className={cn(FIELD_ERROR, FOCUS)}
        >
          {logoError}{" "}
          {logo
            ? "It was not added, so your current logo stays."
            : "It was not added, so your initials show."}
        </span>
      ) : null}
    </div>
  );
}

function CancelConfirm({
  onKeep,
  onDiscard,
  onDismiss,
}: {
  onKeep: () => void;
  onDiscard: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      data-testid={testIds.orgProfileCancelConfirm}
      role="alertdialog"
      aria-label="Discard your changes?"
      tabIndex={-1}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        event.stopPropagation();
        onKeep();
      }}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) onDismiss();
      }}
      className="flex flex-col gap-2.5 rounded-xl border border-destructive/40 bg-destructive/5 p-3 outline-none"
    >
      <span className="text-[15px] leading-[22px] text-destructive">
        Discard your changes? The profile stays as it was.
      </span>
      <div className="flex flex-wrap items-center gap-2.5">
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.orgProfileCancelNo}
          onClick={onKeep}
          className={cn(ACTION, OUTLINE)}
        >
          Keep editing
        </Button>
        <Button
          type="button"
          data-testid={testIds.orgProfileCancelYes}
          onClick={onDiscard}
          className={cn(ACTION, DANGER)}
        >
          Discard changes
        </Button>
      </div>
    </div>
  );
}

function CardPreview({ form }: { form: FormState }) {
  const { draft } = form;
  const website = isWebAddress(draft.website) ? draft.website.trim() : "";
  return (
    <div className="flex flex-col gap-2.5">
      <div data-testid={testIds.orgCardPreview} className="flex items-center gap-2.5">
        <LogoMark logo={draft.logo} name={draft.name} size="sm" />
        <div className="flex min-w-0 flex-col">
          <span className="text-[15px] font-semibold">
            {draft.name.trim() || "Your organisation"}
          </span>
          <span className="text-[13px] text-muted-foreground">{draft.country || "Country"}</span>
        </div>
      </div>
      <span className="text-sm leading-5 text-foreground/80">
        {draft.mission.trim() || "What your organisation does shows here."}
      </span>
      {website ? <span className="text-sm text-foreground/80">{website}</span> : null}
    </div>
  );
}

function FormAside({ setup, form }: { setup: boolean; form: FormState }) {
  return (
    <aside className="flex w-80 shrink-0 flex-col gap-4">
      <div
        data-testid={testIds.orgPublicNote}
        className="flex flex-col gap-2 rounded-[14px] border border-actor-ngo-line bg-actor-ngo-soft p-4 text-foreground"
      >
        <span className="text-[15px] font-bold">What is public</span>
        <span className="text-sm leading-5">
          Your organisation's name, what it does, country, website and logo appear beside every
          project you post. Your own name and email stay private.
        </span>
      </div>
      <div className={cn(CARD, "flex flex-col gap-2.5 p-4")}>
        <span className="text-[15px] font-bold">How it looks on a project card</span>
        <CardPreview form={form} />
      </div>
      {setup ? (
        <div className={cn(CARD, "flex flex-col gap-2 p-4")}>
          <span className="text-[15px] font-bold">What happens next</span>
          <span className="text-sm leading-5 text-muted-foreground">
            You land on Your projects. Start a project there: you describe one problem, it becomes a
            public card, and a free, private chat with the AI turns it into a brief for a volunteer.
          </span>
        </div>
      ) : null}
    </aside>
  );
}
