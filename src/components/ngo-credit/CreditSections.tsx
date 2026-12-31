import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";
import { SettingsItem } from "@/components/account/SettingsPage";
import { cn } from "@/lib/utils";
import { isWaiting, type CreditBook } from "./credit-book";
import { ABOUT_CREDIT, donatedEmptyText, draftNote, leftText, money, wholeCents } from "./model";
import { MoveNotice } from "./MoveNotice";
import type { Credit, ProjectCredit } from "./port";
import { testIds } from "./testids";
import { FOCUS, FOCUS_INSET, LOCKED, SECONDARY_BUTTON, TEXT } from "./ui";

export function creditRowId(projectId: string): string {
  return `credit-project-${projectId}`;
}

export function CreditSections({
  book,
  onOpenProject,
}: {
  book: CreditBook;
  onOpenProject: (projectId: string) => void;
}) {
  switch (book.load.kind) {
    case "loading":
      return (
        <p data-testid={testIds.loading} role="status" className={cn(TEXT, "px-1")}>
          Loading your credit…
        </p>
      );
    case "failed":
      return <LoadFailed text="Your credit did not load." onRetry={book.open} />;
    case "ready":
      return (
        <>
          {book.load.update === "done" ? null : (
            <LoadFailed
              text="Your credit did not update. The amounts below may be old."
              retrying={book.load.update === "retrying"}
              locked={isWaiting(book.current)}
              onRetry={book.open}
            />
          )}
          <OrganisationCredit credit={book.load.credit} />
          <ProjectsCredit book={book} credit={book.load.credit} onOpenProject={onOpenProject} />
        </>
      );
  }
}

function LoadFailed({
  text,
  retrying = false,
  locked = false,
  onRetry,
}: {
  text: string;
  retrying?: boolean;
  locked?: boolean;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-col items-start gap-2 px-1">
      <p data-testid={testIds.loadFailed} role="alert" className="m-0! text-[15px]">
        {text}
      </p>
      <button
        type="button"
        data-testid={testIds.loadRetry}
        aria-disabled={retrying || locked}
        onClick={onRetry}
        className={cn(SECONDARY_BUTTON, FOCUS, LOCKED)}
      >
        <span className="text-[15px] font-semibold">
          {retrying ? "Trying again…" : "Try again"}
        </span>
      </button>
    </div>
  );
}

function Section({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-1.5">
      <p className="m-0! px-1 text-[13px] font-semibold leading-5 text-muted-foreground">{label}</p>
      {children}
    </section>
  );
}

function OrganisationCredit({ credit }: { credit: Credit }) {
  const empty = donatedEmptyText(credit);
  return (
    <Section label="Organisation credit">
      <div className="flex flex-col gap-3 p-1">
        <SettingsItem
          testId={testIds.donated}
          label="Donated by ai4good"
          value={`${money(wholeCents(credit.donatedMicros))} not yet given to a project`}
        />
        <SettingsItem
          testId={testIds.bought}
          label="Credit you bought"
          value={`${money(wholeCents(credit.boughtMicros))} · you can buy credit here once payments open`}
        />
      </div>
      <p className={cn(TEXT, "px-1")}>{ABOUT_CREDIT}</p>
      {empty ? (
        <p data-testid={testIds.donatedEmpty} className={cn(TEXT, "px-1")}>
          {empty}
        </p>
      ) : null}
    </Section>
  );
}

function ProjectsCredit({
  book,
  credit,
  onOpenProject,
}: {
  book: CreditBook;
  credit: Credit;
  onOpenProject: (projectId: string) => void;
}) {
  const { current } = book;
  const drafts = draftNote(credit.drafts);
  const hasProjects = credit.projects.length > 0;
  return (
    <Section label="Project credit">
      {hasProjects ? (
        <p className={cn(TEXT, "px-1 pb-1")}>
          Choose a project to add credit or move unused credit back.
        </p>
      ) : null}
      {current.kind === "idle" ? null : (
        <MoveNotice
          book={book}
          credit={credit}
          returnFocus={() => document.getElementById(creditRowId(current.order.projectId))?.focus()}
        />
      )}
      {hasProjects ? (
        <div
          data-testid={testIds.projectList}
          className="flex flex-col divide-y divide-border overflow-hidden rounded-[14px] border border-border bg-background"
        >
          {credit.projects.map((project) => (
            <ProjectRow
              key={project.id}
              project={project}
              locked={isWaiting(current)}
              onOpen={() => onOpenProject(project.id)}
            />
          ))}
        </div>
      ) : (
        <p data-testid={testIds.projectsEmpty} className="m-0! p-1 text-[15px] leading-[22px]">
          No project can hold credit yet. When you post a request, it becomes a project here and you
          can give it credit.
        </p>
      )}
      {drafts ? (
        <p data-testid={testIds.draftNote} className={cn(TEXT, "px-1 pt-1")}>
          {drafts}
        </p>
      ) : null}
    </Section>
  );
}

function ProjectRow({
  project,
  locked,
  onOpen,
}: {
  project: ProjectCredit;
  locked: boolean;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      id={creditRowId(project.id)}
      data-testid={testIds.project}
      data-testkey={project.id}
      aria-disabled={locked}
      onClick={locked ? undefined : onOpen}
      className={cn(
        "flex min-h-[60px] w-full items-center gap-3 px-4 py-2.5 text-left hover:bg-muted/60 focus-visible:rounded-[13px]",
        FOCUS_INSET,
        LOCKED,
      )}
    >
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[15px] font-semibold leading-[22px]">{project.title}</span>
        <span className="text-sm leading-[22px] text-muted-foreground">{leftText(project)}</span>
      </span>
      <ChevronRight aria-hidden="true" className="size-[18px] shrink-0 text-muted-foreground" />
    </button>
  );
}
