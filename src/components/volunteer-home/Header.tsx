import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { testIds } from "./testids";
import { FOCUS } from "./ui";

export type HeaderProps = {
  phone: boolean;
  signedIn: boolean;
  current: "home" | "profile" | null;
  onHome: () => void;
  onProfile: () => void;
  onAccount: () => void;
};

const BRAND = "text-base font-bold leading-5 tracking-[.02em] text-funds-ok";

function NavButton(props: { testId: string; on: boolean; onClick: () => void; children: string }) {
  return (
    <Button
      type="button"
      variant="ghost"
      data-testid={props.testId}
      aria-current={props.on ? "page" : undefined}
      onClick={props.onClick}
      className={cn(
        "h-10 rounded-lg px-3.5 text-[15px] font-semibold",
        props.on ? "bg-funds-ok/15 text-funds-ok hover:bg-funds-ok/20" : "text-foreground/80",
        FOCUS,
      )}
    >
      {props.children}
    </Button>
  );
}

export function Header(props: HeaderProps) {
  const { phone, signedIn } = props;
  const brand = (
    <>
      <span className={BRAND}>ai4good</span>
      {phone ? (
        <span className="text-[13px] leading-[18px] text-muted-foreground">Volunteer</span>
      ) : null}
    </>
  );
  return (
    <header
      className={cn(
        "sticky top-0 z-40 flex shrink-0 items-center gap-3 border-b border-border bg-background",
        phone ? "h-[60px] pl-4 pr-3" : "h-16 px-8",
      )}
    >
      {signedIn ? (
        <button
          type="button"
          data-testid={testIds.headerHome}
          aria-label="ai4good, Your work"
          onClick={props.onHome}
          className={cn(
            "flex min-h-11 shrink-0 cursor-pointer flex-col justify-center gap-px rounded text-left",
            FOCUS,
          )}
        >
          {brand}
        </button>
      ) : (
        <div className="flex shrink-0 flex-col gap-px">{brand}</div>
      )}
      {phone ? (
        <span className="flex-1" />
      ) : (
        <>
          <span className="text-sm text-muted-foreground">Volunteer</span>
          <nav aria-label="Main" className="ml-4 flex flex-1 gap-1.5">
            {signedIn ? (
              <>
                <NavButton
                  testId={testIds.navWork}
                  on={props.current === "home"}
                  onClick={props.onHome}
                >
                  Your work
                </NavButton>
                <NavButton
                  testId={testIds.navProfile}
                  on={props.current === "profile"}
                  onClick={props.onProfile}
                >
                  Your profile
                </NavButton>
              </>
            ) : null}
          </nav>
        </>
      )}
      {signedIn ? (
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.accountButton}
          aria-haspopup="dialog"
          onClick={props.onAccount}
          className={cn(
            "h-11 shrink-0 gap-1.5 rounded-[10px] border-muted-foreground px-3 text-sm font-semibold shadow-none [&_svg]:size-[18px]",
            FOCUS,
          )}
        >
          <UserRound aria-hidden="true" />
          Account
        </Button>
      ) : null}
    </header>
  );
}
