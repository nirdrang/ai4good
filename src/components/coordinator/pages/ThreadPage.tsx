import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PageHeading, PrChip, StepRing } from "../parts";
import type { Message, Step, Thread, ThreadId } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";
import { STATE_TEXT, stepText } from "../view";

const STEP_MARK: Record<Step["state"], { mark: string; className: string; text: string }> = {
  done: { mark: "✓", className: "text-green-700", text: "text-slate-700" },
  now: { mark: "›", className: "text-blue-600", text: "text-foreground" },
  wait: { mark: "?", className: "text-orange-700", text: "text-foreground" },
  todo: { mark: "○", className: "text-slate-400", text: "text-slate-500" },
};

const BADGE: Record<Step["state"], { pill: string; dot: string }> = {
  done: { pill: "border-green-600 bg-green-50", dot: "border-green-600 bg-green-600 text-white" },
  now: { pill: "border-blue-600 bg-blue-50", dot: "border-blue-600 bg-blue-600 text-white" },
  wait: { pill: "border-amber-500 bg-amber-50", dot: "border-amber-500 bg-amber-500 text-white" },
  todo: {
    pill: "border-slate-300 bg-background",
    dot: "border-slate-300 bg-background text-slate-400",
  },
};

const FLASH = "outline-2 outline-amber-500 outline-solid bg-yellow-100";

function byTestId(root: HTMLElement | null, id: string) {
  return root?.querySelector<HTMLElement>(`[data-testid="${id}"]`) ?? null;
}

