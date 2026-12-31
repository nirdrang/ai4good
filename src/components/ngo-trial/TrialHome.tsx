import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportForm } from "./ReportForm";
import { draftStarted, emptyDraft } from "./draft";
import { Reports } from "./Reports";
import { scrollToReport } from "./scroll";
import { useTrial, type Slot, type Trial } from "./state";
import { trialIds } from "./testids";
import { fixesReady, fixReadyLabel, openReportsLine, partName } from "./view";

export function TrialHome({ onSeeProgress }: { onSeeProgress: () => void }) {
  const trial = useTrial();
  const patch = trial?.patch;
  useEffect(
    () => () => patch?.({ editing: null, askDiscard: false, worksOpen: false, flash: "" }),
    [patch],
  );
  if (!trial) return null;
  const { world, client } = trial;
  const isTrial = world.stage === "ngo_trial";
  if (client.editing && isTrial)
    return (
      <>
        <Flash trial={trial} />
        <ReportForm slot={client.editing} />
      </>
    );
  return (
    <>
      <Flash trial={trial} />
      {isTrial && <DraftStrips trial={trial} />}
      {isTrial && <TrialCard trial={trial} onSeeProgress={onSeeProgress} />}
      {world.stage === "building" && <BuildingCard trial={trial} onSeeProgress={onSeeProgress} />}
      <Reports />
    </>
  );
}

function Flash({ trial }: { trial: Trial }) {
  const { flash } = trial.client;
  if (!flash) return null;
  return (
    <div
      role="status"
      data-testid={trialIds.flash}
      className="fixed inset-x-3 top-[60px] z-40 mx-auto flex max-w-[736px] items-start gap-2 rounded-lg border border-green-200 bg-green-50 px-3 py-2 text-sm text-green-800 shadow-md"
    >
      <span className="grow">{flash}</span>
      <button
        type="button"
        data-testid={trialIds.flashClose}
        aria-label="Close message"
        onClick={() => trial.patch({ flash: "" })}
        className="inline-flex size-8 shrink-0 items-center justify-center"
      >
        <X className="size-4" />
      </button>
    </div>
  );
}

function DraftStrips({ trial }: { trial: Trial }) {
  const { world, client, patch } = trial;
  const [asking, setAsking] = useState<Slot | null>(null);
  if (asking && !client[asking]) setAsking(null);
  const drop = (slot: Slot) => {
    setAsking(null);
    patch({ [slot]: null });
  };
  const strip = (slot: Slot, testId: string, text: string, go: string, dropId: string) => (
    <div
      data-testid={testId}
      className="flex flex-wrap items-center gap-2 rounded-xl border border-orange-300 bg-orange-50 px-3 py-2.5"
    >
      {asking === slot ? (
        <div
          data-testid={trialIds.discardAsk}
          role="group"
          aria-label="Discard this report?"
          className="flex grow flex-wrap items-center gap-2"
        >
          <span className="grow text-sm">Throw away what you wrote?</span>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardYes}
            onClick={() => drop(slot)}
          >
            Yes, discard
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.discardNo}
            onClick={() => setAsking(null)}
          >
            Keep it
          </Button>
        </div>
      ) : (
        <>
          <span className="grow text-sm">{text}</span>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={go}
            onClick={() => patch({ editing: slot, flash: "" })}
          >
            Continue
          </Button>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={dropId}
            onClick={() => (client[slot]?.text.trim() ? setAsking(slot) : drop(slot))}
          >
            Discard
          </Button>
        </>
      )}
    </div>
  );
  const followPart = client.follow?.pick ? partName(world, client.follow.pick.part) : "";
  return (
    <>
      {draftStarted(client.form, true) &&
        strip(
          "form",
          trialIds.draft,
          "You have a report you did not send.",
          trialIds.draftContinue,
          trialIds.draftDiscard,
        )}
      {draftStarted(client.follow, false) &&
        strip(
          "follow",
          trialIds.followDraft,
          `You did not send your check of the fix for ${followPart}.`,
          trialIds.followContinue,
          trialIds.followDiscard,
        )}
    </>
  );
}

