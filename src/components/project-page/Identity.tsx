import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  STATUS_LABEL,
  volunteerConsent,
  type NgoNextStep,
  type ProjectPageView,
  type WaitingJump,
} from "./model";
import { testIds } from "./testids";
import { CARD, CHIP, FOCUS, SMALL, TONE } from "./ui";

const TERM = "text-xs font-semibold uppercase tracking-[.04em] text-muted-foreground";
const VALUE = "m-0 text-sm leading-5";

export function IdentityCard(props: {
  view: ProjectPageView;
  phone: boolean;
  scopeNote: string | null;
  canPreview: boolean;
  jump: WaitingJump | null;
  nextStep: NgoNextStep | null;
  onPreview: () => void;
  onJump: (jump: WaitingJump) => void;
}) {
  const { view, phone, jump, nextStep } = props;
  const { project } = view;
  const ended = view.stage === "not-going-ahead";
  return (
    <section
      aria-labelledby="pp-title"
      data-testid={testIds.projectIdentity}
      className={cn(CARD, "flex min-w-0 flex-col gap-3", phone ? "p-4" : "p-5")}
    >
      {props.scopeNote ? (
        <p
          data-testid={testIds.publicScopeNote}
          className="rounded-[10px] border border-actor-dev-line bg-actor-dev-soft px-3.5 py-3 text-sm leading-5"
        >
          <strong>This page is public.</strong> {props.scopeNote}
        </p>
      ) : null}
      <div className="flex flex-wrap items-center gap-2">
        <span
          data-testid={testIds.projectStatus}
          className={cn(CHIP, TONE[view.stage === "looking" ? "wait" : "now"])}
        >
          {STATUS_LABEL[view.stage]}
        </span>
        {props.scopeNote ? null : (
          <span data-testid={testIds.publicScopeNote} className={SMALL}>
            Public page
          </span>
        )}
        {props.canPreview ? (
          <Button
            type="button"
            variant="link"
            data-testid={testIds.publicPreviewOpen}
            onClick={props.onPreview}
            className={cn("h-11 px-1 text-[13px] font-semibold text-actor-dev underline", FOCUS)}
          >
            See what anyone sees
          </Button>
        ) : null}
      </div>
      {jump ? (
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.ngoWaitingJump}
          onClick={() => props.onJump(jump)}
          className={cn(
            "h-auto min-h-11 self-start whitespace-normal rounded-[10px] border-actor-ngo bg-actor-ngo-soft px-3 py-1.5 text-left text-sm font-semibold text-actor-ngo shadow-none hover:bg-actor-ngo-soft",
            FOCUS,
          )}
        >
          {jump.text}
        </Button>
      ) : null}
      {nextStep ? (
        <p
          data-testid={testIds.ngoNextStep}
          className="rounded-[10px] border border-border bg-background px-3.5 py-3 text-sm leading-5"
        >
          <strong>{nextStep.lead}</strong> {nextStep.text}
        </p>
      ) : null}
      <h1
        id="pp-title"
        tabIndex={-1}
        data-testid={testIds.projectTitle}
        className={cn("font-bold leading-tight", phone ? "text-2xl" : "text-[30px]", FOCUS)}
      >
        {project.title}
      </h1>
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="flex size-10 shrink-0 items-center justify-center rounded-[10px] bg-funds-ok/15 text-[15px] font-bold text-funds-ok"
        >
          {project.ngo.initials}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <span data-testid={testIds.projectNgo} className="text-[15px] font-semibold">
            {project.ngo.name}
          </span>
          <span className="text-[13px] text-muted-foreground">
            {project.ngo.country}
            {project.ngo.vetted ? (
              <>
                {" · "}
                <span data-testid={testIds.ngoVetting} className="font-semibold text-funds-ok">
                  Vetted by ai4good
                </span>
              </>
            ) : null}
          </span>
        </div>
      </div>
      <dl
        className={cn(
          "m-0 grid gap-3 border-t border-border pt-3",
          phone ? "grid-cols-2" : "grid-cols-4",
        )}
      >
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className={TERM}>Volunteer</dt>
          <dd data-testid={testIds.projectVolunteer} className={VALUE}>
            {project.volunteer
              ? `${project.volunteer.name} · GitHub ${project.volunteer.github}`
              : ended
                ? "No volunteer"
                : "Not matched yet"}
          </dd>
          {project.volunteer ? (
            <dd
              data-testid={testIds.projectVolunteerConsent}
              className="m-0 text-xs leading-4 text-muted-foreground"
            >
              {volunteerConsent(project.volunteer)}
            </dd>
          ) : null}
        </div>
        <div className="flex min-w-0 flex-col gap-0.5">
          <dt className={TERM}>Code</dt>
          <dd className={VALUE}>
            {project.repoUrl ? (
              <a
                data-testid={testIds.projectRepoLink}
                href={project.repoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={cn(
                  "inline-flex min-h-11 items-center font-semibold text-actor-dev underline-offset-2 hover:underline",
                  FOCUS,
                )}
              >
                Code on GitHub<span className="sr-only"> (opens in a new tab)</span>
              </a>
            ) : (
              <span data-testid={testIds.projectRepoEmpty} className="text-muted-foreground">
                {ended
                  ? "No code"
                  : "No code yet. The volunteer sets up the code space when the project starts."}
              </span>
            )}
          </dd>
        </div>
        {ended ? null : (
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className={TERM}>Size</dt>
            <dd data-testid={testIds.projectTier} className={VALUE}>
              {project.size}
            </dd>
          </div>
        )}
        {ended && project.causes.length === 0 ? null : (
          <div className="flex min-w-0 flex-col gap-0.5">
            <dt className={TERM}>Causes</dt>
            <dd data-testid={testIds.projectCauses} className="m-0 flex flex-wrap gap-1.5">
              {project.causes.map((cause) => (
                <span
                  key={cause}
                  className="rounded-full bg-muted px-2.5 py-0.5 text-[13px] leading-5 text-foreground/80"
                >
                  {cause}
                </span>
              ))}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
