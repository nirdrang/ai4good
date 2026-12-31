import { Copy, Search } from "lucide-react";
import { cn } from "@/lib/utils";
import { PrChip, StepRing } from "../parts";
import type { Thread } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";
import { nothingMatches, searchKey, threadGroups } from "../view";

export function Threads() {
  const { world, client, patch } = useCoordinator();
  const { open, query } = client.search;
  const searching = !!searchKey(query);
  const toggleSearch = () => patch({ search: { open: !open, query: "" } });

  return (
    <div data-testid={testIds.threadsPane} className="flex flex-col gap-1.5">
      <div className="flex items-center gap-2.5">
        <h1 className="m-0 flex-1 text-xl font-bold">Threads</h1>
        <button
          type="button"
          data-testid={testIds.threadsSearchBtn}
          aria-label="Search threads"
          aria-expanded={open}
          onClick={toggleSearch}
          className="grid size-10 place-items-center rounded-full border bg-background hover:bg-accent"
        >
          <Search className="size-[18px]" aria-hidden="true" />
        </button>
      </div>
      {open && (
        <input
          data-testid={testIds.threadsSearch}
          type="search"
          autoFocus
          value={query}
          onChange={(event) => patch({ search: { open: true, query: event.target.value } })}
          onKeyDown={(event) => {
            if (event.key === "Escape") patch({ search: { open: false, query: "" } });
          }}
          placeholder="Search threads, updates and PRs"
          aria-label="Search threads"
          className="min-h-[42px] rounded-xl border border-slate-300 bg-background px-3.5 text-[15px] focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
        />
      )}
      {nothingMatches(world, query) && (
        <p data-testid={testIds.threadsNone} className="my-2 text-sm text-muted-foreground">
          No thread matches "{query.trim()}".
        </p>
      )}
      {threadGroups(world, query).map((group) => {
        if (!group.rows.length) return null;
        const folded = !!client.collapsed[group.label] && !searching;
        return (
          <section key={group.label} className="flex flex-col">
            <button
              type="button"
              data-testid={testIds.threadsGroup}
              aria-expanded={!folded}
              onClick={() =>
                patch((current) => ({
                  collapsed: {
                    ...current.collapsed,
                    [group.label]: !current.collapsed[group.label],
                  },
                }))
              }
              className="mt-3 inline-flex items-center gap-1.5 self-start py-1.5 text-base text-muted-foreground"
            >
              {group.label} · {group.rows.length}
              <span aria-hidden="true" className={cn("text-xs", folded && "-rotate-90")}>
                ⌄
              </span>
            </button>
            {!folded && group.rows.map((thread) => <Row key={thread.id} thread={thread} />)}
          </section>
        );
      })}
    </div>
  );
}

function Row({ thread }: { thread: Thread }) {
  const { client, patch, go } = useCoordinator();
  const unread = !client.seen[thread.id] && thread.needsVolunteer;
  const chips = !!thread.pr || thread.outputCount > 0;
  const open = () => {
    patch((current) => ({ seen: { ...current.seen, [thread.id]: true } }));
    go({ view: "thread", tid: thread.id });
  };
  return (
    <button
      type="button"
      data-testid={testIds.threadsRow}
      data-testkey={thread.id}
      onClick={open}
      className="grid grid-cols-[30px_minmax(0,1fr)_auto] items-center gap-x-2.5 gap-y-0.5 rounded-lg py-2.5 text-left hover:bg-accent/60"
    >
      <span className="row-start-1">
        <StepRing thread={thread} size={22} />
      </span>
      <span className="row-start-1 truncate text-[17px] font-semibold">{thread.title}</span>
      <span className="row-start-1 inline-flex items-center gap-2 text-[13px] whitespace-nowrap text-muted-foreground">
        {thread.preview.when}
        {unread && <span aria-label="New update" className="size-2.5 rounded-full bg-blue-500" />}
      </span>
      {chips && (
        <span
          aria-hidden="true"
          className="col-start-1 row-span-2 row-start-2 ml-3 h-[34px] w-3.5 self-start justify-self-center rounded-bl-lg border-b-2 border-l-2 border-slate-200"
        />
      )}
      <span className="col-span-2 col-start-2 row-start-2 truncate text-sm text-muted-foreground">
        {thread.preview.text}
      </span>
      {chips && (
        <span className="col-span-2 col-start-2 row-start-3 mt-1.5 flex flex-wrap gap-2">
          {thread.pr && (
            <PrChip
              pr={thread.pr}
              className={cn(
                "gap-1.5 border-0 px-2.5 py-1 text-[13px] font-semibold",
                thread.pr.state === "merged"
                  ? "bg-violet-100 text-violet-700"
                  : "bg-green-100 text-green-700",
              )}
            />
          )}
          {thread.outputCount > 0 && (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-[13px] text-slate-600">
              <Copy className="size-3" aria-hidden="true" />
              {thread.outputCount} {thread.outputCount === 1 ? "output" : "outputs"}
            </span>
          )}
        </span>
      )}
    </button>
  );
}
