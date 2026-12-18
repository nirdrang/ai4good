import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { initialsOf, type Viewer } from "./model";
import { testIds } from "./testids";
import { FOCUS } from "./ui";

export type HeaderProps = {
  phone: boolean;
  viewer: Viewer | null;
  busy: boolean;
  onMyProjects: (from: "home-link" | "nav") => void;
  onPublicProjects: () => void;
  onAccount: () => void;
};

const WORDMARK = "text-base font-bold tracking-[.02em] text-funds-ok";

export function Header({ phone, viewer, busy, ...on }: HeaderProps) {
  const nav = cn(
    "h-11 whitespace-nowrap rounded-[10px] font-semibold text-foreground shadow-none",
    phone ? "px-2 text-sm" : "px-3 text-[15px]",
    FOCUS,
  );
  return (
    <header
      className={cn(
        "flex h-16 shrink-0 items-center border-b border-border bg-background",
        phone ? "gap-2 px-3" : "gap-4 px-8",
      )}
    >
      {viewer ? (
        <>
          <Button
            type="button"
            variant="ghost"
            data-testid={testIds.homeLink}
            aria-label="ai4good home: My projects"
            disabled={busy}
            onClick={() => on.onMyProjects("home-link")}
            className={cn("h-11 px-1 hover:bg-transparent", WORDMARK, FOCUS)}
          >
            ai4good
          </Button>
          <nav
            aria-label="Main"
            className={cn("flex min-w-0 flex-1 gap-1", phone ? "ml-1" : "ml-4")}
          >
            <Button
              type="button"
              variant="ghost"
              data-testid={testIds.navMyProjects}
              disabled={busy}
              onClick={() => on.onMyProjects("nav")}
              className={nav}
            >
              My projects
            </Button>
            <Button
              type="button"
              variant="ghost"
              data-testid={testIds.navPublicProjects}
              disabled={busy}
              onClick={on.onPublicProjects}
              className={nav}
            >
              Public projects
            </Button>
          </nav>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.accountButton}
            aria-label={`Account: ${viewer.name}`}
            aria-haspopup="dialog"
            disabled={busy}
            onClick={on.onAccount}
            className={cn(
              "size-11 shrink-0 rounded-full border-muted-foreground bg-funds-ok/10 p-0 text-[15px] font-bold text-funds-ok shadow-none",
              FOCUS,
            )}
          >
            {initialsOf(viewer.name)}
          </Button>
        </>
      ) : (
        <span className={WORDMARK}>ai4good</span>
      )}
    </header>
  );
}
