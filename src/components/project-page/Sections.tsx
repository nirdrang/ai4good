import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  fileMeta,
  firstName,
  fullDate,
  mustHaveProgress,
  PRIORITY_LABEL,
  REQUIREMENT_STATUS_LABEL,
  stageSteps,
  type BarStep,
  type Destination,
  type ProjectPageView,
} from "./model";
import {
  fileOpenTestId,
  fileTestId,
  requirementTestId,
  stepBarTestId,
  stepGoalTestId,
  stepMarkTestId,
  stepMoveTestId,
  stepNoticeTestId,
  stepPercentTestId,
  stepTestId,
  testIds,
} from "./testids";
import { ACTION, CARD, OUTLINE, SECTION_TITLE, SMALL } from "./ui";

const STEP_WORDS = {
  done: ", done",
  now: ", now",
  "not-yet": ", not yet",
  ended: ", ended",
} as const;

function cardClass(phone: boolean) {
  return cn(CARD, "flex min-w-0 flex-col gap-3", phone ? "p-4" : "p-5");
}

function StepBarLines({ step }: { step: BarStep }) {
  const bar = step.bar;
  const percent = bar.kind === "done" ? 100 : bar.kind === "counted" ? bar.percent : null;
  return (
    <>
      <div className="mt-1.5 flex items-center gap-2">
        <div
          data-testid={stepBarTestId(step.key)}
          className="h-2 min-w-0 flex-1 overflow-hidden rounded-full bg-muted"
          {...(percent === null
            ? {}
            : {
                role: "progressbar",
                "aria-label": `${step.label} progress`,
                "aria-valuemin": 0,
                "aria-valuemax": 100,
                "aria-valuenow": percent,
              })}
        >
          {percent === null ? null : (
            <div
              className={cn("h-full", step.state === "done" ? "bg-funds-ok" : "bg-actor-dev")}
              style={{ width: `${percent}%` }}
            />
          )}
        </div>
        <span
          data-testid={stepPercentTestId(step.key)}
          aria-hidden={percent === null ? "true" : undefined}
          className={cn(
            SMALL,
            "min-w-10 text-right font-semibold",
            step.state === "done" ? "text-funds-ok" : "text-foreground/85",
          )}
        >
          {percent === null ? "–" : `${percent}%`}
        </span>
      </div>
      {bar.kind === "done" ? null : (
        <span data-testid={stepGoalTestId(step.key)} className={SMALL}>
          {bar.goal}
        </span>
      )}
      {bar.kind === "counted" ? (
        <>
          <span data-testid={stepMoveTestId(step.key)} className={SMALL}>
            {bar.lastMove}
          </span>
          {bar.notices.map((notice) => (
            <span
              key={notice}
              data-testid={stepNoticeTestId(step.key)}
              className={cn(SMALL, "text-actor-dev")}
            >
              {notice}
            </span>
          ))}
        </>
      ) : null}
    </>
  );
}

export function StepsSection(props: { view: ProjectPageView; phone: boolean; asOf: string }) {
  const { view, phone, asOf } = props;
  return (
    <section
      aria-labelledby="pp-steps"
      data-testid={testIds.projectSteps}
      className={cardClass(phone)}
    >
      <h2 id="pp-steps" className={SECTION_TITLE}>
        Where the project is
      </h2>
      <ol className="flex flex-col gap-2.5">
        {stageSteps(view, asOf).map((step, index) => (
          <li
            key={step.key}
            data-testid={stepTestId(step.key)}
            data-state={step.state}
            aria-current={step.state === "now" ? "step" : undefined}
            className="flex items-start gap-2.5"
          >
            <span
              aria-hidden="true"
              data-testid={stepMarkTestId(step.key)}
              className={cn(
                "flex size-[26px] shrink-0 items-center justify-center rounded-full border-2 text-xs font-bold",
                step.state === "done" && "border-funds-ok bg-funds-ok text-white",
                step.state === "now" && "border-actor-dev bg-actor-dev text-white",
                step.state === "ended" && "border-muted-foreground bg-muted-foreground text-white",
                step.state === "not-yet" &&
                  "border-muted-foreground/50 bg-background text-muted-foreground",
              )}
            >
              {step.state === "done" ? <Check className="size-3.5" strokeWidth={3} /> : index + 1}
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-px">
              <span
                className={cn(
                  "text-sm leading-5",
                  step.state === "now" ? "font-bold text-actor-dev" : "font-semibold",
                )}
              >
                {step.label}
                <span className="sr-only">{STEP_WORDS[step.state]}</span>
              </span>
              <span className={SMALL}>{step.note}</span>
              {step.state === "ended" ? null : <StepBarLines step={step} />}
            </div>
          </li>
        ))}
      </ol>
      {view.stage === "not-going-ahead" ? null : (
        <p className={SMALL}>Each bar counts that step's own work.</p>
      )}
    </section>
  );
}

