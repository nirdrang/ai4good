import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useBackCloses } from "@/components/discovery/use-back-closes";
import { useCreditBook } from "@/components/ngo-credit/credit-book";
import { creditRowId, CreditSections } from "@/components/ngo-credit/CreditSections";
import { findProject } from "@/components/ngo-credit/model";
import type { Direction } from "@/components/ngo-credit/port";
import { ProjectCreditPage } from "@/components/ngo-credit/ProjectCreditPage";
import { testIds } from "@/components/ngo-credit/testids";
import { SettingsGroup, SettingsItem, SettingsPage, SettingsRow } from "./SettingsPage";

export type NgoSettingsProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  trigger?: ReactNode;
  name: string;
  email: string;
  organisation: string;
  form?: "setup" | "edit" | null;
  dirty?: boolean;
  signOutTestId?: string;
  onOrgProfile: () => void;
  onSignOut: () => void;
};

type CreditPage = {
  readonly projectId: string;
  readonly direction: Direction;
  readonly cents: number | null;
  readonly returnTo: string | null;
};

export function NgoSettings({ form = null, dirty = false, ...props }: NgoSettingsProps) {
  const { open } = props;
  const book = useCreditBook();
  const openBook = book?.open;
  const dismiss = book?.dismiss;
  const [page, setPage] = useState<CreditPage | null>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const leftRow = useRef<string | null>(null);

  const credit = book?.load.kind === "ready" ? book.load.credit : null;
  const project = credit && page ? findProject(credit, page.projectId) : null;

  useEffect(() => {
    if (!open || !openBook || !dismiss) return;
    openBook();
    return () => {
      dismiss();
      setPage(null);
    };
  }, [open, openBook, dismiss]);

  useLayoutEffect(() => {
    if (page && !project) setPage(null);
    if (page || !leftRow.current) return;
    const row = document.getElementById(creditRowId(leftRow.current));
    leftRow.current = null;
    row?.focus({ preventScroll: true });
    row?.scrollIntoView({ block: "center" });
  }, [page, project]);

  function openPage(next: CreditPage) {
    dismiss?.();
    setPage(next);
  }

  function closePage() {
    dismiss?.();
    leftRow.current = page?.projectId ?? null;
    setPage(null);
  }

  useBackCloses(project !== null, closePage);

  const warn = form !== null && dirty;
  return (
    <SettingsPage
      open={open}
      onOpenChange={(next) => (!next && project ? closePage() : props.onOpenChange(next))}
      trigger={props.trigger}
      testId="account-dialog"
      closeTestId="account-close"
      closeLabel={warn ? "Keep editing" : "Back"}
      initialFocus={warn || form === "setup" ? "account-close" : undefined}
      name={props.name}
      detail={`${props.organisation} · Admin`}
      page={
        book && credit && project && page
          ? {
              title: "Project credit",
              titleRef,
              closeTestId: testIds.back,
              content: (
                <ProjectCreditPage
                  key={`${project.id} ${project.deleted}`}
                  book={book}
                  credit={credit}
                  project={project}
                  startWith={project.deleted ? "back" : page.direction}
                  startCents={project.deleted ? null : page.cents}
                  returnTo={page.returnTo}
                  headingRef={titleRef}
                  onOpenProject={(projectId, direction, cents) =>
                    openPage({
                      projectId,
                      direction,
                      cents,
                      returnTo: direction === "back" ? project.id : null,
                    })
                  }
                />
              ),
            }
          : null
      }
    >
      {book ? (
        <CreditSections
          book={book}
          onOpenProject={(projectId) =>
            openPage({ projectId, direction: "add", cents: null, returnTo: null })
          }
        />
      ) : null}
      <SettingsGroup label="Account" plain>
        <SettingsItem label="Email" value={props.email} />
        <SettingsItem label="Privacy" value="Your name and email are not shown to volunteers" />
      </SettingsGroup>
      {form === null ? (
        <SettingsGroup label="Organisation">
          <SettingsRow testId="account-org-profile" onClick={props.onOrgProfile}>
            Organisation profile
          </SettingsRow>
        </SettingsGroup>
      ) : (
        <p
          data-testid="account-on-profile"
          className="m-0 px-1 text-sm leading-5 text-muted-foreground"
        >
          {`Your organisation profile is open on this page. ${warn ? "Keep editing" : "Back"} returns you to it.`}
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        {warn ? (
          <p
            id="account-unsaved-note"
            data-testid="account-unsaved-note"
            className="m-0 px-1 text-sm leading-5 text-destructive"
          >
            Signing out now discards the changes you have not saved.
          </p>
        ) : null}
        <SettingsGroup>
          <SettingsRow
            testId={props.signOutTestId ?? "account-sign-out"}
            danger
            describedBy={warn ? "account-unsaved-note" : undefined}
            onClick={props.onSignOut}
          >
            {warn ? "Discard changes and sign out" : "Sign out"}
          </SettingsRow>
        </SettingsGroup>
      </div>
    </SettingsPage>
  );
}
