import { ChevronLeft, CircleUserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { NavItem } from "./navigation";
import { testIds } from "./testids";
import { ACTION, OUTLINE } from "./ui";

export type HeaderProps = {
  phone: boolean;
  who: string;
  nav: readonly NavItem[];
  backLabel: string;
  signedIn: boolean;
  onBack: () => void;
  onNav: (item: NavItem) => void;
  onAccount: () => void;
  onSignIn: () => void;
};

const NAV =
  "h-11 shrink-0 rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap shadow-none text-foreground/80";

export function Header(props: HeaderProps) {
  const { phone } = props;
  return (
    <header
      className={cn(
        "flex items-center border-b border-border bg-background",
        phone ? "min-h-[60px] gap-2.5 px-3 py-2" : "min-h-16 gap-3.5 px-8 py-2.5",
      )}
    >
      {phone ? (
        <>
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.headerBack}
            aria-label={props.backLabel}
            onClick={props.onBack}
            className={cn(ACTION, OUTLINE, "shrink-0 gap-1 pl-1.5 pr-2.5 text-sm")}
          >
            <ChevronLeft aria-hidden="true" />
            Back
          </Button>
          <div className="flex min-w-0 flex-1 flex-col gap-px">
            <span className="text-[15px] font-bold leading-5 tracking-[.02em] text-funds-ok">
              ai4good
            </span>
            <span className="truncate text-[13px] leading-[18px] text-muted-foreground">
              {props.who}
            </span>
          </div>
        </>
      ) : (
        <>
          <span className="shrink-0 text-base font-bold tracking-[.02em] text-funds-ok">
            ai4good
          </span>
          <span className="min-w-0 shrink truncate text-sm text-muted-foreground">{props.who}</span>
          <nav aria-label="Main" className="ml-4 flex flex-1 gap-1.5">
            {props.nav.map((item) => (
              <Button
                key={item.testId}
                type="button"
                variant="ghost"
                data-testid={item.testId}
                onClick={() => props.onNav(item)}
                className={NAV}
              >
                {item.label}
              </Button>
            ))}
          </nav>
        </>
      )}
      {props.signedIn ? (
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.accountButton}
          aria-haspopup="dialog"
          onClick={props.onAccount}
          className={cn(ACTION, OUTLINE, "shrink-0 gap-1.5 px-3 text-sm")}
        >
          <CircleUserRound aria-hidden="true" />
          Account
        </Button>
      ) : (
        <Button
          type="button"
          data-testid={testIds.headerSignIn}
          onClick={props.onSignIn}
          className={cn(ACTION, "shrink-0 text-sm")}
        >
          Sign in
        </Button>
      )}
    </header>
  );
}
