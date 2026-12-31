import type {
  Command,
  CoordinatorWorld,
  Outgoing,
  Push,
  Thread,
  ThreadState,
  View,
  Viewer,
} from "./port";

export type NavKey = "chat" | "overview" | "questions" | "pm" | "dev" | "memory" | "ngohome";

export type NavItem = {
  readonly key: NavKey;
  readonly label: string;
  readonly view: View;
  readonly badge: number;
  readonly badgeLabel: string;
};

export function navItems(world: CoordinatorWorld): NavItem[] {
  const { badges } = world;
  if (world.viewer === "ngo")
    return [
      { key: "chat", label: "Project chat", view: "chat", badge: 0, badgeLabel: "" },
      {
        key: "ngohome",
        label: "Questions and updates",
        view: "ngoHome",
        badge: badges.ngoHome,
        badgeLabel: badges.ngoHome + " questions for you",
      },
      { key: "pm", label: "Project progress", view: "pm", badge: 0, badgeLabel: "" },
    ];
  return [
    {
      key: "chat",
      label: "Project chat",
      view: "chat",
      badge: badges.chat,
      badgeLabel: "1 open decision",
    },
    {
      key: "overview",
      label: "Overview",
      view: "overview",
      badge: badges.overview,
      badgeLabel: badges.overview + " waiting on you",
    },
    {
      key: "questions",
      label: "Questions",
      view: "questions",
      badge: badges.questions,
      badgeLabel: badges.questions + " questions waiting on you",
    },
    { key: "pm", label: "PM board", view: "pm", badge: 0, badgeLabel: "" },
    { key: "dev", label: "Dev board", view: "dev", badge: 0, badgeLabel: "" },
    { key: "memory", label: "Memory", view: "memory", badge: 0, badgeLabel: "" },
  ];
}

export function menuLabel(world: CoordinatorWorld): string {
  const open = world.viewer === "ngo" ? world.badges.ngoHome : 0;
  return open
    ? "Menu, " + open + " question from " + world.project.volunteer + " waits for you"
    : "Menu";
}

export function pushLabel(push: Push, phone: boolean): string {
  if (push.state === "on") return "Push on";
  const running = push.running.length;
  if (phone) return running ? "Paused · " + running + " running" : "Push paused";
  return (
    (push.state === "off" ? "Push off" : "Push paused") +
    (running ? " · " + running + " running" : "")
  );
}

export function everything(push: Push): { label: string; action: "pause" | "resume" } | null {
  const running = push.running.length;
  if (push.state === "on" || running)
    return {
      label: "Pause everything" + (running ? " · " + running + " running" : ""),
      action: "pause",
    };
  return push.state === "paused" ? { label: "Resume all", action: "resume" } : null;
}

export function outgoingFor(world: CoordinatorWorld, command: Command): Outgoing | null {
  const { outbox } = world;
  switch (command.type) {
    case "remind":
      return outbox.remind;
    case "invite":
      return outbox.invite[command.tid] ?? null;
    case "suggestion":
      return command.action === "accept" ? (outbox.accept[command.id] ?? null) : null;
    case "ask-ngo":
      return outbox.post
        ? {
            ...outbox.post,
            words: command.text + " Choices: " + world.decision.draftChoices.join(" · "),
          }
        : null;
    default:
      return null;
  }
}

export function threadNavTitle(viewer: Viewer): string {
  return viewer === "ngo" ? "Discussions you are in" : "Threads";
}

export function stepText(thread: Thread): string {
  const total = thread.steps.length;
  return thread.status === "done"
    ? "all " + total + " steps"
    : thread.doneSteps + " of " + total + " steps";
}

export function stepPercent(thread: Thread): number {
  return Math.round((thread.doneSteps / thread.steps.length) * 100);
}

export function ringMark(thread: Thread): string {
  if (thread.status === "done") return "✓";
  return thread.state === "you" || thread.state === "ngo" || thread.state === "answered" ? "!" : "";
}

export const STATE_TEXT: Readonly<Record<ThreadState, string>> = {
  you: "text-orange-700",
  answered: "text-orange-700",
  ngo: "text-amber-700",
  working: "text-blue-600",
  paused: "text-slate-500",
  review: "text-green-700",
  done: "text-slate-400",
  stopped: "text-slate-400",
};

export type ThreadGroup = {
  readonly label: string;
  readonly rows: readonly Thread[];
};

export function searchKey(query: string): string {
  return query
    .trim()
    .toLowerCase()
    .replace(/^(pr|pull request)\s*/, "");
}

export function threadGroups(world: CoordinatorWorld, query: string): ThreadGroup[] {
  const q = searchKey(query);
  const groups: [string, ThreadState[]][] = [
    ["Ready for review", ["review"]],
    ["Waiting on you", ["you", "answered"]],
    ["Waiting on " + world.project.ngo, ["ngo"]],
    ["Working", ["working"]],
    ["Paused", ["paused"]],
    ["Done or stopped", ["done", "stopped"]],
  ];
  return groups.map(([label, states]) => ({
    label,
    rows: world.threads.filter(
      (thread) =>
        states.includes(thread.group) && (!q || thread.searchText.toLowerCase().includes(q)),
    ),
  }));
}

export function nothingMatches(world: CoordinatorWorld, query: string): boolean {
  const q = searchKey(query);
  return !!q && world.threads.every((thread) => !thread.searchText.toLowerCase().includes(q));
}
