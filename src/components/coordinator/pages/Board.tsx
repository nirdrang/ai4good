import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PageHeading, SendBox, useSend } from "../parts";
import type { Action, Board as BoardData, BoardCard, Tone } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

const NOTE: Record<Tone, string> = {
  progress: "text-green-700",
  waiting: "text-amber-700",
  coordinator: "text-violet-700",
  muted: "text-slate-500",
};

const DOT: Record<Tone, string> = {
  progress: "bg-blue-600",
  waiting: "bg-orange-700",
  coordinator: "bg-violet-700",
  muted: "bg-slate-500",
};

export function Board({ board }: { board: BoardData }) {
  const { client } = useCoordinator();
  const gridRef = useRef<HTMLDivElement | null>(null);
  const marked = client.highlight;

  useEffect(() => {
    const first = marked[0];
    if (!first) return;
    const card = gridRef.current?.querySelector<HTMLElement>(
      `[data-testid="${testIds.boardCard}"][data-testkey="${first}"]`,
    );
    card?.scrollIntoView({ block: "center" });
    card?.querySelector("button")?.focus({ preventScroll: true });
  }, [marked]);

  return (
    <div>
      <PageHeading>{board.title}</PageHeading>
      <p className="mt-1 mb-4 text-sm text-slate-600">{board.sub}</p>
      <div
        ref={gridRef}
        className="grid grid-cols-1 gap-3 md:grid-cols-[repeat(var(--cols),minmax(0,1fr))]"
        style={{ "--cols": board.columns.length } as React.CSSProperties}
      >
        {board.columns.map((column) => (
          <section
            key={column.label}
            className={cn(
              "flex flex-col gap-2 rounded-xl bg-slate-50 p-2.5",
              column.cards.length > 0 && "min-h-[200px]",
            )}
          >
            <h2 className="mx-1 my-0.5 text-[13px] font-bold text-slate-700">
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

function Card({ card, marked }: { card: BoardCard; marked: boolean }) {
  const { run, act } = useCoordinator();
  const send = useSend();
  const accept: Action | null = card.suggestion
    ? {
        kind: "command",
        command: { type: "suggestion", id: card.suggestion.id, action: "accept" },
      }
    : null;
  return (
    <div
      data-testid={testIds.boardCard}
      data-testkey={card.id}
      data-marked={marked || undefined}
      className={cn(
        "flex flex-col gap-1.5 rounded-xl border bg-card px-3 py-2.5",
        card.suggestion && "border-violet-300",
        marked && "outline-2 outline-amber-500 outline-solid",
      )}
    >
      {card.tag && <span className="text-[11px] text-muted-foreground">{card.tag}</span>}
      <span className="text-sm font-semibold">{card.title}</span>
      <span className="text-xs text-slate-600">{card.sub}</span>
      {card.note && (
        <span className={cn("text-[11px] font-semibold", NOTE[card.note.tone])}>
          {card.note.text}
        </span>
      )}
      {card.link && (
        <Button
          variant="outline"
          size="sm"
          onClick={() => card.link && run(card.link.action)}
          className="h-auto min-h-[30px] justify-start self-start py-1 text-left whitespace-normal"
        >
          <span
            aria-hidden="true"
            className={cn("size-2 shrink-0 rounded-full", DOT[card.link.tone])}
          />
          {card.link.label}
        </Button>
      )}
      {card.pull && (
        <Button
          size="sm"
          data-testid={testIds.pullStart}
          onClick={() => card.pull && void act(card.pull)}
          className="self-start"
        >
          Start a thread now
        </Button>
      )}
      {card.suggestion?.open && accept && (
        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            data-testid={testIds.suggestionAccept}
            onClick={() => send("accept-" + card.id, accept)}
          >
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            data-testid={testIds.suggestionDismiss}
            onClick={() =>
              card.suggestion &&
              void act({ type: "suggestion", id: card.suggestion.id, action: "dismiss" })
            }
          >
            Dismiss
          </Button>
          <SendBox box={"accept-" + card.id} action={accept} />
        </div>
      )}
    </div>
  );
}
