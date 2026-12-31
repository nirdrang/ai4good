import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ChatEntry, RichPart, Speaker } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

const SPEAKER: Record<Speaker, { box: string; who: string; mine: boolean }> = {
  coordinator: {
    box: "border-violet-200 bg-actor-ai-soft",
    who: "text-actor-ai",
    mine: false,
  },
  ngo: { box: "border-actor-ngo-line bg-actor-ngo-soft", who: "text-amber-800", mine: true },
  volunteer: { box: "border-actor-dev-line bg-actor-dev-soft", who: "text-blue-700", mine: false },
};

export function NgoChat() {
  const { world, client, patch, act, scrollToEnd } = useCoordinator();
  const { project } = world;
  const input = useRef<HTMLTextAreaElement | null>(null);
  const empty = client.chatDraft.trim() === "";

  useEffect(() => {
    const box = input.current;
    if (!box || !client.chatAbout) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }, [client.chatAbout]);

  const names: Record<Speaker, string> = {
    coordinator: "AI helper",
    ngo: project.ngo + " (NGO)",
    volunteer: project.volunteer,
  };

  const send = () => {
    const text = client.chatDraft.trim();
    if (!text) return;
    const about = client.chatAbout;
    patch({ chatDraft: "", chatAbout: "" });
    void act({ type: "say", place: "chat", text, ...(about ? { about } : {}) }).then(scrollToEnd);
    scrollToEnd();
  };

  return (
    <div className="flex min-h-full max-w-[820px] flex-col gap-3">
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-flex size-[30px] shrink-0 items-center justify-center rounded-full bg-actor-ai text-[13px] font-bold text-white"
        >
          AI
        </span>
        <div className="grow">
          <h1 className="m-0 text-xl font-bold">Project chat</h1>
          <span className="text-xs text-muted-foreground">
            With {project.volunteer} and the AI helper. {project.volunteer} can read what you write
            here.
          </span>
        </div>
      </div>
      {world.chat.feed.map((entry, index) => (
        <Entry key={index} entry={entry} names={names} />
      ))}
      <div className="grow" />
      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="sticky -bottom-3 mt-1.5 flex flex-wrap gap-2 border-t border-slate-100 bg-background pt-3 pb-5 md:-bottom-5"
      >
        {client.chatAbout && (
          <div
            data-testid={testIds.chatAbout}
            className="flex basis-full items-center gap-1.5 text-xs text-slate-600"
          >
            <span className="rounded-full bg-slate-100 px-2 py-0.5">About {client.chatAbout}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              data-testid={testIds.chatAboutClear}
              aria-label="Remove the topic"
              onClick={() => patch({ chatAbout: "" })}
              className="size-9 text-slate-500"
            >
              <X aria-hidden="true" />
            </Button>
          </div>
        )}
        <label htmlFor="chat-input" className="sr-only">
          Message the AI helper
        </label>
        <textarea
          ref={input}
          id="chat-input"
          rows={1}
          data-testid={testIds.chatInput}
          value={client.chatDraft}
          placeholder="Ask about the project"
          onChange={(event) => patch({ chatDraft: event.target.value })}
          onKeyDown={(event) => {
            if (event.key !== "Enter" || event.shiftKey) return;
            event.preventDefault();
            send();
          }}
          className="max-h-[120px] min-h-10 min-w-0 flex-1 resize-none rounded-[10px] border border-slate-300 bg-background px-3 py-[9px] text-base leading-5 [field-sizing:content] placeholder:text-muted-foreground focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
        />
        <Button type="submit" data-testid={testIds.chatSend} disabled={empty} className="h-10">
          Send
        </Button>
      </form>
    </div>
  );
}

function Entry({ entry, names }: { entry: ChatEntry; names: Record<Speaker, string> }) {
  switch (entry.kind) {
    case "day":
      return (
        <div className="mt-2 flex items-center gap-2.5 text-xs font-semibold text-slate-500">
          <span className="h-px grow bg-slate-200" />
          {entry.text}
          <span className="h-px grow bg-slate-200" />
        </div>
      );
    case "event":
      return <div className="py-0.5 text-xs text-slate-500">{entry.text}</div>;
    case "message": {
      const look = SPEAKER[entry.from];
      return (
        <div
          className={cn(
            "max-w-[640px] rounded-xl border px-3.5 py-2.5 text-sm leading-normal",
            look.box,
            look.mine ? "self-end" : "self-start",
          )}
        >
          <div className={cn("mb-0.5 text-[11px] font-bold", look.who)}>{names[entry.from]}</div>
          {entry.parts.map((part, index) => (
            <Part key={index} part={part} />
          ))}
        </div>
      );
    }
    case "thread":
    case "actions":
    case "decision":
      return null;
  }
}

function Part({ part }: { part: RichPart }) {
  const { go } = useCoordinator();
  switch (part.kind) {
    case "text":
      return <span>{part.text}</span>;
    case "thread":
      return (
        <button
          type="button"
          data-testid={testIds.threadChip}
          onClick={() => go({ view: "thread", tid: part.tid })}
          className="mx-0.5 inline-flex items-center rounded-md bg-indigo-100 px-2 text-[13px] text-blue-800"
        >
          {part.label}
        </button>
      );
    case "memory":
    case "questions":
      return null;
  }
}