export function ThreadPage({ tid }: { tid: ThreadId }) {
  const { world, client, patch } = useCoordinator();
  const thread = world.threads.find((t) => t.id === tid);
  const pageRef = useRef<HTMLDivElement | null>(null);
  const [flash, setFlash] = useState<HTMLElement | null>(null);

  const draftOpen =
    !!thread && client.askDraftOpen && thread.id === world.decision.tid && thread.status === "you";

  useEffect(() => {
    if (
      thread &&
      client.askDraftOpen &&
      thread.id === world.decision.tid &&
      thread.status !== "you"
    )
      patch({ askDraftOpen: false, askDraft: null });
  }, [thread, client.askDraftOpen, world.decision.tid, patch]);

  useEffect(() => {
    if (!flash) return;
    const classes = FLASH.split(" ");
    flash.classList.add(...classes);
    const timer = setTimeout(() => flash.classList.remove(...classes), 1800);
    return () => {
      clearTimeout(timer);
      flash.classList.remove(...classes);
    };
  }, [flash]);

  const find = (id: string) => byTestId(pageRef.current, id);
  const reveal = (el: HTMLElement | null) => {
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    setFlash(el);
  };

  useEffect(() => {
    if (!client.focus) return;
    const el = byTestId(
      pageRef.current,
      client.focus === "ask" ? testIds.threadAsk : testIds.threadMerge,
    );
    el?.scrollIntoView({ block: "center" });
    setFlash(el);
    patch({ focus: null });
  }, [client.focus, patch]);

  if (!thread) return <PageHeading>This thread is not in the project</PageHeading>;

  const pick = (index: number, step: Step) => {
    const steps = pageRef.current?.querySelectorAll<HTMLElement>(
      `[data-testid="${testIds.threadStep}"]`,
    );
    const current =
      step.state === "wait" || step.state === "now"
        ? (find(testIds.threadAsk) ?? find(testIds.threadMerge))
        : null;
    reveal(current ?? steps?.[index] ?? find(testIds.threadMerge) ?? find(testIds.threadOutputs));
  };

  const volunteer = world.viewer === "volunteer";

  return (
    <div ref={pageRef} className="flex flex-col gap-3.5">
      {volunteer && (
        <div
          data-testid={testIds.stepBadges}
          className="sticky top-[45px] z-[5] -mx-1 flex flex-wrap items-center gap-1.5 border-b bg-background px-1 py-2 md:top-[37px]"
        >
          {thread.steps.map((step, index) => (
            <button
              key={step.label}
              type="button"
              data-testid={testIds.stepBadge}
              title={step.label}
              onClick={() => pick(index, step)}
              className={cn(
                "inline-flex max-w-[150px] items-center gap-1.5 rounded-full border py-0.5 pr-2.5 pl-0.5 text-[11px]",
                BADGE[step.state].pill,
              )}
            >
              <span
                className={cn(
                  "grid size-[18px] shrink-0 place-items-center rounded-full border-[1.5px] text-[10px] font-extrabold",
                  BADGE[step.state].dot,
                )}
              >
                {step.state === "done" ? "✓" : step.state === "wait" ? "?" : index + 1}
              </span>
              <span className="truncate">{step.label}</span>
            </button>
          ))}
          <span className="ml-auto text-xs font-bold whitespace-nowrap text-slate-700">
            {stepText(thread)}
          </span>
        </div>
      )}
      <Header thread={thread} />
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-2.5">
          <section
            data-testid={testIds.threadChecklist}
            className="max-w-[560px] rounded-xl border bg-card px-3.5 py-3"
          >
            <h2 className="mb-2 text-sm font-bold">{thread.title}: progress</h2>
            {thread.steps.map((step) => (
              <div
                key={step.label}
                data-testid={testIds.threadStep}
                className="flex gap-2 rounded-md py-0.5 text-[13px]"
              >
                <span
                  aria-hidden="true"
                  className={cn("w-4 font-bold", STEP_MARK[step.state].className)}
                >
                  {STEP_MARK[step.state].mark}
                </span>
                <span className={STEP_MARK[step.state].text}>{step.label}</span>
              </div>
            ))}
          </section>
          <section
            data-testid={testIds.threadBrief}
            className="max-w-[560px] rounded-xl border border-violet-200 bg-violet-50/60 px-3.5 py-3"
          >
            <div className="mb-1 text-[11px] font-bold text-violet-700">
              {thread.brief.title} · {thread.brief.when}
            </div>
            {thread.brief.rows.map((row) => (
              <div key={row.label} className="text-[13px] leading-normal">
                <strong>{row.label}:</strong> {row.text}
              </div>
            ))}
          </section>
          <Origin thread={thread} />
          {thread.messages.map((message, index) => (
            <Bubble key={index} message={message} />
          ))}
          {thread.showDecision && !draftOpen && <Ask />}
          {draftOpen && <AskNgoDraft />}
          {thread.ngoAnswer && (
            <div
              data-testid={testIds.ngoAnswer}
              className="flex flex-col gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3"
            >
              <div className="text-[11px] font-bold text-amber-800">
                {world.project.ngo} answered
              </div>
              <div className="text-[13px]">Question: {thread.ngoAnswer.question}</div>
              <div className="text-sm font-semibold">Answer: {thread.ngoAnswer.answer}</div>
              <div>
                <UseAnswer tid={thread.id} />
              </div>
            </div>
          )}
          {thread.canSteer && <Steer thread={thread} />}
          {thread.endedText && <p className="m-0 text-[13px] text-slate-600">{thread.endedText}</p>}
        </div>
        <Outputs thread={thread} />
      </div>
    </div>
  );
}