function TrialCard({ trial, onSeeProgress }: { trial: Trial; onSeeProgress: () => void }) {
  const { world, client, patch, act } = trial;
  const volunteer = world.volunteer;
  const askRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (client.worksOpen) askRef.current?.scrollIntoView({ block: "nearest" });
  }, [client.worksOpen]);
  const built = world.parts.filter((p) => p.built);
  const notBuilt = world.parts.filter((p) => !p.built);
  const ready = fixesReady(world);
  const openLine = openReportsLine(world);
  return (
    <section
      data-testid={trialIds.card}
      aria-labelledby="trial-h"
      className="flex flex-col gap-3 rounded-[14px] border border-violet-300 bg-violet-50 p-4"
    >
      <h2 id="trial-h" className="m-0 text-lg font-bold">
        Your app is ready to try
      </h2>
      <p className="m-0 text-sm text-slate-700">
        {volunteer} sent it to you on {world.sentOn}. Try the parts below the way your team would
        use them, then tell {volunteer} what you found.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <p
          data-testid={trialIds.stageLine}
          className="m-0 grow text-[13px] font-semibold text-violet-700"
        >
          With you to try · not online yet
        </p>
        <button
          type="button"
          data-testid={trialIds.seeProgress}
          onClick={onSeeProgress}
          className="min-h-11 px-1 text-[13px] font-semibold text-blue-700"
        >
          Your app so far
        </button>
      </div>
      {ready.length > 0 && (
        <button
          type="button"
          data-testid={trialIds.fixReady}
          onClick={() => {
            patch({ flash: "" });
            scrollToReport(ready[0].id);
          }}
          className="flex min-h-11 items-center text-left text-sm font-semibold text-green-700 underline"
        >
          {fixReadyLabel(ready.length)}
        </button>
      )}
      <Button asChild className="min-h-11">
        <a
          href={world.appUrl}
          target="_blank"
          rel="noopener noreferrer"
          data-testid={trialIds.tryApp}
          onClick={() => patch({ opened: true, openedFrom: null })}
        >
          Try your app
        </a>
      </Button>
      {client.opened && client.openedFrom === null && (
        <p data-testid={trialIds.opened} className="m-0 text-[13px] text-slate-700">
          Your app opened in a new tab. Come back to this page to tell {volunteer} what you found.
        </p>
      )}
      <div className="flex flex-col gap-1.5">
        <h3 className="m-0 text-sm font-bold">What to try</h3>
        <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-sm text-slate-700">
          {built.map((part) => (
            <li key={part.id} data-testid={trialIds.part} data-testkey={part.id}>
              {part.name}
            </li>
          ))}
        </ul>
        {notBuilt.length > 0 && (
          <p className="m-0 text-[13px] text-slate-600">
            Not ready yet: {notBuilt.map((p) => p.name).join(", ")}.
          </p>
        )}
      </div>
      {world.works && (
        <div className="flex flex-wrap items-center gap-2">
          <p
            data-testid={trialIds.worksDone}
            className="m-0 grow text-sm font-semibold text-green-800"
          >
            You told {volunteer} it works for you · {world.works.at}
          </p>
          <Button
            variant="outline"
            className="min-h-11"
            data-testid={trialIds.worksUndo}
            onClick={() => {
              void act({ kind: "worksUndo" });
              patch({
                flash: `Taken back. ${volunteer} no longer sees that the app works for you.`,
              });
            }}
          >
            Undo
          </Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          data-testid={trialIds.reportOpen}
          onClick={() =>
            patch((c) => ({
              editing: "form",
              form: c.form ?? emptyDraft(),
              worksOpen: false,
              flash: "",
            }))
          }
          className="min-h-11 flex-[1_1_140px] border-orange-300 bg-orange-50"
        >
          {"This doesn't work"}
        </Button>
        {!world.works && (
          <Button
            variant="outline"
            data-testid={trialIds.worksOpen}
            onClick={() => patch({ worksOpen: true, flash: "" })}
            className="min-h-11 flex-[1_1_140px] border-green-300 bg-green-50"
          >
            This works for us
          </Button>
        )}
      </div>
      <p data-testid={trialIds.notOnline} className="m-0 text-[13px] text-slate-600">
        Neither answer puts your app online.
      </p>
      {client.worksOpen && (
        <div
          ref={askRef}
          data-testid={trialIds.worksAsk}
          role="group"
          aria-labelledby="works-h"
          className="flex flex-col gap-2.5 rounded-xl border border-green-300 bg-background p-3"
        >
          <h3 id="works-h" className="m-0 text-[15px] font-bold">
            Tell {volunteer} the app works for you?
          </h3>
          {openLine && (
            <p data-testid={trialIds.worksOpenReports} className="m-0 text-sm text-orange-800">
              {openLine}
            </p>
          )}
          <p className="m-0 text-sm text-slate-700">
            {volunteer} and ai4good will see that the parts you tried work for {world.ngo}. This
            does not put your app online. You can still report a problem afterwards.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              className="min-h-11"
              data-testid={trialIds.worksConfirm}
              onClick={() => {
                void act({ kind: "worksSay" });
                patch({
                  worksOpen: false,
                  flash: `Sent. ${volunteer} and ai4good see that the app works for you.`,
                });
              }}
            >
              Yes, it works for us
            </Button>
            <Button
              variant="outline"
              className="min-h-11"
              data-testid={trialIds.worksCancel}
              onClick={() => patch({ worksOpen: false })}
            >
              Not yet
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function BuildingCard({ trial, onSeeProgress }: { trial: Trial; onSeeProgress: () => void }) {
  const { world } = trial;
  const volunteer = world.volunteer;
  const back = world.sentBack;
  return (
    <section
      data-testid={trialIds.buildingCard}
      className="flex scroll-mt-[84px] flex-col gap-2 rounded-[14px] border bg-card p-4"
    >
      <h2 className="m-0 text-lg font-bold">
        {back ? `Back with ${volunteer} to fix` : `${volunteer} is building your app`}
      </h2>
      <p className="m-0 text-sm text-slate-700">
        {back
          ? `You sent your app back ${back.at}. ${volunteer} fixes it and sends it to you again to try. Nothing you made is lost.`
          : `When the parts are ready, ${volunteer} sends the app to you to try. You will see it here.`}
      </p>
      {back && (
        <p
          data-testid={trialIds.backNote}
          className="m-0 rounded-lg bg-slate-50 px-2.5 py-2 text-sm text-slate-700"
        >
          Your note: “{back.note}”
        </p>
      )}
      {world.works && (
        <p data-testid={trialIds.worksDone} className="m-0 text-sm text-green-800">
          Before you sent the app back, you told {volunteer} it works for you · {world.works.at}
        </p>
      )}
      <Button
        variant="outline"
        className="min-h-11 self-start"
        data-testid={trialIds.buildingProgress}
        onClick={onSeeProgress}
      >
        See your app so far
      </Button>
    </section>
  );
}
