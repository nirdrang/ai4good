import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { byAdminNeed, draftProject, type OrgProfile, type ProjectSummary } from "./model";
import type { FocusTarget, NextTarget, OpenedProject } from "./navigation";
import { OrgCard } from "./OrgCard";
import { ProjectCard } from "./ProjectCard";
import { testIds } from "./testids";
import { ACTION, CARD, FOCUS, MAIN_ACTION, OUTLINE } from "./ui";

export type HomeViewProps = {
  profile: OrgProfile;
  projects: readonly ProjectSummary[];
  phone: boolean;
  banner: string | null;
  draftDiscarded: boolean;
  confirmDiscard: string | null;
  openDeclines: readonly string[];
  detailsOpen: boolean;
  onDetailsToggle: (open: boolean) => void;
  onEdit: () => void;
  onOpen: (target: NextTarget, project: OpenedProject | null, focus: FocusTarget) => void;
  onAskDiscard: (projectId: string) => void;
  onKeepDraft: (projectId: string) => void;
  onDismissDiscard: () => void;
  onDiscard: (projectId: string) => void;
  onDeclineToggle: (projectId: string, open: boolean) => void;
  reveal: (element: HTMLElement) => void;
};

export function SavedBanner({ text }: { text: string }) {
  return (
    <div
      data-testid={testIds.profileSavedBanner}
      role="status"
      className="flex items-start gap-2 rounded-xl border border-funds-ok/40 bg-funds-ok/10 px-3.5 py-3 text-[15px] leading-[22px] text-funds-ok"
    >
      <Check aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <span>{text}</span>
    </div>
  );
}

export function HomeView(props: HomeViewProps) {
  const { profile, projects, phone } = props;
  const draft = draftProject(projects);
  const start = (focus: FocusTarget) => props.onOpen("intake", null, focus);
  const startFocus: FocusTarget = { kind: "control", testId: testIds.projectsStartButton };
  return (
    <div className={cn("flex", phone ? "flex-col" : "items-start gap-8")}>
      <div className="flex min-w-0 flex-1 flex-col gap-4">
        {props.banner ? <SavedBanner text={props.banner} /> : null}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1.5">
            <h1
              data-testid={testIds.homeHeading}
              tabIndex={-1}
              className={cn("text-2xl font-bold leading-[30px]", FOCUS)}
            >
              Your projects
            </h1>
            <p className="text-[15px] leading-[22px] text-muted-foreground">
              Projects of {profile.name}.
            </p>
            {draft ? (
              <p
                data-testid={testIds.projectsDraftNote}
                className="text-sm leading-5 text-foreground/80"
              >
                To start a new project, post or discard your draft “{draft.title}” first.
              </p>
            ) : null}
          </div>
          {!draft && projects.length > 0 ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.projectsStartButton}
              onClick={() => start(startFocus)}
              className={cn(ACTION, OUTLINE)}
            >
              Start a new project
            </Button>
          ) : null}
        </div>
        {props.draftDiscarded ? (
          <span
            data-testid={testIds.projectDraftDiscarded}
            role="status"
            className="text-sm leading-5 text-funds-ok"
          >
            Draft discarded. You can start a new project.
          </span>
        ) : null}

        {phone ? (
          <OrgCard
            profile={profile}
            phone
            onEdit={props.onEdit}
            detailsOpen={props.detailsOpen}
            onDetailsToggle={props.onDetailsToggle}
          />
        ) : null}

        {projects.length === 0 ? (
          <div
            data-testid={testIds.projectsEmpty}
            className={cn(CARD, "flex flex-col gap-3.5 p-[18px]")}
          >
            <h2 className="text-lg font-bold leading-6">No projects yet</h2>
            <ol className="flex list-decimal flex-col gap-2 pl-[22px] text-[15px] leading-[22px] text-foreground/80">
              <li>
                Describe one problem your organisation has. Its title and description become a
                public card.
              </li>
              <li>
                A private chat with the AI asks about it, one step at a time. It is free during the
                pilot.
              </li>
              <li>The chat ends with a brief: what to build and why, ready for a volunteer.</li>
            </ol>
            <Button
              type="button"
              data-testid={testIds.projectsStartButton}
              onClick={() => start(startFocus)}
              className={cn(MAIN_ACTION, "self-start")}
            >
              Start your first project
            </Button>
          </div>
        ) : (
          byAdminNeed(projects, profile.vetting).map((project) => (
            <ProjectCard
              key={project.id}
              project={project}
              vetting={profile.vetting}
              confirming={props.confirmDiscard === project.id}
              declineOpen={props.openDeclines.includes(project.id)}
              canStart={!draft}
              onOpen={props.onOpen}
              onAskDiscard={props.onAskDiscard}
              onKeepDraft={props.onKeepDraft}
              onDismissDiscard={props.onDismissDiscard}
              onDiscard={props.onDiscard}
              onDeclineToggle={props.onDeclineToggle}
              reveal={props.reveal}
            />
          ))
        )}
      </div>

      {phone ? null : <OrgCard profile={profile} phone={false} onEdit={props.onEdit} />}
    </div>
  );
}
