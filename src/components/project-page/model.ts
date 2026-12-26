export type Viewer = "ngo-admin" | "volunteer" | "platform-admin" | "public";

export type Stage = "looking" | "prd" | "design";

export type Priority = "must" | "should" | "could";

export type RequirementStatus = "not-started" | "in-progress" | "done";

export type Waiting = { readonly count: number; readonly oldestAskedAt: string } | null;

export type PrdWorkspace =
  | { readonly state: "not-started" }
  | {
      readonly state: "open";
      readonly topicsAgreed: number;
      readonly topicsTotal: number;
      readonly waiting: Waiting;
    }
  | { readonly state: "closed"; readonly closedAt: string };

export type DesignWorkspace =
  | { readonly state: "locked" }
  | {
      readonly state: "open";
      readonly screensSignedOff: number;
      readonly screensTotal: number;
      readonly waiting: Waiting;
    };

export type Workspaces = {
  readonly role: "ngo-admin" | "volunteer";
  readonly adminName: string;
  readonly prd: PrdWorkspace;
  readonly design: DesignWorkspace;
};

export type ProjectIdentity = {
  readonly title: string;
  readonly ngo: {
    readonly name: string;
    readonly initials: string;
    readonly country: string;
    readonly vetted: boolean;
  };
  readonly volunteer: {
    readonly name: string;
    readonly github: string;
    readonly acceptedAt: string;
  } | null;
  readonly repoUrl: string | null;
  readonly size: string;
  readonly causes: readonly string[];
  readonly need: { readonly text: string; readonly postedAt: string; readonly urgency: string };
};

export type Requirement = {
  readonly title: string;
  readonly priority: Priority;
  readonly status: RequirementStatus;
};

export type ReferenceFile = {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly sizeBytes: number;
  readonly addedAt: string;
  readonly description: string;
};

export type ProjectPageView = {
  readonly project: ProjectIdentity;
  readonly stage: Stage;
  readonly requirements: readonly Requirement[] | null;
  readonly files: readonly ReferenceFile[];
  readonly canOpenFiles: boolean;
  readonly workspaces: Workspaces | null;
};

export function publicProjection(view: ProjectPageView): ProjectPageView {
  return { ...view, canOpenFiles: false, workspaces: null };
}

const DAY_MS = 86_400_000;

export function dayMonth(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  });
}

export function fullDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function ageWords(iso: string, asOf: string): string {
  const days = Math.floor((Date.parse(asOf) - Date.parse(iso)) / DAY_MS);
  if (days <= 0) return "earlier today";
  return days === 1 ? "1 day ago" : `${days} days ago`;
}

