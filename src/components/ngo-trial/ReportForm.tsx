import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { PartId } from "./port";
import { emptyDraft, type Draft } from "./draft";
import { scrollToReport, scrollToTestId } from "./scroll";
import { useTrial, type Slot } from "./state";
import { trialIds } from "./testids";
import { partName, SOMETHING_ELSE } from "./view";

function Choice({
  testId,
  testKey,
  on,
  onPick,
  children,
}: {
  testId: string;
  testKey?: string;
  on: boolean;
  onPick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      data-testid={testId}
      data-testkey={testKey}
      aria-pressed={on}
      onClick={onPick}
      className={cn(
        "flex min-h-11 w-full items-center gap-2.5 rounded-[10px] border px-3 py-1.5 text-left text-sm",
        on
          ? "border-violet-700 bg-violet-50"
          : "border-slate-300 bg-background hover:border-violet-700 hover:bg-violet-50",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-4 shrink-0 rounded-full border-2",
          on ? "border-violet-700 bg-violet-700" : "border-slate-300 bg-background",
        )}
      />
      {children}
    </button>
  );
}

function missingText(draft: Draft): string {
  const empty = draft.text.trim() === "";
  if (!draft.pick && empty) return "Pick a part and say what happened to send.";
  if (!draft.pick) return "Pick a part to send.";
  return "Say what happened to send.";
}

export function ReportForm({ slot }: { slot: Slot }) {
  const trial = useTrial();
  const formRef = useRef<HTMLFormElement | null>(null);
  useEffect(() => {
    formRef.current?.scrollIntoView({ block: "start" });
  }, []);
  if (!trial) return null;
  const { world, client, patch, act, busy } = trial;
  const volunteer = world.volunteer;
  const draft = client[slot] ?? emptyDraft();
  const about = draft.about ? world.reports.find((r) => r.id === draft.about) : undefined;
  const put = (change: Partial<Draft>) =>
    patch((c) => ({ [slot]: { ...(c[slot] ?? emptyDraft()), ...change } }));
  const canSend = draft.pick !== null && draft.text.trim() !== "";
  const textId = "trial-report-text-" + slot;

  const close = (back: boolean) => {
    patch({ [slot]: null, editing: null, askDiscard: false });
    if (back && draft.about) scrollToReport(draft.about);
  };
  const discard = () => {
    if (draft.text.trim() !== "") patch({ askDiscard: true });
    else close(true);
  };
  const send = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSend || !draft.pick || world.stage !== "ngo_trial") return;
    const part: PartId | null = draft.pick.part;
    void act({
      kind: "report",
      part,
      text: draft.text.trim(),
      keepTrying: draft.keepTrying,
      about: draft.about,
    });
    patch({
      [slot]: null,
      editing: null,
      askDiscard: false,
      flash: draft.keepTrying
        ? `Sent to ${volunteer}. You see ${volunteer}’s answer under Your reports.`
        : `Sent. Your app went back to ${volunteer} to fix.`,
    });
    scrollToTestId(draft.keepTrying ? trialIds.reports : trialIds.buildingCard);
  };

  const options: { id: PartId | null; name: string }[] = [
    ...world.parts.filter((p) => p.built).map((p) => ({ id: p.id, name: p.name })),
    { id: null, name: SOMETHING_ELSE },
  ];

  return (
    <form
      ref={formRef}
      data-testid={trialIds.reportForm}
      onSubmit={send}
      className="flex scroll-mt-3 flex-col gap-3.5"
    >
      <h2 className="m-0 text-xl font-bold">{"What doesn't work?"}</h2>
      {about ? (
        <>
          <p data-testid={trialIds.reportFixedPart} className="m-0 text-sm">
            <strong>Part:</strong> {partName(world, about.part)}
          </p>
          <p
            data-testid={trialIds.reportAbout}
            className="m-0 rounded-lg bg-slate-50 px-2.5 py-2 text-sm text-slate-700"
          >
            About the fix for your report of {about.sentAt}: “{about.text}”
          </p>
        </>
      ) : (
        <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
          <legend className="mb-1.5 text-sm font-semibold">Which part? Pick one</legend>
          {options.map((option) => (
            <Choice
              key={option.id ?? "else"}
              testId={trialIds.reportPart}
              testKey={option.id ?? "else"}
              on={draft.pick !== null && draft.pick.part === option.id}
              onPick={() => put({ pick: { part: option.id } })}
            >
              {option.name}
            </Choice>
          ))}
        </fieldset>
      )}
      <div className="flex flex-col gap-1.5">
        <label htmlFor={textId} className="text-sm font-semibold">
          What happened?
        </label>
        <Textarea
          id={textId}
          data-testid={trialIds.reportText}
          rows={4}
          value={draft.text}
          onChange={(event) => put({ text: event.target.value })}
          placeholder="For example: I pressed Sign up for the Saturday shift and nothing happened."
          className="bg-background text-sm"
        />
      </div>
      <fieldset className="m-0 flex flex-col gap-1.5 border-0 p-0">
        <legend className="mb-1.5 text-sm font-semibold">
          Can your team keep trying the rest?
        </legend>
        <Choice
          testId={trialIds.reportKeep}
          on={draft.keepTrying}
          onPick={() => put({ keepTrying: true })}
        >
          Yes, we keep trying
        </Choice>
        <Choice
          testId={trialIds.reportBlocks}
          on={!draft.keepTrying}
          onPick={() => put({ keepTrying: false })}
        >
          <span className="flex flex-col gap-0.5">
            <span>{"No, we can't use it until this is fixed"}</span>
            <span className="text-xs text-orange-800">
              The app goes back to {volunteer} with this report. You try it again when she sends it
              back.
            </span>
          </span>
        </Choice>
      </fieldset>
      <div className="flex flex-wrap gap-2">
        <Button
          type="submit"
          className="min-h-11"
          data-testid={trialIds.reportSend}
          disabled={!canSend || busy}
        >
          {draft.keepTrying ? `Send to ${volunteer}` : `Send the app back to ${volunteer}`}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          data-testid={trialIds.reportCancel}
          onClick={discard}
        >
          Discard
        </Button>
      </div>
      {client.askDiscard && (
        <div
          data-testid={trialIds.discardAsk}
          role="group"
          aria-label="Discard this report?"
          className="flex flex-wrap items-center gap-2 rounded-[10px] border border-orange-300 bg-orange-50 px-2.5 py-2"
        >
          <span className="grow text-sm">Throw away what you wrote?</span>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardYes}
            onClick={() => close(true)}
          >
            Yes, discard
          </Button>
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardNo}
            onClick={() => patch({ askDiscard: false })}
          >
            Keep writing
          </Button>
        </div>
      )}
      {!canSend && (
        <p data-testid={trialIds.reportMissing} className="m-0 text-[13px] text-slate-600">
          {missingText(draft)}
        </p>
      )}
    </form>
  );
}
