import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { ReportId, TrialReport } from "./port";
import { emptyDraft, type Draft } from "./draft";
import { reportAnchor } from "./scroll";
import { useTrial, type Trial } from "./state";
import { trialIds } from "./testids";
import { partName, reportOrder, reportStatus, type Tone } from "./view";

const TONE: Record<Tone, string> = {
  muted: "text-slate-600",
  working: "text-violet-700",
  good: "text-green-700",
  done: "text-green-800",
  warn: "text-orange-800",
};

export function Reports() {
  const trial = useTrial();
  if (!trial || trial.world.reports.length === 0) return null;
  return (
    <section
      data-testid={trialIds.reports}
      aria-labelledby="trial-reports-h"
      className="flex scroll-mt-[84px] flex-col gap-2.5"
    >
      <h2 id="trial-reports-h" className="m-0 text-base font-bold">
        Your reports
      </h2>
      {reportOrder(trial.world).map((report) => (
        <Report key={report.id} trial={trial} report={report} />
      ))}
    </section>
  );
}

const stash = (draft: Draft | null): Record<ReportId, Draft> =>
  draft?.about ? { [draft.about]: draft } : {};

function Report({ trial, report }: { trial: Trial; report: TrialReport }) {
  const { world, client, patch, act } = trial;
  const volunteer = world.volunteer;
  const isTrial = world.stage === "ngo_trial";
  const name = partName(world, report.part);
  const status = reportStatus(world, report);
  const fixed = isTrial && report.state.kind === "fixed";
  const undoable = isTrial && report.state.kind === "worksNow";

  const ok = () => {
    void act({ kind: "fixWorks", report: report.id });
    patch((c) => {
      const drop = c.follow?.about === report.id ? c.follow : null;
      return {
        follow: drop ? null : c.follow,
        dropped: drop ? { ...c.dropped, [report.id]: drop } : c.dropped,
        flash: `Thanks. ${volunteer} sees that ${name} works now.`,
      };
    });
  };
  const undo = () => {
    void act({ kind: "fixWorksUndo", report: report.id });
    patch((c) => {
      const { [report.id]: kept, ...rest } = c.dropped;
      return {
        follow: kept ?? c.follow,
        dropped: kept ? { ...rest, ...stash(c.follow) } : rest,
        flash: `Taken back. ${volunteer} sees that the fix still waits for your check.`,
      };
    });
  };
  const again = () =>
    patch((c) => {
      if (c.follow?.about === report.id) return { editing: "follow", flash: "" };
      const { [report.id]: kept, ...rest } = c.dropped;
      return {
        editing: "follow",
        follow: kept ?? emptyDraft({ part: report.part }, report.id),
        dropped: { ...rest, ...stash(c.follow) },
        flash: "",
      };
    });

  return (
    <article
      id={reportAnchor(report.id)}
      data-testid={trialIds.report}
      data-testkey={report.id}
      className="flex scroll-mt-3 flex-col gap-1.5 rounded-[14px] border bg-card px-3.5 py-3"
    >
      <div className="flex flex-wrap items-baseline gap-2">
        <strong className="grow text-sm">{name}</strong>
        <span className="text-xs text-slate-600">{report.sentAt}</span>
      </div>
      <p className="m-0 text-sm text-slate-700">{report.text}</p>
      <p
        data-testid={trialIds.reportStatus}
        className={cn("m-0 text-[13px] font-semibold", TONE[status.tone])}
      >
        {status.text}
      </p>
      {report.state.kind === "notChanged" && (
        <p className="m-0 text-[13px] text-slate-700">
          {volunteer}: “{report.state.reason}”
        </p>
      )}
      {undoable && (
        <Button
          variant="outline"
          className="min-h-11 self-start"
          data-testid={trialIds.fixedUndo}
          onClick={undo}
        >
          Undo
        </Button>
      )}
      {fixed && client.openedFrom === report.id && (
        <p data-testid={trialIds.fixedOpened} className="m-0 text-[13px] text-slate-700">
          Your app opened in a new tab. Come back here to say whether the fix works.
        </p>
      )}
      {fixed && (
        <div className="flex flex-wrap gap-2">
          <Button asChild className="min-h-11">
            <a
              href={world.appUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid={trialIds.fixedTry}
              onClick={() => patch({ opened: true, openedFrom: report.id })}
            >
              Try your app
            </a>
          </Button>
          <Button
            variant="outline"
            className="min-h-11 border-green-300 bg-green-50"
            data-testid={trialIds.fixedOk}
            onClick={ok}
          >
            {name} works now
          </Button>
          <Button
            variant="outline"
            className="min-h-11 border-orange-300 bg-orange-50"
            data-testid={trialIds.fixedAgain}
            onClick={again}
          >
            Still not working
          </Button>
        </div>
      )}
    </article>
  );
}