export function sizeWords(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1).replace(/\.0$/, "")} MB`;
}

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export const STATUS_LABEL: Readonly<Record<Stage, string>> = {
  looking: "Looking for a volunteer",
  prd: "Writing the requirements",
  design: "Designing the screens",
};

export type StepState = "done" | "now" | "not-yet";

export type StageStep = {
  readonly key: "posted" | "discovery" | "matched" | "prd" | "design" | "build";
  readonly label: string;
  readonly note: string;
  readonly state: StepState;
};

const NOW_STEP: Readonly<Record<Stage, number>> = { looking: 2, prd: 3, design: 4 };

export function stageSteps(view: ProjectPageView): StageStep[] {
  const { project } = view;
  const volunteer = project.volunteer;
  const builder = volunteer ? firstName(volunteer.name) : "The volunteer";
  const steps: Omit<StageStep, "state">[] = [
    {
      key: "posted",
      label: "Request posted",
      note: `The public card went up on ${dayMonth(project.need.postedAt)}.`,
    },
    {
      key: "discovery",
      label: "Planning chat",
      note: `${project.ngo.name} and the AI wrote the brief.`,
    },
    volunteer
      ? {
          key: "matched",
          label: "Volunteer matched",
          note: `${volunteer.name} accepted on ${dayMonth(volunteer.acceptedAt)}.`,
        }
      : {
          key: "matched",
          label: "Looking for a volunteer",
          note: "ai4good matches a volunteer by hand.",
        },
    {
      key: "prd",
      label: "Requirements",
      note: `The volunteer and ${project.ngo.name} agree what the tool must do.`,
    },
    { key: "design", label: "UI Design", note: "Each screen is shown and signed off." },
    {
      key: "build",
      label: "Building",
      note: `${builder} can start building any screen once it is signed off.`,
    },
  ];
  const now = NOW_STEP[view.stage];
  return steps.map((step, index) => ({
    ...step,
    state: index < now ? "done" : index === now ? "now" : "not-yet",
  }));
}

export type Tone = "you" | "now" | "done" | "wait";

export type EntryAction =
  | {
      readonly kind: "open";
      readonly label: string;
      readonly testId: "prd-workspace-open" | "prd-read-open" | "design-workspace-open";
      readonly opens: Destination;
      readonly primary: boolean;
    }
  | { readonly kind: "locked"; readonly label: string; readonly reason: string }
  | { readonly kind: "none" };

export type WorkspaceEntry = {
  readonly key: "prd" | "design";
  readonly title: string;
  readonly stateWord: "Waiting for you" | "Now" | "Locked" | "Closed" | "Not started";
  readonly tone: Tone;
  readonly line: string;
  readonly action: EntryAction;
};

export type Destination =
  | "prd"
  | "prd-read"
  | "design"
  | "brief"
  | "your-projects"
  | "your-work"
  | "public-list"
  | "sign-in"
  | "org-profile"
  | "volunteer-profile"
  | { readonly file: string };

function prdEntry(ws: Workspaces, volunteer: string, asOf: string): WorkspaceEntry {
  const ngo = ws.role === "ngo-admin";
  const base = { key: "prd", title: "Requirements" } as const;
  const prd = ws.prd;
  switch (prd.state) {
    case "not-started":
      return {
        ...base,
        stateWord: "Not started",
        tone: "wait",
        line: "Starts when a volunteer accepts the project. ai4good matches a volunteer by hand and emails you.",
        action: { kind: "none" },
      };
    case "open": {
      const agreed = `${prd.topicsAgreed} of ${prd.topicsTotal} topics are agreed.`;
      const waits = prd.waiting;
      const line = ngo
        ? `The requirements are the list of what the tool must do. ${agreed} ${
            waits
              ? `${volunteer} asked you ${plural(waits.count, "question", "questions")} that wait for your answer, the first one ${ageWords(waits.oldestAskedAt, asOf)}.`
              : "No question waits for your answer now."
          }`
        : `${agreed} ${
            waits
              ? `${waits.count} of your questions ${waits.count === 1 ? "waits" : "wait"} for ${ws.adminName}, the first one ${ageWords(waits.oldestAskedAt, asOf)}.`
              : `No question waits for ${ws.adminName} now.`
          } Only you can close the requirements, when you think they are complete.`;
      const forYou = ngo && waits !== null;
      return {
        ...base,
        stateWord: forYou ? "Waiting for you" : "Now",
        tone: forYou ? "you" : "now",
        line,
        action: {
          kind: "open",
          label: forYou
            ? `Answer ${volunteer}'s ${plural(waits.count, "question", "questions")}`
            : "Open the requirements workspace",
          testId: "prd-workspace-open",
          opens: "prd",
          primary: true,
        },
      };
    }
    case "closed":
      return {
        ...base,
        stateWord: "Closed",
        tone: "done",
        line: `${ngo ? volunteer : "You"} closed the requirements on ${dayMonth(prd.closedAt)}. They cannot change now.`,
        action: {
          kind: "open",
          label: "Read the requirements",
          testId: "prd-read-open",
          opens: "prd-read",
          primary: false,
        },
      };
  }
}

