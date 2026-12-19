import { ExternalLink } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  LOCK_EXPLAINED,
  LOCK_NOTE,
  nextLine,
  oldestWaiting,
  questionsSummary,
  stepText,
  readAnswersLabel,
  unreadLabel,
  type AssignedProject,
} from "./model";
import type { OpenTarget } from "./port";
import { testIds } from "./testids";
import { CARD, FOCUS, LABEL, LINK_BUTTON, MAIN, OUTLINE } from "./ui";

const STEP = "rounded-full px-3 py-1.5 text-sm font-semibold";
const STEP_NOW = "bg-funds-ok text-white";
const STEP_DONE = "bg-funds-ok/15 text-funds-ok";
const STEP_LATER = "border border-dashed border-muted-foreground/60 bg-muted text-muted-foreground";

export function NewTabLink(props: {
  testId: string;
  href: string;
  children: string;
  className?: string;
}) {
  return (
    <a
      data-testid={props.testId}
      href={props.href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "inline-flex min-h-11 items-center gap-1 text-sm underline",
        FOCUS,
        props.className,
      )}
    >
      {props.children}
      <ExternalLink aria-hidden="true" className="size-3.5" />
      <span className="sr-only"> (opens a new tab)</span>
    </a>
  );
}

export function ProjectCard(props: {
  project: AssignedProject;
  phone: boolean;
  lockedNoteExpanded: boolean;
  onOpen: (target: OpenTarget) => void;
  onLocked: () => void;
}) {
  const { project, phone, lockedNoteExpanded } = props;
  const noteRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (lockedNoteExpanded) noteRef.current?.scrollIntoView({ block: "nearest" });
  }, [lockedNoteExpanded]);
  const design = project.step === "design";
  const steps = stepText(project);
  const unread = project.questions.unread;
  const waiting = oldestWaiting(project);
  const open = (kind: OpenTarget["kind"]) => () => props.onOpen({ kind, projectId: project.id });
  const width = phone ? "self-stretch" : "self-start";
  const prdButton = (
    <Button
      type="button"
      variant={design ? "outline" : "default"}
      data-testid={testIds.projectOpenPrd}
      onClick={open(design ? "prd-read" : unread > 0 ? "prd-answers" : "prd-workspace")}
      className={cn(design ? cn(OUTLINE, "h-12 text-base") : MAIN, width)}
    >
      {design ? "Read the PRD" : unread > 0 ? readAnswersLabel(unread) : "Open the PRD workspace"}
    </Button>
  );
  return (
    <section
      data-testid={testIds.projectCard}
      data-testkey={project.id}
      aria-labelledby="vh-project-title"
      className={cn(CARD, "flex flex-col gap-3.5 p-5")}
    >
      <div className="flex flex-col gap-1">
        <span className={LABEL}>Your project</span>
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
          <h2 id="vh-project-title" className="text-xl font-bold leading-[26px]">
            {project.title}
          </h2>
          {unread > 0 ? (
            <button
              type="button"
              data-testid={testIds.projectUnreadBadge}
              aria-label={`${unreadLabel(unread)}, read them in the PRD workspace`}
              onClick={open("prd-answers")}
              className={cn(
                "cursor-pointer rounded-full bg-actor-dev px-3 py-0.5 text-[13px] font-bold text-white",
                phone ? "min-h-11" : "min-h-8",
                FOCUS,
              )}
            >
              {unreadLabel(unread)}
            </button>
          ) : null}
        </div>
        <span className="text-[15px] text-foreground/80">{project.ngoName}</span>
        {project.repoUrl ? (
          <NewTabLink
            testId={testIds.projectRepoLink}
            href={project.repoUrl}
            className="self-start"
          >
            Code on GitHub
          </NewTabLink>
        ) : (
          <span
            data-testid={testIds.projectRepoPending}
            className="text-sm leading-5 text-muted-foreground"
          >
            Code on GitHub: the repository is created when you first open the PRD workspace.
          </span>
        )}
      </div>
      <ol
        data-testid={testIds.projectStage}
        aria-label="Project steps"
        className="flex flex-wrap gap-2"
      >
        <li
          data-testid={testIds.projectStagePrd}
          aria-current={design ? undefined : "step"}
          className={cn(STEP, design ? STEP_DONE : STEP_NOW)}
        >
          {steps.prd}
        </li>
        <li
          data-testid={testIds.projectStageDesign}
          aria-current={design ? "step" : undefined}
          className={cn(STEP, design ? STEP_NOW : STEP_LATER)}
        >
          {steps.design}
        </li>
      </ol>
      <p data-testid={testIds.projectNext} className="text-[15px] leading-[22px]">
        {nextLine(project)}
      </p>
      <div
        data-testid={testIds.projectNgoQuestions}
        className="flex flex-col gap-1 rounded-[10px] border border-border bg-muted/50 px-3.5 py-3"
      >
        <span className="text-sm font-bold">Questions to the NGO</span>
        <span
          data-testid={testIds.projectNgoQuestionsSummary}
          className="text-sm leading-5 text-foreground/80"
        >
          {questionsSummary(project)}
        </span>
        {waiting ? (
          <span
            data-testid={testIds.projectNgoQuestionWaiting}
            className="text-sm leading-5 text-foreground/80"
          >
            {waiting.lead} {waiting.text}
          </span>
        ) : null}
        {unread > 0 ? (
          <Button
            type="button"
            variant="link"
            data-testid={testIds.projectNgoAnswersOpen}
            onClick={open("prd-answers")}
            className={LINK_BUTTON}
          >
            Read the answers in the PRD workspace
          </Button>
        ) : null}
      </div>
      <div className={cn("flex", phone ? "flex-col gap-2.5" : "flex-wrap items-start gap-3")}>
        {design ? null : prdButton}
        <div className={cn("flex flex-col gap-1", phone ? "self-stretch" : null)}>
          {design ? (
            <Button
              type="button"
              data-testid={testIds.projectOpenDesign}
              onClick={open("ui-design")}
              className={cn(MAIN, width)}
            >
              Open UI Design
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.projectOpenDesign}
                aria-disabled="true"
                aria-describedby="vh-design-lock-note"
                onClick={props.onLocked}
                className={cn(
                  "h-12 cursor-not-allowed rounded-[10px] border-dashed border-muted-foreground/60 bg-muted px-5 text-base font-semibold text-muted-foreground shadow-none hover:bg-muted hover:text-muted-foreground",
                  FOCUS,
                  width,
                )}
              >
                Open UI Design
              </Button>
              <span
                id="vh-design-lock-note"
                data-testid={testIds.projectDesignLocked}
                role="status"
                ref={noteRef}
                className={cn(
                  "text-[13px] leading-[18px]",
                  lockedNoteExpanded ? "font-semibold text-actor-ngo" : "text-muted-foreground",
                )}
              >
                {lockedNoteExpanded ? LOCK_EXPLAINED : LOCK_NOTE}
              </span>
            </>
          )}
        </div>
        {design ? prdButton : null}
      </div>
      <Button
        type="button"
        variant="link"
        data-testid={testIds.projectPageLink}
        onClick={open("project-page")}
        className={LINK_BUTTON}
      >
        Project page
      </Button>
    </section>
  );
}
