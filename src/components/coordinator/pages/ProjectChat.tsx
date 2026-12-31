import { useEffect, useRef, type FormEvent, type KeyboardEvent } from "react";
import { Brain, MessageCircle, MessageSquare, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { ChatEntry, LogTag, RichPart, Speaker, ThreadState } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

const SPEAKER: Readonly<Record<Speaker, { bubble: string; who: string; self: boolean }>> = {
  coordinator: {
    bubble: "border-violet-200 bg-actor-ai-soft",
    who: "text-actor-ai",
    self: false,
  },
  ngo: { bubble: "border-actor-ngo-line bg-actor-ngo-soft", who: "text-amber-800", self: false },
  volunteer: {
    bubble: "border-actor-dev-line bg-actor-dev-soft",
    who: "text-blue-700",
    self: true,
  },
};

const STATE_DOT: Readonly<Record<ThreadState, string>> = {
  you: "bg-orange-700",
  answered: "bg-orange-700",
  ngo: "bg-amber-700",
  working: "bg-blue-600",
  paused: "bg-slate-500",
  review: "bg-green-700",
  done: "bg-slate-400",
  stopped: "bg-slate-400",
};

const TAG: Readonly<Record<LogTag, string>> = {
  start: "bg-violet-100 text-violet-700",
  move: "bg-green-100 text-green-700",
  ask: "bg-orange-100 text-orange-700",
  file: "bg-sky-100 text-sky-700",
  check: "bg-slate-100 text-slate-700",
};

const CHIP =
  "mx-0.5 inline-flex cursor-pointer items-center gap-1 rounded-md bg-indigo-100 px-2 align-baseline text-[13px] text-blue-800 hover:bg-indigo-200";

export function ProjectChat() {
  const { world, client, patch } = useCoordinator();
  const days = world.chat.history.flatMap((entry) =>
    entry.kind === "day" ? [entry.text.replace(/^\w+, /, "")] : [],
  );
  return (
    <div className="flex min-h-full max-w-[820px] flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-full bg-actor-ai text-[13px] font-bold text-white"
        >
          C
        </span>
        <div className="min-w-0 grow">
          <h1 className="m-0 text-xl font-bold">Project chat</h1>
          <span className="text-xs text-muted-foreground">
            With your coordinator, and {world.project.ngo} from the NGO. It starts and steers the
            threads; you decide.
          </span>
        </div>
        <MemoryLink />
      </div>
      <Button
        variant="outline"
        size="sm"
        data-testid={testIds.showHistory}
        aria-expanded={client.showHistory}
        onClick={() => patch((c) => ({ showHistory: !c.showHistory }))}
        className="self-center"
      >
        {client.showHistory
          ? "Hide earlier messages"
          : "Show earlier messages" + (days.length ? " (" + days.join(" and ") + ")" : "")}
      </Button>
      {client.showHistory && <Entries entries={world.chat.history} />}
      <DayLine text="Today" />
      <div className="text-[11px] font-bold text-actor-ai">Coordinator (AI)</div>
      <div
        data-testid={testIds.catchUp}
        className="max-w-[680px] self-start rounded-xl border border-violet-200 bg-actor-ai-soft px-3.5 py-2.5 text-sm leading-relaxed"
      >
        <Parts parts={world.chat.welcome} icon />
      </div>
      <BoardPush />
      <Tonight />
      <Entries entries={world.chat.feed} />
      <div className="grow" />
      <Composer />
    </div>
  );
}

function MemoryLink() {
  const { go } = useCoordinator();
  return (
    <Button
      variant="outline"
      size="sm"
      data-testid={testIds.chatMemoryLink}
      onClick={() => go({ view: "memory" })}
      className="shrink-0"
    >
      <Brain aria-hidden="true" />
      What I remember
    </Button>
  );
}

function DayLine({ text }: { text: string }) {
  return (
    <div className="flex items-center gap-2.5 text-xs font-semibold text-slate-500">
      <span className="h-px grow bg-border" />
      {text}
      <span className="h-px grow bg-border" />
    </div>
  );
}

function Parts({ parts, icon = false }: { parts: readonly RichPart[]; icon?: boolean }) {
  const { go } = useCoordinator();
  return parts.map((part, index) => {
    switch (part.kind) {
      case "text":
        return <span key={index}>{part.text}</span>;
      case "thread":
        return (
          <button
            key={index}
            type="button"
            data-testid={testIds.threadChip}
            onClick={() => go({ view: "thread", tid: part.tid })}
            className={CHIP}
          >
            {icon && <MessageCircle aria-hidden="true" className="size-3.5" />}
            {part.label}
          </button>
        );
      case "memory":
        return (
          <button
            key={index}
            type="button"
            data-testid={testIds.threadChip}
            aria-label="Open Memory"
            onClick={() => go({ view: "memory" })}
            className={CHIP}
          >
            <Brain aria-hidden="true" className="size-3.5" />
          </button>
        );
      case "questions":
        return (
          <button
            key={index}
            type="button"
            data-testid={testIds.threadChip}
            onClick={() => go({ view: "questions" })}
            className={CHIP}
          >
            All questions
          </button>
        );
    }
  });
}

function BoardPush() {
  const { world, act, go } = useCoordinator();
  const { push } = world;
  const on = push.state === "on";
  return (
    <Card
      data-testid={testIds.boardPush}
      className="border-blue-200 bg-slate-50/60 px-4 py-3.5 shadow-none"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 className="m-0 grow text-base font-bold">What I did on your boards</h2>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-bold",
            on ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600",
          )}
        >
          {on ? "Push on" : push.state === "off" ? "Push off" : "Push paused"}
        </span>
      </div>
      <p className="mt-1 mb-2 text-[13px] text-muted-foreground">
        I read the PM board and the dev board after every merge, answer or new item, and at least
        every hour. {push.next}
      </p>
      <ul className="m-0 flex list-none flex-col p-0">
        {push.rows.map((row, index) => (
          <li
            key={push.rows.length - index}
            data-testid={testIds.pushRow}
            className="flex items-start gap-2.5 border-t py-[7px] text-[13px] leading-snug"
          >
            <span className="w-[42px] shrink-0 text-xs text-slate-500">{row.time}</span>
            <span
              className={cn(
                "shrink-0 rounded-[5px] px-1.5 text-[11px] leading-5 font-bold",
                TAG[row.tag],
              )}
            >
              {row.label}
            </span>
            <span className="min-w-0 grow">
              {row.text}
              {row.thread && (
                <>
                  {" "}
                  <button
                    type="button"
                    data-testid={testIds.pushThread}
                    onClick={() => row.thread && go({ view: "thread", tid: row.thread.id })}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-md bg-indigo-100 px-1.5 align-baseline text-xs text-blue-800 hover:bg-indigo-200"
                  >
                    <MessageSquare aria-hidden="true" className="size-3" />
                    {row.thread.title}
                  </button>
                </>
              )}
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex flex-wrap gap-2">
        <Button
          variant="outline"
          data-testid={testIds.pushOpenDev}
          onClick={() => go({ view: "dev" })}
        >
          Dev board
        </Button>
        <Button
          variant="outline"
          data-testid={testIds.pushOpenPm}
          onClick={() => go({ view: "pm" })}
        >
          PM board
        </Button>
        <Button
          variant="outline"
          data-testid={testIds.pushToggle}
          onClick={() => void act({ type: "push", on: !on, from: "card" })}
        >
          {on ? "Pause the push" : "Resume the push"}
        </Button>
        {push.all && (
          <Button
            variant="outline"
            data-testid={testIds.pushAll}
            onClick={() =>
              push.all && void act({ type: "running-threads", action: push.all.action })
            }
          >
            {push.all.label}
          </Button>
        )}
      </div>
    </Card>
  );
}

function Tonight() {
  const { world, run } = useCoordinator();
  const { plan } = world;
  return (
    <Card
      data-testid={testIds.tonightPlan}
      className="border-violet-300 px-[18px] py-4 shadow-none"
    >
      <h2 className="m-0 mb-1 text-[17px] font-bold">Tonight, in this order</h2>
      <p className="m-0 mb-2.5 text-[13px] text-muted-foreground">
        Your coordinator ranked this from both boards: blockers first, then reviews, then the next
        item. {plan.pushLine}
      </p>
      <ol className="m-0 flex list-none flex-col gap-1.5 p-0">
        {plan.items.map((item, index) => (
          <li
            key={item.key + index}
            data-testid={testIds.planItem}
            data-testkey={item.key}
            className="flex items-center gap-3 border-t border-slate-100 py-2"
          >
            <span
              className={cn(
                "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white",
                item.done ? "bg-slate-400" : "bg-actor-ai",
              )}
            >
              {index + 1}
            </span>
            <span className="flex min-w-0 grow flex-col gap-0.5">
              <span className={cn("text-sm font-semibold", item.done && "line-through")}>
                {item.title}
              </span>
              <span className="text-xs text-muted-foreground">{item.sub}</span>
            </span>
            {item.cta && item.action && (
              <Button
                variant={item.primary ? "default" : "outline"}
                data-testid={testIds.planAction}
                onClick={() => item.action && run(item.action)}
                className="shrink-0"
              >
                {item.cta}
              </Button>
            )}
          </li>
        ))}
      </ol>
      <p className="m-0 mt-2.5 text-xs text-muted-foreground">{plan.creditsLine}</p>
    </Card>
  );
}

function Entries({ entries }: { entries: readonly ChatEntry[] }) {
  return entries.map((entry, index) => <Entry key={index} entry={entry} />);
}

function Entry({ entry }: { entry: ChatEntry }) {
  const { world, run, go } = useCoordinator();
  switch (entry.kind) {
    case "day":
      return (
        <div className="mt-2">
          <DayLine text={entry.text} />
        </div>
      );
    case "event":
      return <div className="py-0.5 text-xs text-slate-500">{entry.text}</div>;
    case "message": {
      const speaker = SPEAKER[entry.from];
      const who =
        entry.from === "coordinator"
          ? "Coordinator (AI)"
          : entry.from === "ngo"
            ? world.project.ngo + " (NGO)"
            : world.project.volunteer;
      return (
        <div
          className={cn(
            "max-w-[640px] rounded-xl border px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap",
            speaker.bubble,
            speaker.self ? "self-end" : "self-start",
          )}
        >
          <div className={cn("mb-0.5 text-[11px] font-bold", speaker.who)}>{who}</div>
          <Parts parts={entry.parts} />
        </div>
      );
    }
    case "thread":
      return (
        <div
          data-testid={testIds.chatThreadCard}
          data-testkey={entry.tid}
          className="flex max-w-[640px] flex-col gap-0.5 self-start"
        >
          <button
            type="button"
            data-testid={testIds.threadReportLink}
            onClick={() => go({ view: "thread", tid: entry.tid })}
            className="inline-flex cursor-pointer items-center gap-1.5 self-start px-2.5 text-[13px] text-slate-600 hover:text-foreground"
          >
            <span aria-hidden="true">↰</span>
            <span className="underline underline-offset-[3px]">{entry.title}</span>
            <span
              aria-hidden="true"
              className={cn("size-[7px] rounded-full", STATE_DOT[entry.state])}
            />
            <span className="text-[11px]">{entry.statusLabel}</span>
          </button>
          <div className="rounded-xl border bg-slate-50 px-3.5 py-2.5 text-sm leading-snug">
            {entry.text}
          </div>
        </div>
      );
    case "actions":
      return (
        <div className="flex flex-wrap gap-2">
          {world.chat.actions.map((item) => (
            <Button
              key={item.key}
              variant="outline"
              data-testid={testIds.chatAction}
              data-testkey={item.key}
              disabled={item.disabled}
              onClick={() => run(item.action)}
            >
              {item.label}
            </Button>
          ))}
        </div>
      );
    case "decision":
      return <DecisionCard />;
  }
}

function DecisionCard() {
  const { world, act, go, patch } = useCoordinator();
  const { decision } = world;
  const thread = world.threads.find((t) => t.id === decision.tid);
  return (
    <Card
      data-testid={testIds.decisionCard}
      className="flex flex-col gap-2 border-violet-300 bg-purple-50/60 px-4 py-3.5 shadow-none"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-actor-ai">
          Decision for {world.project.volunteer} · blocks
        </span>
        <button
          type="button"
          data-testid={testIds.threadChip}
          onClick={() => go({ view: "thread", tid: decision.tid })}
          className="cursor-pointer rounded-md bg-indigo-100 px-2 text-xs text-blue-800 hover:bg-indigo-200"
        >
          {thread?.title ?? decision.tid}
        </button>
        <button
          type="button"
          data-testid={testIds.cardQuestions}
          onClick={() => go({ view: "questions" })}
          className="cursor-pointer rounded-md bg-slate-100 px-2 text-xs text-slate-700 hover:bg-slate-200"
        >
          All questions
        </button>
      </div>
      <div className="text-[15px] font-semibold">{decision.question}</div>
      {decision.open ? (
        <>
          {decision.options.map((option) => (
            <button
              key={option.label}
              type="button"
              data-testid={testIds.decisionOption}
              onClick={() => void act({ type: "decide", option: option.label })}
              className="flex min-h-10 w-full cursor-pointer items-center gap-2 rounded-[10px] border border-slate-300 bg-background px-3 py-1.5 text-left text-[13px] hover:border-violet-700 hover:bg-purple-50"
            >
              <span className="flex grow flex-col">
                <span>{option.label}</span>
                <span className="text-[11px] text-muted-foreground">{option.cost}</span>
              </span>
              {option.recommended && (
                <span className="rounded-full bg-actor-ai px-2 py-0.5 text-[11px] font-bold text-white">
                  Recommended
                </span>
              )}
            </button>
          ))}
          <div className="text-xs text-muted-foreground">Why: {decision.why}</div>
          <div>
            <Button
              variant="outline"
              data-testid={testIds.askNgoFromCard}
              onClick={() => {
                go({ view: "thread", tid: decision.tid, focus: "ask" });
                patch({ askDraftOpen: true });
              }}
              className="border-amber-300 bg-amber-50 hover:bg-amber-100"
            >
              Ask {world.project.ngo} (NGO) instead
            </Button>
          </div>
        </>
      ) : (
        <div className="text-[13px] font-semibold text-green-800">{decision.result}</div>
      )}
    </Card>
  );
}

function Composer() {
  const { world, client, patch, act, scrollToEnd } = useCoordinator();
  const input = useRef<HTMLTextAreaElement | null>(null);
  const check = world.check?.place === "chat" ? world.check : null;

  useEffect(() => {
    const box = input.current;
    if (!client.chatAbout || !box) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }, [client.chatAbout]);

  function send(event?: FormEvent) {
    event?.preventDefault();
    const text = client.chatDraft;
    if (!text.trim()) return;
    patch({ chatDraft: "", chatAbout: "" });
    scrollToEnd();
    void act({
      type: "say",
      place: "chat",
      text,
      ...(client.chatAbout ? { about: client.chatAbout } : {}),
    });
  }

  function key(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    send();
  }

  return (
    <form
      onSubmit={send}
      className="sticky -bottom-3 mt-1.5 flex flex-wrap gap-2 border-t border-slate-100 bg-background pt-3 pb-5 md:-bottom-5"
    >
      {check && (
        <div
          role="status"
          data-testid={testIds.typedCheck}
          className="flex basis-full flex-col gap-2 rounded-[10px] border border-violet-300 bg-purple-50 px-3 py-2.5 text-[13px]"
        >
          <span>{check.text}</span>
          <span className="flex flex-wrap gap-2">
            <Button
              type="button"
              data-testid={testIds.typedCheckYes}
              onClick={() => {
                scrollToEnd();
                void act({ type: "check", answer: "yes" });
              }}
            >
              {check.yesLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.typedCheckNo}
              onClick={() => {
                scrollToEnd();
                void act({ type: "check", answer: "no" });
              }}
            >
              No, do nothing
            </Button>
          </span>
        </div>
      )}
      {client.chatAbout && (
        <div
          data-testid={testIds.chatAbout}
          className="flex basis-full items-center gap-1.5 text-xs text-muted-foreground"
        >
          <span className="rounded-full bg-slate-100 px-2 py-0.5">About {client.chatAbout}</span>
          <button
            type="button"
            data-testid={testIds.chatAboutClear}
            aria-label="Remove the topic"
            onClick={() => patch({ chatAbout: "" })}
            className="grid size-6 cursor-pointer place-items-center rounded text-slate-500 hover:bg-slate-100"
          >
            <X aria-hidden="true" className="size-3.5" />
          </button>
        </div>
      )}
      <label htmlFor="chat-input" className="sr-only">
        Message the coordinator
      </label>
      <Textarea
        ref={input}
        id="chat-input"
        rows={1}
        data-testid={testIds.chatInput}
        value={client.chatDraft}
        onChange={(event) => patch({ chatDraft: event.target.value })}
        onKeyDown={key}
        placeholder="Message your coordinator: ask, tell it to push, or give a rule"
        className="max-h-[120px] min-h-10 min-w-0 flex-1 resize-none rounded-[10px] border-slate-300 py-[9px] leading-5 [field-sizing:content]"
      />
      <Button
        type="submit"
        data-testid={testIds.chatSend}
        disabled={!client.chatDraft.trim()}
        className="h-10"
      >
        Send
      </Button>
    </form>
  );
}