function designEntry(ws: Workspaces, volunteer: string | null): WorkspaceEntry {
  const ngo = ws.role === "ngo-admin";
  const base = { key: "design", title: "UI Design" } as const;
  const design = ws.design;
  if (design.state === "locked") {
    if (ws.prd.state === "not-started" || volunteer === null)
      return {
        ...base,
        stateWord: "Locked",
        tone: "wait",
        line: "Opens when your volunteer closes the requirements.",
        action: { kind: "none" },
      };
    const closer = ngo ? `${volunteer} closes` : "you close";
    return {
      ...base,
      stateWord: "Locked",
      tone: "wait",
      line: ngo
        ? `Opens when ${closer} the requirements. We email you when it opens.`
        : `Opens when ${closer} the requirements.`,
      action: {
        kind: "locked",
        label: "Open UI Design",
        reason: `UI Design is not open yet. It opens when ${closer} the requirements.`,
      },
    };
  }
  const builder = volunteer ?? "The volunteer";
  const waits = design.waiting;
  const signed = `${design.screensSignedOff} of ${design.screensTotal} screens are signed off.`;
  const line = ngo
    ? `${signed} ${
        waits
          ? `${builder} asked you about ${plural(waits.count, "screen", "screens")}.`
          : "No screen question waits for you now."
      } ${builder} signs off each screen after you review it, then can start building it.`
    : `${signed} ${
        waits
          ? `${plural(waits.count, "question waits", "questions wait")} for ${ws.adminName}.`
          : `No question waits for ${ws.adminName} now.`
      } You sign off each screen after ${ws.adminName} reviews it, then you can start building it.`;
  const forYou = ngo && waits !== null;
  return {
    ...base,
    stateWord: forYou ? "Waiting for you" : "Now",
    tone: forYou ? "you" : "now",
    line,
    action: {
      kind: "open",
      label: ngo ? `Review ${builder}'s screens` : "Open UI Design",
      testId: "design-workspace-open",
      opens: "design",
      primary: true,
    },
  };
}

export function workspaceEntries(view: ProjectPageView, asOf: string): WorkspaceEntry[] {
  const ws = view.workspaces;
  if (!ws) return [];
  const volunteer = view.project.volunteer ? firstName(view.project.volunteer.name) : null;
  const prd = prdEntry(ws, volunteer ?? "The volunteer", asOf);
  const design = designEntry(ws, volunteer);
  return ws.prd.state === "closed" ? [design, prd] : [prd, design];
}

export type WaitingJump = { readonly text: string; readonly opens: "prd" | "design" };

export function waitingJump(view: ProjectPageView): WaitingJump | null {
  const ws = view.workspaces;
  if (!ws || ws.role !== "ngo-admin" || !view.project.volunteer) return null;
  const volunteer = firstName(view.project.volunteer.name);
  if (ws.design.state === "open" && ws.design.waiting)
    return {
      text: `${volunteer} is waiting for your answer about ${plural(ws.design.waiting.count, "screen", "screens")}. Answer now`,
      opens: "design",
    };
  if (ws.prd.state === "open" && ws.prd.waiting)
    return {
      text: `${volunteer} is waiting for ${plural(ws.prd.waiting.count, "answer", "answers")} from you. Answer now`,
      opens: "prd",
    };
  return null;
}

export function publicScopeNote(view: ProjectPageView): string | null {
  if (!view.workspaces) return null;
  const parts = [
    "Your workspaces",
    ...(waitingJump(view) ? ["the reminder to answer"] : []),
    ...(nothingToDo(view) ? ["the note that there is nothing to do now"] : []),
    ...(view.files.length > 0 ? ["opening the files"] : []),
  ];
  const listed =
    parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")}${parts.length > 2 ? "," : ""} and ${parts.at(-1)}`;
  return `Anyone can see it, except ${listed}.`;
}

export function volunteerConsent(volunteer: { name: string; github: string }): string {
  return volunteer.name === volunteer.github
    ? `${volunteer.github} agreed to show this GitHub name here.`
    : `${firstName(volunteer.name)} agreed to show this name and GitHub name here.`;
}

export function nothingToDo(view: ProjectPageView): boolean {
  return view.workspaces?.role === "ngo-admin" && view.project.volunteer === null;
}

export function privateNote(view: ProjectPageView): string {
  const ws = view.workspaces;
  const volunteer = view.project.volunteer;
  if (!ws || !volunteer) return "Private. Only you see this part until a volunteer is matched.";
  return `Private. Only ${ws.adminName} at ${view.project.ngo.name} and ${firstName(volunteer.name)} the volunteer see this part.`;
}

export const PRIORITY_LABEL: Readonly<Record<Priority, string>> = {
  must: "Must have",
  should: "Should have",
  could: "Nice to have",
};

export const REQUIREMENT_STATUS_LABEL: Readonly<Record<RequirementStatus, string>> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  done: "Done",
};

export function mustHaveProgress(requirements: readonly Requirement[]): string {
  const must = requirements.filter((item) => item.priority === "must");
  const done = must.filter((item) => item.status === "done").length;
  return `${done} of ${must.length} must-haves done`;
}

export function fileMeta(file: ReferenceFile, ngoName: string): string {
  return `${file.type} · ${sizeWords(file.sizeBytes)} · added by ${ngoName} on ${dayMonth(file.addedAt)}`;
}
