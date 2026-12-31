import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";
import { TrialProgress } from "@/components/ngo-trial";
import type { BoardCard, Progress, Tone } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

const NOTE_TEXT: Record<Tone, string> = {
  progress: "text-green-700",
  waiting: "text-amber-700",
  coordinator: "text-actor-ai",
  muted: "text-slate-500",
};

const LINK_DOT: Record<Tone, string> = {
  progress: "bg-blue-600",
  waiting: "bg-orange-700",
  coordinator: "bg-actor-ai",
  muted: "bg-slate-400",
};

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function NgoProgress() {
  const { world, client } = useCoordinator();
  const board = world.pm;
  const listRef = useRef<HTMLDivElement | null>(null);
  const marked = client.highlight;

  useEffect(() => {
    const first = marked[0];
    if (!first) return;
    listRef.current
      ?.querySelector<HTMLElement>(`[data-testid="${testIds.boardCard}"][data-testkey="${first}"]`)
      ?.scrollIntoView({ block: "center" });
  }, [marked]);

  return (
    <div className="flex max-w-[760px] flex-col">
      <h1 className="m-0 mb-1 text-[22px] font-bold">{board.title}</h1>
      <p className="m-0 mb-4 text-sm text-slate-600">{board.sub}</p>
      <TrialProgress />
      <ProgressCard progress={world.ngo.progress} />
      <div ref={listRef} className="grid grid-cols-1 gap-3">
        {board.columns.map((column) => (
          <section key={column.label} className="flex flex-col gap-2 rounded-xl bg-slate-50 p-2.5">
            <h2 className="m-0.5 mx-1 text-[13px] font-bold text-slate-700">
              {column.label} · {column.cards.length}
            </h2>
            {column.cards.map((card) => (
              <Card key={card.id} card={card} marked={marked.includes(card.id)} />
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function ProgressCard({ progress }: { progress: Progress }) {
  const { world, go } = useCoordinator();
  const { counts, widths } = progress;
  const volunteer = world.project.volunteer;
  const tallest = Math.max(progress.lastWeek, progress.thisWeek, 1);
  const tiles = [
    {
      n: counts.done,
      label: plural(counts.done, "part done", "parts done"),
      tone: "text-green-700",
    },
    {
      n: counts.building,
      label: plural(counts.building, "part being built", "parts being built"),
      tone: "text-blue-600",
    },
    {
      n: counts.waiting,
      label: plural(counts.waiting, "part waiting", "parts waiting"),
      tone: "text-amber-700",
    },
    {
      n: counts.notStarted,
      label: plural(counts.notStarted, "part not started", "parts not started"),
      tone: "text-slate-500",
    },
  ];
  const legend = [
    { label: "done", swatch: "bg-green-600" },
    { label: "being built", swatch: "bg-blue-400" },
    { label: "waiting on an answer", swatch: "bg-amber-500" },
    { label: "not started", swatch: "bg-slate-200" },
  ];
  const weeks = [
    { label: progress.lastWeekLabel, steps: progress.lastWeek, bar: "bg-green-300" },
    { label: "This week", steps: progress.thisWeek, bar: "bg-green-600" },
  ];
  return (
    <section
      data-testid={testIds.ngoProgress}
      className="mb-3.5 flex flex-col gap-2.5 rounded-[14px] border border-green-200 bg-green-50/50 p-3.5"
    >
      <div className="flex flex-wrap items-baseline gap-2.5">
        <h2 className="m-0 grow text-base font-bold">Your app so far</h2>
        <span className="text-[28px] font-extrabold text-green-700">{progress.percent}%</span>
      </div>
      <div
        role="img"
        aria-label={progress.doneSteps + " of " + progress.totalSteps + " steps done"}
        className="flex h-3.5 overflow-hidden rounded-[7px] bg-slate-200"
      >
        <span className="bg-green-600" style={{ width: widths.done + "%" }} />
        <span className="bg-blue-400" style={{ width: widths.building + "%" }} />
        <span className="bg-amber-500" style={{ width: widths.waiting + "%" }} />
      </div>
      <div className="flex flex-wrap gap-3 text-[11px] text-slate-600">
        {legend.map((item) => (
          <span key={item.label} className="inline-flex items-center gap-1">
            <span aria-hidden="true" className={cn("size-[9px] rounded-[2px]", item.swatch)} />
            {item.label}
          </span>
        ))}
      </div>
      <p className="m-0 text-sm">
        <strong>
          {progress.doneSteps} of {progress.totalSteps} steps done.
        </strong>{" "}
        100% is the {progress.requests} things you asked for, split by {volunteer} into{" "}
        {progress.parts} parts and {progress.totalSteps} steps. It was set on {progress.setOn} and
        changes only when you add or remove something.
      </p>
      <div className="grid grid-cols-4 gap-1.5 text-center">
        {tiles.map((tile) => (
          <div key={tile.label} className="rounded-[10px] border bg-background px-0.5 py-1.5">
            <div className={cn("text-lg font-extrabold", tile.tone)}>{tile.n}</div>
            <div className="text-[11px] text-slate-600">{tile.label}</div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-slate-700">
        <span>
          Waiting on answers: <strong>{progress.questionsForNgo}</strong> from you,{" "}
          <strong>{progress.questionsForVolunteer}</strong> from {volunteer}.
        </span>
        {progress.questionsForNgo > 0 && (
          <button
            type="button"
            data-testid={testIds.ngoProgressQuestions}
            onClick={() => go({ view: "ngoHome", focus: "ask" })}
            className="inline-flex min-h-9 items-center gap-2 rounded-lg border bg-background px-3 text-[13px] font-semibold hover:border-slate-500"
          >
            <span aria-hidden="true" className="size-2 rounded-full bg-orange-700" />
            Answer {volunteer}&rsquo;s {progress.questionsForNgo === 1 ? "question" : "questions"}
          </button>
        )}
      </div>
      <div className="flex flex-col gap-1">
        <h3 className="m-0 text-[13px] font-semibold">Steps done each week</h3>
        <div className="flex items-end gap-2.5 pt-1">
          {weeks.map((week) => (
            <div
              key={week.label}
              className="flex flex-col items-center gap-0.5 text-[11px] text-slate-600"
            >
              <span>{week.steps}</span>
              <span
                aria-hidden="true"
                className={cn("w-[34px] rounded", week.bar)}
                style={{ height: Math.round((week.steps / tallest) * 33) }}
              />
              <span>{week.label}</span>
            </div>
          ))}
          <span className="self-center text-xs text-slate-600">{progress.paceLine}</span>
        </div>
      </div>
    </section>
  );
}

function Card({ card, marked }: { card: BoardCard; marked: boolean }) {
  const { run } = useCoordinator();
  return (
    <div
      data-testid={testIds.boardCard}
      data-testkey={card.id}
      data-marked={marked || undefined}
      className={cn(
        "flex flex-col gap-1.5 rounded-xl border bg-background px-3 py-2.5",
        marked && "outline-2 outline-amber-500 outline-solid",
      )}
    >
      <span className="text-sm font-semibold">{card.title}</span>
      <span className="text-xs text-slate-600">{card.sub}</span>
      {card.note && (
        <span className={cn("text-[11px] font-semibold", NOTE_TEXT[card.note.tone])}>
          {card.note.text}
        </span>
      )}
      {card.link && (
        <button
          type="button"
          onClick={() => card.link && run(card.link.action)}
          className="mt-1 inline-flex min-h-9 items-center gap-2 self-start rounded-lg border bg-background px-3 text-[13px] font-semibold hover:border-slate-500"
        >
          <span
            aria-hidden="true"
            className={cn("size-2 rounded-full", LINK_DOT[card.link.tone])}
          />
          {card.link.label}
        </button>
      )}
    </div>
  );
}
