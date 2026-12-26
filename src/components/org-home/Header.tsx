import { ChevronLeft, CircleUserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { testIds } from "./testids";
import { ACTION, OUTLINE } from "./ui";

export type HeaderProps = {
  phone: boolean;
  orgName: string | null;
  nav: "home" | "public-list" | "other" | null;
  back: boolean;
  backTo: string;
  busy: boolean;
  onBack: () => void;
  onHome: () => void;
  onPublicList: () => void;
  onAccount: () => void;
  onSignIn: () => void;
};

const NAV = "h-11 shrink-0 rounded-lg px-3 text-sm font-semibold whitespace-nowrap shadow-none";

function Brand({ phone }: { phone: boolean }) {
  return (
    <span
      className={cn(
        "shrink-0 font-bold tracking-[.02em] text-funds-ok",
        phone ? "text-[15px] leading-5" : "text-base",
      )}
    >
      ai4good
    </span>
  );
}

export function Header(props: HeaderProps) {
  const { phone, orgName, nav } = props;
  const label = orgName ? (
    <span
      className={cn(
        "min-w-0 truncate text-muted-foreground",
        phone ? "text-[13px] leading-[18px]" : "shrink text-sm",
      )}
    >
      {orgName}
    </span>
  ) : null;
  return (
    <header
      className={cn(
        "flex shrink-0 items-center border-b border-border bg-background",
        phone ? "h-[60px] gap-2.5 px-3" : "h-16 gap-3 px-8",
      )}
    >
      {phone ? (
        <>
          {props.back ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.headerBack}
              aria-label={`Back to ${props.backTo}`}
              disabled={props.busy}
              onClick={props.onBack}
              className={cn(ACTION, OUTLINE, "shrink-0 gap-1 pl-1.5 pr-2.5 text-sm")}
            >
              <ChevronLeft aria-hidden="true" />
              Back
            </Button>
          ) : null}
          <div className="flex min-w-0 flex-1 flex-col gap-px">
            <Brand phone />
            {label}
          </div>
          {nav !== null && !props.back ? (
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.navPublicList}
              disabled={props.busy}
              onClick={props.onPublicList}
              className={cn(ACTION, OUTLINE, "shrink-0 px-3 text-sm")}
            >
              Public projects
            </Button>
          ) : null}
        </>
      ) : (
        <>
          <Brand phone={false} />
          {label}
          <nav aria-label="Main" className="ml-4 flex flex-1 gap-1.5">
            {nav === null ? null : (
              <>
                <Button
                  type="button"
                  variant="ghost"
                  data-testid={testIds.navProjects}
                  aria-current={nav === "home" ? "page" : undefined}
                  disabled={props.busy}
                  onClick={props.onHome}
                  className={cn(NAV, nav === "home" ? "bg-muted" : "text-foreground/80")}
                >
                  Your projects
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  data-testid={testIds.navPublicList}
                  aria-current={nav === "public-list" ? "page" : undefined}
                  disabled={props.busy}
                  onClick={props.onPublicList}
                  className={cn(NAV, nav === "public-list" ? "bg-muted" : "text-foreground/80")}
                >
                  Public projects
                </Button>
              </>
            )}
          </nav>
        </>
      )}
      {orgName === null ? (
        <Button
          type="button"
          data-testid={testIds.headerSignIn}
          onClick={props.onSignIn}
          className={cn(ACTION, "shrink-0 text-sm")}
        >
          Sign in
        </Button>
      ) : (
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.accountButton}
          aria-haspopup="dialog"
          disabled={props.busy}
          onClick={props.onAccount}
          className={cn(ACTION, OUTLINE, "shrink-0 gap-1.5 px-3 text-sm")}
        >
          <CircleUserRound aria-hidden="true" />
          Account
        </Button>
      )}
    </header>
  );
}
