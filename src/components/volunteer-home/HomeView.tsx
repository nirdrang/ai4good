import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  answerByLine,
  cutoffLine,
  causesText,
  firstName,
  hoursText,
  initialsOf,
  matchedLine,
  skillKey,
  type Invitation,
} from "./model";
import type { OpenTarget, ReadyHome } from "./port";
import { NewTabLink, ProjectCard } from "./ProjectCard";
import { testIds } from "./testids";
import { CARD, CHIP, FOCUS, LABEL, MAIN, OUTLINE } from "./ui";

export type HomeViewProps = {
  home: ReadyHome;
  today: string;
  phone: boolean;
  banner: string | null;
  lockedNoteExpanded: boolean;
  onOpen: (target: OpenTarget) => void;
  onLocked: () => void;
  onProfile: () => void;
};

function InvitationCard(props: {
  invitation: Invitation;
  today: string;
  phone: boolean;
  onOpen: () => void;
}) {
  const { invitation } = props;
  if (invitation.projectStopped)
    return (
      <section
        data-testid={testIds.invitationCard}
        data-testkey={`inv-${invitation.projectId}`}
        aria-labelledby="vh-inv-title"
        className={cn(CARD, "flex flex-col gap-3 p-5")}
      >
        <span
          data-testid={testIds.invitationStatus}
          className="self-start rounded-full border border-border bg-muted px-2.5 py-1 text-[13px] font-bold text-foreground/80"
        >
          Invitation · project not going ahead
        </span>
        <h2 id="vh-inv-title" className="text-xl font-bold leading-[26px]">
          {invitation.title}
        </h2>
        <span className="text-[15px] text-foreground/80">
          {invitation.ngoName} · {invitation.cause}
        </span>
        <p className="text-[15px] leading-[22px]">
          You can no longer accept this invitation. You do not have to do anything.
        </p>
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.invitationOpen}
          onClick={props.onOpen}
          className={cn(OUTLINE, props.phone ? "self-stretch" : "self-start")}
        >
          Open the invitation
        </Button>
      </section>
    );
  return (
    <section
      data-testid={testIds.invitationCard}
      data-testkey={`inv-${invitation.projectId}`}
      aria-labelledby="vh-inv-title"
      className="flex flex-col gap-3 rounded-[14px] border-2 border-funds-ok bg-card p-5"
    >
      <span
        data-testid={testIds.invitationStatus}
        className="self-start rounded-full bg-funds-ok/15 px-2.5 py-1 text-[13px] font-bold text-funds-ok"
      >
        Invitation · waiting for your answer
      </span>
      <h2 id="vh-inv-title" className="text-xl font-bold leading-[26px]">
        {invitation.title}
      </h2>
      <span className="text-[15px] text-foreground/80">
        {invitation.ngoName} · {invitation.cause}
      </span>
      <p className="text-[15px] leading-[22px] text-foreground/80">{invitation.summary}</p>
      <ul aria-label="Skills the project needs" className="flex flex-wrap gap-1.5">
        {invitation.skills.map((skill) => (
          <li key={skill} className={CHIP}>
            {skill}
          </li>
        ))}
      </ul>
      <span data-testid={testIds.invitationAnswerBy} className="text-[15px] font-semibold">
        {answerByLine(invitation, props.today)}
      </span>
      <span data-testid={testIds.invitationCutoff} className="text-[15px] leading-[22px]">
        {cutoffLine(invitation)}
      </span>
      <span className="text-sm leading-5 text-muted-foreground">{matchedLine(invitation)}</span>
      <Button
        type="button"
        data-testid={testIds.invitationOpen}
        onClick={props.onOpen}
        className={cn(MAIN, props.phone ? "self-stretch" : "self-start")}
      >
        Read and answer the invitation
      </Button>
    </section>
  );
}

function EmptyCard(props: { email: string; onProfile: () => void }) {
  return (
    <section data-testid={testIds.homeEmpty} className={cn(CARD, "flex flex-col gap-2.5 p-5")}>
      <h2 className="text-lg font-bold leading-6">No project yet</h2>
      <p className="text-[15px] leading-[22px] text-foreground/80">
        ai4good reads each NGO's brief and matches a volunteer by hand. When we match you, the
        invitation shows here and we email you at {props.email}.
      </p>
      <p className="text-[15px] leading-[22px] text-foreground/80">
        We match on your skills, causes and hours, so keep your profile current.
      </p>
      <Button
        type="button"
        variant="outline"
        data-testid={testIds.homeEmptyEditProfile}
        onClick={props.onProfile}
        className={OUTLINE}
      >
        Check your profile
      </Button>
    </section>
  );
}

function Stat(props: { term: string; children: string }) {
  return (
    <div className="flex justify-between gap-3 text-sm leading-5">
      <dt className="text-muted-foreground">{props.term}</dt>
      <dd className="text-right font-bold">{props.children}</dd>
    </div>
  );
}