function Header({ thread }: { thread: Thread }) {
  const { world, client, patch, act } = useCoordinator();
  const confirming = client.confirm?.tid === thread.id ? client.confirm.kind : null;
  const people = [world.project.volunteer, world.project.ngo + " (NGO)", "AI"].join(" · ");
  const stop = () => {
    if (confirming !== "stop") {
      patch({ confirm: { tid: thread.id, kind: "stop" } });
      return;
    }
    patch({ confirm: null });
    void act({ type: "stop", tid: thread.id });
  };
  const merge = () => {
    if (confirming !== "merge") {
      patch({ confirm: { tid: thread.id, kind: "merge" } });
      return;
    }
    patch({ confirm: null });
    void act({ type: "merge", tid: thread.id });
  };
  const stopButton = (
    <Button
      variant="outline"
      data-testid={testIds.threadStop}
      onClick={stop}
      className="text-red-700 hover:text-red-700"
    >
      {confirming === "stop" ? "Confirm stop" : "Stop"}
    </Button>
  );
  return (
    <div
      data-testid={testIds.threadHeader}
      className="flex flex-wrap items-center gap-3 rounded-xl border bg-card px-4 py-3.5 md:gap-4"
    >
      <div className="flex flex-[1_1_100%] flex-col gap-0.5 md:flex-[1_1_auto]">
        <span className="text-[11px] text-muted-foreground">{thread.crumb}</span>
        <h1 className="m-0 text-xl font-bold">{thread.title}</h1>
        <span className="text-[13px] text-slate-700">Goal: {thread.goal}</span>
      </div>
      <span className="inline-flex items-center gap-1.5 text-xs text-slate-700">
        <StepRing thread={thread} />
        {stepText(thread)}
      </span>
      {thread.pr && <PrChip pr={thread.pr} />}
      <span
        data-testid={testIds.threadChip}
        className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold"
      >
        <span
          aria-hidden="true"
          className={cn("size-2 rounded-full bg-current", STATE_TEXT[thread.state])}
        />
        {thread.statusLabel}
      </span>
      {thread.canInvite && (
        <Button
          variant="outline"
          data-testid={testIds.threadInvite}
          onClick={() => void act({ type: "invite", tid: thread.id })}
          className="border-amber-300 bg-amber-50 hover:bg-amber-100"
        >
          Invite {world.project.ngo} (NGO)
        </Button>
      )}
      {thread.invited && (
        <span
          data-testid={testIds.threadPeople}
          className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs"
        >
          {people}
        </span>
      )}
      {thread.canMerge && (
        <Button data-testid={testIds.threadMerge} onClick={merge}>
          {confirming === "merge"
            ? "Confirm merge" + (thread.pr ? " of #" + thread.pr.number : "")
            : "Approve and merge"}
        </Button>
      )}
      {thread.canStopInReview && confirming === "stop" && stopButton}
      {thread.canControl && (
        <>
          <Button
            variant="outline"
            data-testid={testIds.threadPause}
            onClick={() =>
              void act({ type: "thread-pause", tid: thread.id, paused: !thread.paused })
            }
          >
            {thread.paused ? "Resume" : "Pause"}
          </Button>
          {stopButton}
        </>
      )}
      {confirming && (
        <Button
          variant="outline"
          data-testid={testIds.threadCancel}
          onClick={() => patch({ confirm: null })}
        >
          Cancel
        </Button>
      )}
    </div>
  );
}

function Origin({ thread }: { thread: Thread }) {
  const { go } = useCoordinator();
  return (
    <div
      data-testid={testIds.threadOrigin}
      className="flex items-center gap-2 text-xs text-slate-600"
    >
      <span>{thread.origin}</span>
      <Button
        variant="outline"
        size="sm"
        data-testid={testIds.threadToChat}
        onClick={() => go({ view: "chat" })}
        className="h-7 shrink-0 px-2.5"
      >
        ← Project chat
      </Button>
    </div>
  );
}

