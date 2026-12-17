import { useEffect, useMemo, useRef, useState } from "react";
import { awayTarget, VolunteerHomeScreen, type OpenTarget } from "@/components/volunteer-home";
import {
  openVolunteerWorld,
  volunteerHomeSelection,
  type VolunteerWorld,
} from "./volunteer-home-fixture-port";
import { VOLUNTEER_HOME_GIVEN } from "./volunteer-home-givens";
import { VOLUNTEER_TODAY } from "./volunteer-home-fixture-data";

const PLACEHOLDER: Record<
  OpenTarget["kind"],
  { title: string; text: (closed: boolean) => string }
> = {
  invitation: {
    title: "Invitation and consent",
    text: () =>
      "The invitation page is designed on its own canvas. There you read the NGO's brief, sign the first-project disclaimer once, and accept or decline. Pick an outcome to see how Your work changes.",
  },
  "prd-workspace": { title: "PRD workspace", text: prdText },
  "prd-answers": { title: "PRD workspace", text: prdText },
  "prd-read": { title: "PRD workspace", text: prdText },
  "ui-design": {
    title: "UI Design",
    text: () =>
      "UI Design has its own canvas. You design the screens there with the NGO, and you sign off each screen.",
  },
  "project-page": {
    title: "Project page",
    text: () =>
      "The project page has its own canvas. It is the public page of the project, the same for everyone.",
  },
};

function prdText(closed: boolean): string {
  return closed
    ? "The PRD is closed and read-only now. The PRD workspace has its own canvas."
    : "The PRD workspace has its own canvas. You write the PRD there with the AI, ask the NGO questions and read their answers.";
}

const MAIN = "h-11 rounded-[10px] bg-funds-ok px-[18px] text-[15px] font-semibold text-white";
const OUTLINE =
  "h-11 self-start rounded-[10px] border border-muted-foreground bg-background px-4 text-[15px] font-semibold";

function Placeholder({ target, world }: { target: OpenTarget; world: VolunteerWorld }) {
  const [read, setRead] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const prd =
    target.kind === "prd-workspace" || target.kind === "prd-answers" || target.kind === "prd-read";
  useEffect(() => {
    world.leftHome();
    if (prd) world.openPrd();
    heading.current?.focus();
  }, [world, prd]);
  const project = world.project();
  const closed = project?.step === "design";
  const answered =
    target.kind === "invitation" && world.invitation()?.projectId !== target.projectId;
  const back = () => history.back();
  return (
    <div
      data-testid="next-screen"
      className="m-4 flex flex-col gap-3 rounded-[14px] border border-dashed border-muted-foreground bg-background p-5 md:mx-auto md:mt-8 md:max-w-[720px]"
    >
      <span className="text-[13px] font-semibold text-muted-foreground">Another screen</span>
      <h1 ref={heading} tabIndex={-1} className="text-[22px] font-bold leading-7">
        {PLACEHOLDER[target.kind].title}
      </h1>
      <p className="text-[15px] leading-[22px] text-foreground/80">
        {answered
          ? "You already answered this invitation. Your work shows your answer."
          : PLACEHOLDER[target.kind].text(closed)}
      </p>
      {target.kind === "invitation" && !answered ? (
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-testid="next-screen-accept"
            className={MAIN}
            onClick={() => (world.accept(), back())}
          >
            Act as if I accepted
          </button>
          <button
            type="button"
            data-testid="next-screen-decline"
            className={OUTLINE}
            onClick={() => (world.decline(), back())}
          >
            Act as if I declined
          </button>
        </div>
      ) : null}
      {read ? (
        <p
          role="status"
          data-testid="next-screen-answers-read"
          className="text-[15px] font-semibold"
        >
          You read the NGO's answers. They no longer count as unread.
        </p>
      ) : null}
      {prd ? (
        <div className="flex flex-wrap gap-2">
          {project && project.questions.unread > 0 ? (
            <button
              type="button"
              data-testid="next-screen-read-answers"
              className={OUTLINE}
              onClick={() => {
                world.readAnswers();
                setRead(true);
                heading.current?.focus();
              }}
            >
              Act as if I read the answers
            </button>
          ) : null}
          {project && !closed ? (
            <button
              type="button"
              data-testid="next-screen-close-prd"
              className={OUTLINE}
              onClick={() => (world.closePrd(), back())}
            >
              Act as if I closed the PRD
            </button>
          ) : null}
        </div>
      ) : null}
      <button type="button" data-testid="next-screen-back" className={OUTLINE} onClick={back}>
        Back to Your work
      </button>
    </div>
  );
}

export function VolunteerHomeShell() {
  const [selection] = useState(volunteerHomeSelection);
  const world = useMemo(() => openVolunteerWorld(selection.scenario, selection.pace), [selection]);
  const [outside, setOutside] = useState(() => awayTarget(history.state));
  const [visit, setVisit] = useState(0);
  const away = outside !== null;

  useEffect(() => {
    document.body.classList.add("volunteer-home-shell");
    return () => document.body.classList.remove("volunteer-home-shell");
  }, []);

  useEffect(() => {
    if (!away) return;
    const popped = (event: PopStateEvent) => {
      setOutside(awayTarget(event.state));
      setVisit((count) => count + 1);
    };
    window.addEventListener("popstate", popped);
    return () => window.removeEventListener("popstate", popped);
  }, [away]);

  if (outside) return <Placeholder key={visit} target={outside} world={world} />;
  return (
    <VolunteerHomeScreen
      key={visit}
      port={world.port}
      today={VOLUNTEER_TODAY}
      startOn={visit === 0 ? VOLUNTEER_HOME_GIVEN[selection.scenario].startOn : "home"}
      focusHeading={visit > 0}
      onOpen={(target) => {
        setOutside(target);
        setVisit((count) => count + 1);
      }}
    />
  );
}
