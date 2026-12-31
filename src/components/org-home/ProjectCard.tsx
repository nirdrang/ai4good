import { ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { firstName, STATUS_LABEL } from "../project-page/model";
import {
  workNeedsAdmin,
  type BriefProgress,
  type ProjectSummary,
  type Stage,
  type Vetting,
} from "./model";
import type { FocusTarget, NextTarget, OpenedProject } from "./navigation";
import { testIds, type TestId } from "./testids";
import { ACTION, CARD, DANGER, DISCLOSURE, FOCUS, OUTLINE } from "./ui";

type StageUi = {
  readonly chip: string;
  readonly tone: string;
  readonly action: TestId;
  readonly actionLabel: string;
  readonly opens: NextTarget;
  readonly needsAdmin: boolean;
  readonly publicCard: boolean;
  readonly privacy: string;
};

const STAGE_UI: Readonly<Record<Exclude<Stage, "matched">, StageUi>> = {
  discovery: {
    chip: "Planning chat in progress",
    tone: "bg-actor-dev-soft text-actor-dev",
    action: testIds.projectContinueDiscovery,
    actionLabel: "Continue the planning chat",
    opens: "discovery",
    needsAdmin: true,
    publicCard: true,
    privacy: "Public card · private chat",
  },
  draft: {
    chip: "Draft · private",
    tone: "bg-muted text-foreground",
    action: testIds.projectDraftContinue,
    actionLabel: "Continue the draft",
    opens: "intake",
    needsAdmin: true,
    publicCard: false,
    privacy: "Private",
  },
  "brief-ready": {
    chip: "Brief ready for review",
    tone: "bg-funds-ok/10 text-funds-ok",
    action: testIds.projectReadBrief,
    actionLabel: "Read the brief",
    opens: "brief",
    needsAdmin: false,
    publicCard: true,
    privacy: "Public card · private chat",
  },
  declined: {
    chip: "Not a fit",
    tone: "bg-actor-ngo-soft text-actor-ngo",
    action: testIds.projectReadChat,
    actionLabel: "Read the past planning chat",
    opens: "past-chat",
    needsAdmin: false,
    publicCard: false,
    privacy: "Private chat",
  },
};

type MatchedProject = Extract<ProjectSummary, { stage: "matched" }>;

function questions(count: number): string {
  return `${count} ${count === 1 ? "question" : "questions"}`;
}

function matchedUi({ volunteer, work }: MatchedProject): StageUi {
  const base = {
    ...STAGE_UI["brief-ready"],
    chip: STATUS_LABEL[work.kind === "screens" ? "design" : "prd"],
    needsAdmin: workNeedsAdmin(work),
  };
  if (work.kind === "brief-changed") {
    const { action, actionLabel, opens } = STAGE_UI.discovery;
    return { ...base, action, actionLabel, opens };
  }
  if (work.kind === "writing" && work.waiting > 0)
    return {
      ...base,
      action: testIds.projectAnswerQuestions,
      actionLabel: `Answer ${volunteer === null ? "the volunteer" : firstName(volunteer)}'s ${questions(work.waiting)}`,
      opens: "requirements",
    };
  return {
    ...base,
    action: testIds.projectOpenPage,
    actionLabel: "Open the project page",
    opens: "project-page",
  };
}

function matchedLine({ volunteer, work }: MatchedProject): string {
  const name = volunteer === null ? "the volunteer" : firstName(volunteer);
  const Name = volunteer === null ? "The volunteer" : name;
  switch (work.kind) {
    case "not-started":
      return `Nothing to do now. ${Name} accepted your project. Next, ${name} writes the requirements, the list of what the tool must do.`;
    case "brief-changed":
      return `Next: finish the planning chat again. You changed your brief. Finish before ${name} starts the requirements, or your change is left out of them.`;
    case "writing":
      return work.waiting > 0
        ? `Next: answer ${name}. ${questions(work.waiting)} ${work.waiting === 1 ? "waits" : "wait"} for your answer in the requirements.`
        : `Nothing to do now. ${Name} is writing the requirements, the list of what the tool must do. No question waits for your answer.`;
    case "screens":
      return `Nothing to do now. ${Name} finished the requirements, the list of what the tool must do. Next, ${name} designs the screens of your tool.`;
  }
}

function briefLine(brief: BriefProgress, vetting: Vetting): string {
  switch (brief) {
    case "confirmed":
      return vetting === "founder-vetted"
        ? "Next: publish your brief. Press Read the brief, then Find a volunteer. Volunteers can read the brief after you publish it."
        : "Nothing to do now. ai4good checks your organisation's registration details first. We will email you when you are vetted. Then you can publish the brief.";
    case "published":
      return "Nothing to do now. We email you when a volunteer accepts.";
  }
}

function nextLine(project: ProjectSummary, vetting: Vetting): string {
  switch (project.stage) {
    case "draft":
      return "Only your organisation's admins can see a draft. Nothing is public until you post it. You can work on one draft at a time: post or discard it to start another project.";
    case "discovery":
      if (project.publishedBriefChanged)
        return "Next: finish the planning chat again. You changed your brief after you published it. Volunteers still read the version you published, and ai4good cannot invite a volunteer until you finish.";
      return project.waitingQuestions === 1
        ? "The AI asked 1 question that is waiting for your answer."
        : `The AI asked ${project.waitingQuestions} questions that are waiting for your answer.`;
    case "brief-ready":
      return briefLine(project.brief, vetting);
    case "matched":
      return matchedLine(project);
    case "declined":
      return "The planning chat found this is not a fit for a volunteer-built tool.";
  }
}

export type ProjectCardProps = {
  project: ProjectSummary;
  vetting: Vetting;
  confirming: boolean;
  declineOpen: boolean;
  canStart: boolean;
  onOpen: (target: NextTarget, project: OpenedProject | null, focus: FocusTarget) => void;
  onAskDiscard: (projectId: string) => void;
  onKeepDraft: (projectId: string) => void;
  onDismissDiscard: () => void;
  onDiscard: (projectId: string) => void;
  onDeclineToggle: (projectId: string, open: boolean) => void;
  reveal: (element: HTMLElement) => void;
};

export function ProjectCard(props: ProjectCardProps) {
  const { project } = props;
  const ui = project.stage === "matched" ? matchedUi(project) : STAGE_UI[project.stage];
  const headId = `project-${project.id}`;
  const back = (testId: TestId): FocusTarget => ({ kind: "control", testId, key: project.id });
  return (
    <article
      data-testid={project.stage === "draft" ? testIds.projectDraftCard : testIds.projectCard}
      data-testkey={project.id}
      aria-labelledby={headId}
      className={cn(CARD, "flex flex-col gap-2.5 p-4")}
    >
      <h2 id={headId} className="text-[17px] font-semibold leading-6">
        {project.title}
      </h2>
      <div className="flex flex-wrap items-center gap-2">
        <span
          data-testid={testIds.projectStage}
          className={cn("rounded-full px-2.5 py-0.5 text-[13px] font-semibold", ui.tone)}
        >
          {ui.chip}
        </span>
        <span className="rounded-full border border-border px-2.5 py-0.5 text-[13px] font-semibold text-foreground/80">
          {ui.privacy}
        </span>
        <span className="text-[13px] text-muted-foreground">{project.when}</span>
      </div>
      <p className="text-sm leading-5 text-foreground/80">{nextLine(project, props.vetting)}</p>
      {project.stage === "declined" ? (
        <details
          data-testid={testIds.projectDecline}
          open={props.declineOpen}
          onToggle={(event) => {
            const details = event.currentTarget;
            if (details.open !== props.declineOpen) props.onDeclineToggle(project.id, details.open);
            if (details.open && details.contains(document.activeElement)) props.reveal(details);
          }}
          className="group"
        >
          <summary className={cn(DISCLOSURE, FOCUS)}>
            <ChevronRight
              aria-hidden="true"
              className="size-4 transition-transform group-open:rotate-90"
            />
            Why it was declined and what to try next
          </summary>
          <div className="flex flex-col gap-1.5 pt-1 text-sm leading-5 text-foreground/80">
            <span>
              <strong>Why:</strong> {project.reason}
            </span>
            <span>
              <strong>What could fit:</strong> {project.nextStep}
            </span>
          </div>
        </details>
      ) : null}
      {props.confirming ? (
        <div
          data-testid={testIds.projectDraftDiscardConfirm}
          role="alertdialog"
          aria-label="Discard the draft?"
          tabIndex={-1}
          onKeyDown={(event) => {
            if (event.key !== "Escape") return;
            event.stopPropagation();
            props.onKeepDraft(project.id);
          }}
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) props.onDismissDiscard();
          }}
          className="flex flex-col gap-2.5 rounded-xl border border-destructive/40 bg-destructive/5 p-3 outline-none"
        >
          <span className="text-[15px] leading-[22px] text-destructive">
            Discard the draft “{project.title}”? Its title and description are deleted. This cannot
            be undone.
          </span>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.projectDraftDiscardNo}
              onClick={() => props.onKeepDraft(project.id)}
              className={cn(ACTION, OUTLINE)}
            >
              Keep the draft
            </Button>
            <Button
              type="button"
              data-testid={testIds.projectDraftDiscardYes}
              onClick={() => props.onDiscard(project.id)}
              className={cn(ACTION, DANGER)}
            >
              Discard the draft
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant={ui.needsAdmin ? "default" : "outline"}
            data-testid={ui.action}
            aria-describedby={headId}
            onClick={() => props.onOpen(ui.opens, project, back(ui.action))}
            className={cn(
              ACTION,
              "h-auto min-h-11 whitespace-normal py-2",
              ui.needsAdmin ? null : OUTLINE,
            )}
          >
            {ui.actionLabel}
          </Button>
          {project.stage === "matched" &&
          !project.briefPublished &&
          project.work.kind !== "brief-changed" ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.projectReadBrief}
              aria-describedby={headId}
              onClick={() => props.onOpen("brief", project, back(testIds.projectReadBrief))}
              className={cn(ACTION, OUTLINE)}
            >
              Read the brief
            </Button>
          ) : null}
          {project.stage === "draft" ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.projectDraftDiscard}
              onClick={() => props.onAskDiscard(project.id)}
              className={cn(ACTION, OUTLINE)}
            >
              Discard draft
            </Button>
          ) : null}
          {project.stage === "declined" && props.canStart ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.projectStartLike}
              aria-describedby={headId}
              onClick={() => props.onOpen("intake", null, back(testIds.projectStartLike))}
              className={cn(ACTION, OUTLINE)}
            >
              Start a project like this
            </Button>
          ) : null}
          {ui.publicCard ? (
            <Button
              type="button"
              variant="link"
              data-testid={testIds.projectCardLink}
              aria-label={`View the public card for ${project.title}`}
              onClick={() => props.onOpen("public-card", project, back(testIds.projectCardLink))}
              className={cn(ACTION, "px-1 text-foreground underline")}
            >
              View the public card
            </Button>
          ) : null}
        </div>
      )}
    </article>
  );
}