function Bubble({ message }: { message: Message }) {
  const { world } = useCoordinator();
  const own = message.from === (world.viewer === "ngo" ? "ngo" : "volunteer");
  const who =
    message.from === "coordinator"
      ? world.viewer === "ngo"
        ? "AI helper"
        : "Thread (AI)"
      : message.from === "ngo"
        ? world.project.ngo + " (NGO)"
        : world.project.volunteer;
  return (
    <div
      className={cn(
        "max-w-[560px] rounded-xl border px-3 py-2 text-[13px] leading-snug",
        own ? "self-end" : "self-start",
        message.from === "coordinator" && "border-violet-200 bg-violet-50",
        message.from === "volunteer" && "border-blue-200 bg-blue-50",
        message.from === "ngo" && "border-amber-200 bg-amber-50",
      )}
    >
      <div
        className={cn(
          "text-[11px] font-bold",
          message.from === "coordinator" && "text-violet-700",
          message.from === "volunteer" && "text-blue-700",
          message.from === "ngo" && "text-amber-800",
        )}
      >
        {who}
        {message.when ? " · " + message.when : ""}
      </div>
      <span className="whitespace-pre-wrap">{message.text}</span>
    </div>
  );
}

function Ask() {
  const { world, act, go, patch } = useCoordinator();
  const { decision } = world;
  return (
    <div
      data-testid={testIds.threadAsk}
      className="flex flex-col gap-2 rounded-xl border border-violet-300 bg-violet-50/60 px-3.5 py-3"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-bold text-violet-700">
          This thread is paused on a question for you
        </span>
        <button
          type="button"
          data-testid={testIds.cardQuestions}
          onClick={() => go({ view: "questions" })}
          className="rounded-md bg-slate-100 px-2 text-xs text-slate-700 hover:bg-slate-200"
        >
          All questions
        </button>
      </div>
      <div className="text-sm font-semibold">{decision.question}</div>
      {decision.options.map((option) => (
        <button
          key={option.label}
          type="button"
          data-testid={testIds.threadOption}
          onClick={() => void act({ type: "decide", option: option.label })}
          className="flex min-h-10 w-full items-center gap-2 rounded-[10px] border border-slate-300 bg-background px-3 py-1.5 text-left text-[13px] hover:border-violet-700 hover:bg-violet-50"
        >
          <span className="flex flex-1 flex-col">
            <span>{option.label}</span>
            <span className="text-[11px] text-slate-600">{option.cost}</span>
          </span>
          {option.recommended && (
            <span className="rounded-full bg-violet-700 px-2 py-0.5 text-[11px] font-bold text-white">
              Recommended
            </span>
          )}
        </button>
      ))}
      <div className="text-xs text-slate-600">Why: {decision.why}</div>
      <div>
        <Button
          variant="outline"
          data-testid={testIds.askNgoFromThread}
          onClick={() => patch({ askDraftOpen: true })}
          className="border-amber-300 bg-amber-50 hover:bg-amber-100"
        >
          Ask {world.project.ngo} (NGO) instead
        </Button>
      </div>
    </div>
  );
}

