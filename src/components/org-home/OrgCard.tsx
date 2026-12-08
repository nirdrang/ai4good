import { ChevronRight, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { initialsOf, websiteHref, type Logo, type OrgProfile, type Vetting } from "./model";
import { testIds } from "./testids";
import { ACTION, CARD, DISCLOSURE, FOCUS, OUTLINE } from "./ui";

const MARK_SIZE = {
  sm: "size-10 rounded-[10px] text-[15px]",
  md: "size-11 rounded-[10px] text-base",
  lg: "size-[52px] rounded-xl text-lg",
  xl: "size-16 rounded-xl text-[22px]",
} as const;

export function LogoMark({
  logo,
  name,
  size,
  testId,
  alt = "",
}: {
  logo: Logo | null;
  name: string;
  size: keyof typeof MARK_SIZE;
  testId?: string;
  alt?: string;
}) {
  if (logo)
    return (
      <img
        data-testid={testId}
        src={logo.src}
        alt={alt}
        className={cn(MARK_SIZE[size], "shrink-0 border border-border bg-background object-cover")}
      />
    );
  return (
    <span
      aria-hidden="true"
      className={cn(
        MARK_SIZE[size],
        "flex shrink-0 items-center justify-center bg-funds-ok/15 font-bold text-funds-ok",
      )}
    >
      {initialsOf(name)}
    </span>
  );
}

const VETTING: Readonly<Record<Vetting, { label: string; explain: string; tone: string }>> = {
  "not-vetted": {
    label: "Not vetted yet",
    explain:
      "You can start projects and use the planning chat now. ai4good checks your organisation's registration details. Once they are checked, you can publish projects and volunteers see the vetted mark on your cards.",
    tone: "bg-muted text-foreground",
  },
  "founder-vetted": {
    label: "Vetted by ai4good",
    explain:
      'ai4good checked your organisation\'s registration details. Volunteers see "Vetted by ai4good" on your cards.',
    tone: "bg-funds-ok/10 text-funds-ok",
  },
};

function VettingChip({ vetting }: { vetting: Vetting }) {
  return (
    <span
      data-testid={testIds.orgVetting}
      className={cn(
        "self-start rounded-full px-2.5 py-0.5 text-[13px] font-semibold",
        VETTING[vetting].tone,
      )}
    >
      {VETTING[vetting].label}
    </span>
  );
}

function Details({
  profile,
  vettingShown,
  onEdit,
}: {
  profile: OrgProfile;
  vettingShown: boolean;
  onEdit: () => void;
}) {
  return (
    <>
      <p className="text-sm leading-5 text-foreground/80">{profile.mission}</p>
      <p className="text-sm text-muted-foreground">{profile.country}</p>
      {profile.website ? (
        <a
          href={websiteHref(profile.website)}
          target="_blank"
          rel="noopener"
          className={cn(
            "inline-flex min-h-11 items-center gap-1 self-start text-sm underline",
            FOCUS,
          )}
        >
          {profile.website}
          <span className="sr-only"> (opens in a new tab)</span>
          <ExternalLink aria-hidden="true" className="size-3.5 shrink-0" />
        </a>
      ) : null}
      {vettingShown ? null : (
        <p className="text-sm leading-5 text-muted-foreground">
          {VETTING[profile.vetting].explain}
        </p>
      )}
      <Button
        type="button"
        variant="outline"
        data-testid={testIds.orgEdit}
        onClick={onEdit}
        className={cn(ACTION, OUTLINE, "self-start")}
      >
        Edit the profile
      </Button>
    </>
  );
}

export function OrgCard({
  profile,
  phone,
  onEdit,
  detailsOpen = false,
  onDetailsToggle,
}: {
  profile: OrgProfile;
  phone: boolean;
  onEdit: () => void;
  detailsOpen?: boolean;
  onDetailsToggle?: (open: boolean) => void;
}) {
  const identity = (
    <div className="flex items-center gap-3">
      <LogoMark logo={profile.logo} name={profile.name} size={phone ? "md" : "lg"} />
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <span className={cn("font-semibold", phone ? "text-base" : "text-base font-bold")}>
          {profile.name}
        </span>
        <VettingChip vetting={profile.vetting} />
      </div>
    </div>
  );
  if (phone)
    return (
      <section
        data-testid={testIds.orgCard}
        aria-label="Organisation profile"
        className={cn(CARD, "flex flex-col gap-2.5 p-3.5")}
      >
        {identity}
        <p className="text-sm leading-5 text-foreground/80">{VETTING[profile.vetting].explain}</p>
        <details
          data-testid={testIds.orgDetails}
          className="group"
          open={detailsOpen}
          onToggle={(event) => {
            const { open } = event.currentTarget;
            if (open !== detailsOpen) onDetailsToggle?.(open);
          }}
        >
          <summary className={cn(DISCLOSURE, FOCUS)}>
            <ChevronRight
              aria-hidden="true"
              className="size-4 transition-transform group-open:rotate-90"
            />
            Organisation profile
          </summary>
          <div className="flex flex-col gap-2 pt-1">
            <Details profile={profile} vettingShown onEdit={onEdit} />
          </div>
        </details>
      </section>
    );
  return (
    <aside
      data-testid={testIds.orgCard}
      aria-label="Organisation profile"
      className="flex w-80 shrink-0 flex-col gap-4"
    >
      <div className={cn(CARD, "flex flex-col gap-3 p-4")}>
        {identity}
        <Details profile={profile} vettingShown={false} onEdit={onEdit} />
      </div>
    </aside>
  );
}
