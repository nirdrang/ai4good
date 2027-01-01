import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { DeclineFold } from "../org-home/DeclineFold";
import { EDIT_DECLINED, publicPlace } from "./model";
import type { ProjectId } from "./port";
import { testIds } from "./testids";
import {
  actionRow,
  BUTTON,
  CARD,
  CARD_TITLE,
  CHIP,
  CHIP_DECLINED,
  CHIP_INTAKE,
  HEADING,
  LEAD,
  LINK_BUTTON,
  MAIN,
  OUTLINE,
  PRIMARY,
  SMALL,
  type ViewProps,
} from "./ui";

export function ProjectsHome({
  state,
  actions,
  phone,
  onPastChat,
}: ViewProps & { onPastChat: (projectId: ProjectId) => void }) {
  const draftTitle = state.draft.title.trim() || "Untitled draft";
  const { confirmingDiscard, homeNotice } = state;
  const saved =
    typeof homeNotice !== "string" &&
    state.projects.find((project) => project.id === homeNotice.saved);
  const notice = saved
    ? `Saved. The ${publicPlace(saved)} for “${saved.title}” is updated.`
    : typeof homeNotice === "string" && homeNotice;
  const { keepDraft } = actions;
  useEffect(() => {
    if (!confirmingDiscard) return;
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") keepDraft();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [confirmingDiscard, keepDraft]);
  return (
    <div className={MAIN}>
      <div className="flex flex-col gap-1.5">
        <h2 tabIndex={-1} className={HEADING}>
          Your projects
        </h2>
        <p className={LEAD}>Projects of {state.viewer?.orgName}.</p>
      </div>
      {notice ? (
        <p
          data-testid={testIds.homeNotice}
          role="status"
          className="m-0 rounded-xl border border-green-600 bg-green-50 px-3.5 py-3 text-[15px] leading-[22px] font-semibold text-green-900 wrap-anywhere"
        >
          {notice}
        </p>
      ) : null}
      {state.hasDraft ? (
        <>
          <div data-testid={testIds.projectDraftCard} className={CARD}>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`${CHIP} bg-secondary text-secondary-foreground`}>
                Draft · private
              </span>
              <span className="text-[13px] text-muted-foreground">
                {state.save === "saving" ? "Saving…" : "Saved automatically"}
              </span>
            </div>
            <span className={CARD_TITLE}>{draftTitle}</span>
            <span className={SMALL}>
              Only your organisation's admins can see a draft. Nothing is public until you post it.
            </span>
            {state.confirmingDiscard ? (
              <div
                data-testid={testIds.projectDraftDiscardConfirm}
                role="alertdialog"
                aria-label="Discard the draft?"
                tabIndex={-1}
                onKeyDown={(event) => {
                  if (event.key !== "Tab") return;
                  const buttons = [...event.currentTarget.querySelectorAll("button")];
                  const at = buttons.indexOf(document.activeElement as HTMLButtonElement);
                  const next = event.shiftKey
                    ? (at <= 0 ? buttons.length : at) - 1
                    : (at + 1) % buttons.length;
                  event.preventDefault();
                  buttons[next]?.focus();
                }}
                className="flex flex-col gap-2.5 rounded-xl border border-red-300 bg-red-50 p-3 outline-none"
              >
                <span className="text-[15px] leading-[22px] text-red-900 wrap-anywhere">
                  Discard the draft “{draftTitle}”? Its title and description are deleted. This
                  cannot be undone.
                </span>
                <div className={actionRow(phone)}>
                  <Button
                    type="button"
                    variant="outline"
                    data-testid={testIds.projectDraftDiscardNo}
                    onClick={actions.keepDraft}
                    className={cn(BUTTON, OUTLINE)}
                  >
                    Keep the draft
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    data-testid={testIds.projectDraftDiscardYes}
                    onClick={actions.discard}
                    className={BUTTON}
                  >
                    Discard the draft
                  </Button>
                </div>
              </div>
            ) : (
              <div className={actionRow(phone)}>
                <Button
                  type="button"
                  data-testid={testIds.projectDraftContinue}
                  onClick={actions.continueDraft}
                  className={BUTTON}
                >
                  Continue the draft
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  data-testid={testIds.projectDraftDiscard}
                  onClick={actions.askDiscard}
                  className={cn(BUTTON, OUTLINE)}
                >
                  Discard draft
                </Button>
              </div>
            )}
          </div>
          <span className={SMALL}>
            You can work on one draft at a time. Post or discard it to start another project.
          </span>
        </>
      ) : null}
      {state.projects.map((project) => (
        <div
          key={project.id}
          data-testid={testIds.projectCard}
          data-testkey={project.id}
          className={CARD}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className={project.decline ? CHIP_DECLINED : CHIP_INTAKE}>
              {project.decline ? "Not a fit" : "Planning chat in progress"}
            </span>
            <span className="text-[13px] text-muted-foreground">
              {project.decline ? project.decline.when : "Public card posted"}
            </span>
          </div>
          <span className={CARD_TITLE}>{project.title}</span>
          {project.decline ? (
            <DeclineFold reason={project.decline.reason} nextStep={project.decline.nextStep} />
          ) : null}
          <div className={actionRow(phone)}>
            {project.decline ? (
              <Button
                type="button"
                variant="outline"
                data-testid={testIds.projectReadChat}
                aria-label={`Read the past planning chat for ${project.title}`}
                onClick={() => onPastChat(project.id)}
                className={cn(BUTTON, OUTLINE)}
              >
                Read the past planning chat
              </Button>
            ) : (
              <Button
                type="button"
                data-testid={testIds.projectContinueDiscovery}
                aria-label={`Continue the planning chat for ${project.title}`}
                onClick={() => actions.openProject(project.id)}
                className={BUTTON}
              >
                Continue the planning chat
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.projectEditCard}
              aria-label={`${project.decline ? EDIT_DECLINED : "Edit the public card"} for ${project.title}`}
              onClick={() => actions.editCard(project.id)}
              className={cn(BUTTON, OUTLINE)}
            >
              {project.decline ? EDIT_DECLINED : "Edit the public card"}
            </Button>
          </div>
        </div>
      ))}
      {!state.hasDraft && state.projects.length === 0 ? (
        <div
          data-testid={testIds.projectsEmpty}
          className="flex flex-col gap-2 rounded-[14px] border border-dashed border-muted-foreground/60 bg-card px-4 py-5"
        >
          <span className="text-[17px] font-semibold">No projects yet</span>
          <span className="text-[15px] leading-[22px] text-muted-foreground">
            Describe what you need. You check and post a public card, then a free, private chat with
            our AI turns it into a brief that a volunteer can build from.
          </span>
        </div>
      ) : null}
      {!state.hasDraft ? (
        <>
          {state.discarded ? (
            <p
              data-testid={testIds.projectDraftDiscarded}
              role="status"
              className="m-0 text-[15px] leading-[22px] text-foreground/80"
            >
              Draft discarded.
            </p>
          ) : null}
          <Button
            type="button"
            variant={state.projects.length > 0 ? "outline" : "default"}
            data-testid={testIds.projectsStartButton}
            onClick={actions.form}
            className={cn(
              PRIMARY,
              state.projects.length > 0 && "border-foreground bg-background shadow-none",
              !phone && "self-start",
            )}
          >
            Start a new project
          </Button>
        </>
      ) : null}
      {phone ? (
        <Button
          type="button"
          variant="link"
          data-testid={testIds.homePublicList}
          onClick={actions.list}
          className={LINK_BUTTON}
        >
          See the public project list
        </Button>
      ) : null}
    </div>
  );
}