function AskNgoDraft() {
  const { world, client, patch, act } = useCoordinator();
  const ngo = world.project.ngo;
  const text = client.askDraft ?? world.decision.draft;
  return (
    <div
      data-testid={testIds.ngoQuestionDraft}
      className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-3"
    >
      <div className="text-[11px] font-bold text-amber-800">
        Question for {ngo} · the AI wrote it in plain words, you can edit it before it goes
      </div>
      <label htmlFor="ngo-question-text" className="text-xs text-slate-700">
        Question
      </label>
      <textarea
        id="ngo-question-text"
        data-testid={testIds.ngoQuestionText}
        rows={3}
        value={text}
        onChange={(event) => patch({ askDraft: event.target.value })}
        className="resize-y rounded-lg border border-slate-300 bg-background px-2.5 py-2 text-sm focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
      />
      <div className="text-xs text-slate-700">
        Choices {ngo} will see: {world.decision.draftChoices.join(" · ")}
      </div>
      <div className="flex gap-2">
        <Button
          data-testid={testIds.ngoQuestionPost}
          disabled={!text.trim()}
          onClick={() => void act({ type: "ask-ngo", text: text.trim() })}
        >
          Post to {ngo}
        </Button>
        <Button variant="outline" onClick={() => patch({ askDraftOpen: false })}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

function UseAnswer({ tid }: { tid: ThreadId }) {
  const { act } = useCoordinator();
  return (
    <Button data-testid={testIds.useAnswer} onClick={() => void act({ type: "use-answer", tid })}>
      Use answer and resume the thread
    </Button>
  );
}

function Steer({ thread }: { thread: Thread }) {
  const { world, client, patch, act, scrollToEnd } = useCoordinator();
  const draft = client.steerDrafts[thread.id] ?? "";
  const check = world.check && world.check.place === thread.id ? world.check : null;
  const volunteer = world.viewer === "volunteer";
  const setDraft = (value: string) =>
    patch((current) => ({ steerDrafts: { ...current.steerDrafts, [thread.id]: value } }));
  const send = (event?: FormEvent) => {
    event?.preventDefault();
    const text = draft.trim();
    if (!text) return;
    const confirming = client.confirm?.tid === thread.id ? client.confirm.kind : undefined;
    setDraft("");
    scrollToEnd();
    void act({ type: "say", place: thread.id, text, ...(confirming ? { confirming } : {}) });
  };
  const key = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) send(event);
  };
  return (
    <form
      onSubmit={send}
      className="sticky -bottom-3 flex flex-wrap gap-2 border-t border-slate-100 bg-background pt-3 pb-5 md:-bottom-5"
    >
      {check && (
        <div
          role="status"
          data-testid={testIds.typedCheck}
          className="flex basis-full flex-col gap-2 rounded-[10px] border border-violet-300 bg-violet-50/60 px-3 py-2.5 text-[13px]"
        >
          <span>{check.text}</span>
          <span className="flex flex-wrap gap-2">
            <Button
              type="button"
              data-testid={testIds.typedCheckYes}
              onClick={() => void act({ type: "check", answer: "yes" })}
            >
              {check.yesLabel}
            </Button>
            <Button
              type="button"
              variant="outline"
              data-testid={testIds.typedCheckNo}
              onClick={() => void act({ type: "check", answer: "no" })}
            >
              No, do nothing
            </Button>
          </span>
        </div>
      )}
      <label htmlFor="steer-input" className="sr-only">
        Reply in this thread
      </label>
      <textarea
        id="steer-input"
        data-testid={testIds.steerInput}
        rows={1}
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        onKeyDown={key}
        placeholder={
          volunteer
            ? "Reply in this thread, for example: keep the form to one page"
            : "Reply in this discussion"
        }
        className="max-h-[120px] min-h-10 min-w-0 flex-1 resize-none rounded-[10px] border border-slate-300 bg-background px-3 py-[9px] leading-5 [field-sizing:content] focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none"
      />
      <Button
        type="submit"
        data-testid={testIds.steerSend}
        disabled={!draft.trim()}
        className="h-10"
      >
        Send
      </Button>
    </form>
  );
}

function Outputs({ thread }: { thread: Thread }) {
  const [notice, setNotice] = useState(false);
  return (
    <aside className="flex w-full shrink-0 flex-col gap-3 md:w-[270px]">
      <section
        data-testid={testIds.threadOutputs}
        className="rounded-xl border bg-card px-3.5 py-3"
      >
        <h2 className="mb-2 text-sm font-bold">{thread.outputsTitle}</h2>
        {thread.outputs.length === 0 && (
          <p className="m-0 text-[13px] text-muted-foreground">None yet.</p>
        )}
        {thread.outputs.map((output) => (
          <button
            key={output}
            type="button"
            data-testid={testIds.threadOutput}
            onClick={() => setNotice(true)}
            className="block py-0.5 text-left text-[13px] text-blue-700 underline underline-offset-2"
          >
            {output}
          </button>
        ))}
        {notice && (
          <p role="status" className="mt-1.5 mb-0 text-xs text-muted-foreground">
            The pull request and the preview open on GitHub once the project is connected.
          </p>
        )}
      </section>
    </aside>
  );
}