function ProfileCard(props: { home: ReadyHome; phone: boolean; onProfile: () => void }) {
  const { volunteer, profile } = props.home;
  return (
    <aside
      data-testid={testIds.profileCard}
      aria-labelledby="vh-profile-title"
      className={cn(
        CARD,
        "flex min-w-0 flex-col gap-3.5 p-5",
        props.phone ? null : "w-[340px] shrink-0",
      )}
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-funds-ok/15 text-[17px] font-bold text-funds-ok"
        >
          {initialsOf(volunteer.name)}
        </span>
        <div className="flex min-w-0 flex-col gap-0.5">
          <h2 id="vh-profile-title" className="text-[17px] font-bold leading-[22px]">
            {volunteer.name}
          </h2>
          <NewTabLink testId={testIds.profileGithub} href={volunteer.github.url}>
            {volunteer.github.url.replace(/^https?:\/\//, "")}
          </NewTabLink>
        </div>
      </div>
      <dl
        data-testid={testIds.profileGithubStats}
        className="flex flex-col gap-1.5 rounded-[10px] border border-border bg-muted/50 px-3 py-2.5"
      >
        <Stat term="Public repositories">{profile.github.publicRepos.toLocaleString("en-US")}</Stat>
        <Stat term="Recent GitHub activity">{profile.github.recentActivity}</Stat>
        <Stat term="Top languages">{profile.github.topLanguages.join(", ")}</Stat>
      </dl>
      <div className="flex flex-col gap-1.5">
        <span className={LABEL}>Skills</span>
        <ul data-testid={testIds.profileSkills} className="flex flex-wrap gap-1.5">
          {profile.skills.map((skill) => (
            <li
              key={skill}
              data-testid={testIds.profileSkill}
              data-testkey={skillKey(skill)}
              className={CHIP}
            >
              {skill}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-col gap-1.5">
        <span className={LABEL}>Causes</span>
        <span data-testid={testIds.profileCauses} className="text-sm leading-5">
          {causesText(profile.causes)}
        </span>
      </div>
      <div className="flex flex-col gap-0.5">
        <span className={LABEL}>Time you can give</span>
        <span data-testid={testIds.profileHours} className="text-sm">
          {hoursText(profile.hours)}
        </span>
      </div>
      {profile.bio.trim() ? (
        <p
          data-testid={testIds.profileBio}
          className="text-sm leading-5 text-foreground/80 [overflow-wrap:anywhere]"
        >
          {profile.bio}
        </p>
      ) : null}
      <span
        data-testid={testIds.profilePrivateNote}
        className="text-[13px] leading-[18px] text-muted-foreground"
      >
        Only ai4good sees this profile. It is not public.
      </span>
      <Button
        type="button"
        variant="outline"
        data-testid={testIds.profileEdit}
        onClick={props.onProfile}
        className={OUTLINE}
      >
        Edit your profile
      </Button>
    </aside>
  );
}

export function HomeView(props: HomeViewProps) {
  const { home, phone } = props;
  const { invitation, project } = home;
  return (
    <>
      {props.banner ? (
        <div
          data-testid={testIds.homeBanner}
          role="status"
          className="mb-4 rounded-xl border border-funds-ok/40 bg-funds-ok/10 px-3.5 py-3 text-[15px] leading-[22px] text-funds-ok"
        >
          {props.banner}
        </div>
      ) : null}
      <div className={cn("flex", phone ? "flex-col gap-4" : "items-start gap-6")}>
        <main className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <h1
              data-testid={testIds.homeHeading}
              tabIndex={-1}
              className={cn(
                "rounded font-bold",
                phone ? "text-2xl leading-[30px]" : "text-[28px] leading-[34px]",
                FOCUS,
              )}
            >
              Your work
            </h1>
            <p className="text-[15px] leading-[22px] text-muted-foreground">
              Hello, {firstName(home.volunteer.name)}. Your invitations and your project live here.
            </p>
          </div>
          {invitation ? (
            <InvitationCard
              invitation={invitation}
              today={props.today}
              phone={phone}
              onOpen={() => props.onOpen({ kind: "invitation", projectId: invitation.projectId })}
            />
          ) : null}
          {project ? (
            <ProjectCard
              project={project}
              phone={phone}
              lockedNoteExpanded={props.lockedNoteExpanded}
              onOpen={props.onOpen}
              onLocked={props.onLocked}
            />
          ) : null}
          {!invitation && !project ? (
            <EmptyCard email={home.volunteer.email} onProfile={props.onProfile} />
          ) : null}
        </main>
        <ProfileCard home={home} phone={phone} onProfile={props.onProfile} />
      </div>
    </>
  );
}
