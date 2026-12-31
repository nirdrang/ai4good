import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { TrialHome, useTrial } from "@/components/ngo-trial";
import { PageHeading } from "../parts";
import type { NgoAsk, NgoSent } from "../port";
import { useCoordinator, type NgoDraft } from "../state";
import { testIds } from "../testids";

export function NgoHome() {
  const { world, go, client, patch } = useCoordinator();
  const { ngo, project, badges } = world;
  const asksRef = useRef<HTMLElement | null>(null);
  const trialForm = useTrial()?.client.editing != null;

  useEffect(() => {
    if (client.focus !== "ask") return;
    asksRef.current?.scrollIntoView({ block: "start" });
    patch({ focus: null });
  }, [client.focus, patch]);

  if (trialForm)
    return (
      <div className="flex max-w-[760px] flex-col gap-4">
        <PageHeading>Hi {project.ngo}</PageHeading>
        <TrialHome onSeeProgress={() => go({ view: "pm" })} />
      </div>
    );

  return (
    <div className="flex max-w-[760px] flex-col gap-4">
      <PageHeading>Hi {project.ngo}</PageHeading>
      <TrialHome onSeeProgress={() => go({ view: "pm" })} />
      <section
        ref={asksRef}
        className="flex scroll-mt-3 flex-col gap-2.5 rounded-xl border bg-card px-4 py-3.5"
      >
        <h2 className="m-0 text-base font-bold">
          Questions from {project.volunteer}
          {badges.ngoHome > 0 && " · " + badges.ngoHome}
        </h2>
        {ngo.asks.length === 0 && (
          <p className="m-0 text-sm text-muted-foreground">
            No questions right now. {project.volunteer} will ask when she needs your knowledge.
          </p>
        )}
        {ngo.asks.map((ask) => (
          <AskCard key={ask.id} ask={ask} />
        ))}
        {ngo.sent.map((sent) => (
          <SentRow key={sent.id} sent={sent} />
        ))}
      </section>
      {ngo.invites.map((invite) => (
        <div
          key={invite.id}
          data-testid={testIds.ngoInvite}
          data-testkey={invite.id}
          className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3"
        >
          <span className="grow text-sm">
            {project.volunteer} invited you to a discussion: <strong>{invite.title}</strong>
          </span>
          <Button
            variant="outline"
            data-testid={testIds.ngoInviteOpen}
            onClick={() => go({ view: "thread", tid: invite.id })}
          >
            Open the discussion
          </Button>
        </div>
      ))}
      <section data-testid={testIds.weeklyUpdate} className="rounded-xl border bg-card px-4 py-3.5">
        <h2 className="m-0 mb-2 text-base font-bold">What changed this week</h2>
        <ul className="m-0 list-disc pl-[18px] text-sm leading-relaxed">
          {ngo.weekly.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
        <button
          type="button"
          onClick={() => go({ view: "pm" })}
          className="mt-1 inline-flex min-h-9 items-center text-sm text-blue-700 underline"
        >
          Your app so far: {ngo.progress.percent}% done
        </button>
      </section>
    </div>
  );
}

function AskCard({ ask }: { ask: NgoAsk }) {
  const { world, client, patch, act, go, busy } = useCoordinator();
  const volunteer = world.project.volunteer;
  const draft: NgoDraft = client.ngoDrafts[ask.id] ?? {
    pick: ask.pick,
    note: ask.note,
    own: ask.own,
  };
  const other = draft.pick === ask.options.length;
  const words = other ? draft.own : draft.note;
  const canSend = draft.pick !== null && (!other || words.trim() !== "");
  const noteId = "ngo-note-" + ask.id;

  const edit = (change: Partial<NgoDraft>) =>
    patch((c) => ({ ngoDrafts: { ...c.ngoDrafts, [ask.id]: { ...draft, ...change } } }));
  const forget = () =>
    patch((c) => ({
      ngoDrafts: Object.fromEntries(Object.entries(c.ngoDrafts).filter(([id]) => id !== ask.id)),
    }));

  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSend || draft.pick === null) return;
    void act({ type: "ngo-answer", askId: ask.id, pick: draft.pick, words });
    forget();
    if (client.chatAbout === ask.chatTopic) patch({ chatAbout: "" });
  };

  return (
    <form
      data-testid={testIds.ngoQuestion}
      data-testkey={ask.id}
      onSubmit={send}
      className="flex flex-col gap-2 rounded-xl border border-actor-ngo-line bg-actor-ngo-soft px-3.5 py-3"
    >
      <span className="text-xs text-amber-800">
        Asked by {volunteer} {ask.ago} · it holds up {ask.blocks}
        {ask.reminded && " · " + volunteer + " sent a reminder"}
      </span>
      <span className="text-[15px] font-semibold">{ask.question}</span>
      {[...ask.options, "Something else"].map((label, index) => {
        const on = draft.pick === index;
        return (
          <button
            key={label}
            type="button"
            data-testid={testIds.ngoOption}
            aria-pressed={on}
            onClick={() => edit({ pick: index })}
            className={cn(
              "flex min-h-10 w-full items-center gap-2 rounded-[10px] border px-3 py-1.5 text-left text-[13px]",
              on
                ? "border-actor-ngo bg-amber-100"
                : "border-slate-300 bg-background hover:border-actor-ai hover:bg-actor-ai-soft",
            )}
          >
            <span className="grow">{label}</span>
            {index === ask.recommended && (
              <span className="text-[11px] font-bold text-amber-800">
                {`${volunteer}'s suggestion`}
              </span>
            )}
          </button>
        );
      })}
      <label htmlFor={noteId} className="text-xs text-slate-700">
        {other ? "Your answer, in your words" : "Anything to add (optional)"}
      </label>
      <Input
        id={noteId}
        data-testid={testIds.ngoNote}
        value={words}
        onChange={(event) =>
          edit(other ? { own: event.target.value } : { note: event.target.value })
        }
        className="h-[38px] bg-background"
      />
      <div className="flex flex-wrap gap-2">
        {ask.canOpenThread && (
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.ngoOpenThread}
            onClick={() => go({ view: "thread", tid: ask.tid })}
          >
            See the discussion
          </Button>
        )}
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.ngoOpenChat}
          onClick={() => go({ view: "chat", about: ask.chatTopic })}
        >
          Ask the AI helper about this
        </Button>
      </div>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" data-testid={testIds.ngoSend} disabled={!canSend || busy}>
          Send answer to {volunteer}
        </Button>
        {ask.changing && (
          <Button
            type="button"
            variant="outline"
            data-testid={testIds.ngoKeep}
            onClick={() => {
              void act({ type: "ngo-keep", askId: ask.id });
              forget();
            }}
          >
            Keep my old answer
          </Button>
        )}
      </div>
    </form>
  );
}

function SentRow({ sent }: { sent: NgoSent }) {
  const { world, act } = useCoordinator();
  const volunteer = world.project.volunteer;
  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-green-800">
      <span>
        Sent: {sent.question} · your answer: {sent.answer} ·{" "}
        {sent.used ? volunteer + " used your answer" : volunteer + " has not used it yet"}
      </span>
      {!sent.used && (
        <Button
          type="button"
          variant="outline"
          data-testid={testIds.ngoChange}
          onClick={() => void act({ type: "ngo-change", askId: sent.id })}
        >
          Change my answer
        </Button>
      )}
    </div>
  );
}