export function NeedSection(props: {
  view: ProjectPageView;
  phone: boolean;
  onOpen: (to: Destination, returnTo: string) => void;
}) {
  const { project } = props.view;
  const ngoName = project.ngo.name;
  return (
    <section
      aria-labelledby="pp-need"
      data-testid={testIds.projectNeed}
      className={cardClass(props.phone)}
    >
      <h2 id="pp-need" className={SECTION_TITLE}>
        What {ngoName} needs
      </h2>
      <p className="text-[15px] leading-[23px]">{project.need.text}</p>
      <p className="text-[13px] text-muted-foreground">
        Posted {fullDate(project.need.postedAt)}
        {props.view.stage === "not-going-ahead" ? null : ` · Urgency: ${project.need.urgency}`}
      </p>
      {props.view.briefPublished ? (
        <>
          <p className={SMALL}>
            {ngoName} wrote a fuller brief with ai4good's planning chat. The brief is public.
          </p>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.discoveryBriefOpen}
            onClick={() => props.onOpen("brief", testIds.discoveryBriefOpen)}
            className={cn(ACTION, OUTLINE, "self-start text-sm")}
          >
            Read the full brief
          </Button>
        </>
      ) : (
        <p className={SMALL}>{ngoName} has not published a fuller brief.</p>
      )}
    </section>
  );
}

export function RequirementsSection({ view, phone }: { view: ProjectPageView; phone: boolean }) {
  const requirements = view.requirements;
  const builder = view.project.volunteer ? firstName(view.project.volunteer.name) : "The volunteer";
  return (
    <section
      aria-labelledby="pp-reqs"
      data-testid={testIds.requirements}
      className={cardClass(phone)}
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="pp-reqs" className={SECTION_TITLE}>
          What the tool will do
        </h2>
        {requirements ? (
          <span
            data-testid={testIds.requirementsProgress}
            className="text-sm font-semibold text-foreground/85"
          >
            {mustHaveProgress(requirements)}
          </span>
        ) : null}
      </div>
      {requirements ? (
        <>
          <p className={SMALL}>
            From the closed requirements. {builder} can start building a screen once it is signed
            off.
          </p>
          <ul data-testid={testIds.requirementsList} className="flex flex-col gap-2">
            {requirements.map((requirement, index) => (
              <li
                key={requirement.title}
                data-testid={requirementTestId(index)}
                className="flex items-start justify-between gap-2.5 rounded-[10px] border border-border bg-background px-3 py-2.5"
              >
                <span className="min-w-0 text-sm leading-5">{requirement.title}</span>
                <span className="flex shrink-0 flex-col items-end gap-0.5 text-xs leading-4">
                  <span
                    className={cn(
                      "font-semibold",
                      requirement.priority === "must" ? "text-actor-ngo" : "text-muted-foreground",
                    )}
                  >
                    {PRIORITY_LABEL[requirement.priority]}
                  </span>
                  <span className="text-muted-foreground">
                    {REQUIREMENT_STATUS_LABEL[requirement.status]}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p
          data-testid={testIds.requirementsEmpty}
          className="text-sm leading-5 text-muted-foreground"
        >
          The list of what the tool will do appears here when the volunteer closes the requirements.
          Each item then shows whether it is done.
        </p>
      )}
    </section>
  );
}

export function FilesSection(props: {
  view: ProjectPageView;
  phone: boolean;
  onOpen: (to: Destination, returnTo: string) => void;
}) {
  const { view } = props;
  const ngoName = view.project.ngo.name;
  return (
    <section
      aria-labelledby="pp-files"
      data-testid={testIds.referenceFiles}
      className={cardClass(props.phone)}
    >
      <h2 id="pp-files" className={SECTION_TITLE}>
        Reference files
      </h2>
      <p data-testid={testIds.filesAccessNote} className={SMALL}>
        Anyone can see the file names and descriptions. Only {ngoName}, its volunteer and ai4good
        can open the files.
      </p>
      <ul className="flex flex-col gap-2">
        {view.files.map((file) => (
          <li
            key={file.id}
            data-testid={fileTestId(file.id)}
            className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-background px-3 py-2.5"
          >
            <div className="flex items-center justify-between gap-2.5">
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold [overflow-wrap:anywhere]">{file.name}</span>
                <span className="text-xs text-muted-foreground">{fileMeta(file, ngoName)}</span>
              </div>
              {view.canOpenFiles ? (
                <Button
                  type="button"
                  variant="outline"
                  data-testid={fileOpenTestId(file.id)}
                  aria-label={`Open ${file.name}`}
                  onClick={() => props.onOpen({ file: file.id }, fileOpenTestId(file.id))}
                  className={cn(ACTION, OUTLINE, "shrink-0 text-sm")}
                >
                  Open
                </Button>
              ) : null}
            </div>
            <span className="text-[13px] leading-[18px] text-foreground/85">
              {file.description}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
