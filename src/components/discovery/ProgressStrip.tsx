import { useState, type ReactNode, type Ref } from "react";
import type { BriefSnapshot, BriefTopic } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { SCREEN, TEXT } from "./a11y";
import { progressOf, topicSettled } from "./model";

function segmentClass(topic: BriefTopic, current: boolean): string {
  if (current) return "bg-muted-foreground";
  if (topicSettled(topic)) return "bg-usage-ok";
  if (topic.state.kind === "not-sure") return "bg-usage-warn";
  return "bg-border";
}

const PHONE_BUTTON = "h-auto min-h-11 flex-auto px-1.5";

export function ProgressStrip({
  brief,
  projectTitle,
  organizationName,
  stage,
  saveState,
  blocked,
  notice,
  ready,
  phone = false,
  account,
  currentTopicId,
  briefRef,
  questionsRef,
  filesRef,
  onOpenBrief,
  onOpenQuestions,
  onOpenFiles,
  onOpenReview,
}: {
  brief: BriefSnapshot;
  projectTitle: string;
  organizationName: string;
  stage: string;
  saveState: string;
  blocked: string | null;
  notice: string | null;
  ready: boolean;
  phone?: boolean;
  account: ReactNode;
  currentTopicId: string | null;
  briefRef: Ref<HTMLButtonElement>;
  questionsRef: Ref<HTMLButtonElement>;
  filesRef: Ref<HTMLButtonElement>;
  onOpenBrief(): void;
  onOpenQuestions(): void;
  onOpenFiles(): void;
  onOpenReview(): void;
}) {
  const [tried, setTried] = useState(false);
  const progress = progressOf(brief);
  const message = tried && blocked ? blocked : notice;
  const hint = message ? (
    <p role="status" className="m-0 basis-full text-sm font-semibold">
      {message}
    </p>
  ) : null;
  const review = (label: string, testId?: string) => (
    <Button
      type="button"
      data-testid={testId}
      variant={ready ? "default" : "outline"}
      className={phone ? PHONE_BUTTON : "ml-auto h-auto min-h-11"}
      onClick={() => {
        setTried(blocked !== null);
        if (!blocked) onOpenReview();
      }}
    >
      {label}
    </Button>
  );
  if (phone) {
    const keptOpen = brief.topics.filter((topic) => topic.state.kind === "not-sure").length;
    const progressHint = ready ? TEXT.readyToReview : keptOpen > 0 ? TEXT.keptOpenCount(keptOpen) : "";
    return (
      <header
        role={SCREEN.progress.role}
        aria-label={SCREEN.progress.name}
        className="flex shrink-0 flex-col gap-2 border-b border-border bg-background pb-2"
      >
        <div className="flex items-center gap-2">
          <div className="flex min-w-0 flex-1 flex-col">
            <h1 className="m-0 truncate !text-lg font-bold !leading-6">{projectTitle}</h1>
            <p className="m-0 text-[13px] leading-[18px] text-muted-foreground">
              {`${organizationName} · ${saveState}`}
            </p>
          </div>
          {account}
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between gap-2">
            <span data-testid="progress-label" className="text-sm font-semibold">
              {TEXT.topicsAnswered(progress.agreed, progress.total)}
            </span>
            <span className="text-[13px] text-muted-foreground">{progressHint}</span>
          </div>
          <div aria-hidden="true" className="flex gap-1">
            {brief.topics.map((topic) => (
              <span
                key={topic.id}
                className={`block h-1.5 flex-1 rounded-full ${segmentClass(topic, topic.id === currentTopicId)}`}
              />
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button
            ref={questionsRef}
            type="button"
            variant="outline"
            data-testid="open-questions"
            className={PHONE_BUTTON}
            onClick={onOpenQuestions}
          >
            Questions
          </Button>
          <Button
            ref={briefRef}
            type="button"
            variant="outline"
            data-testid="open-brief"
            className={PHONE_BUTTON}
            onClick={onOpenBrief}
          >
            Your brief
          </Button>
          <Button
            ref={filesRef}
            type="button"
            variant="outline"
            data-testid="open-files"
            className={PHONE_BUTTON}
            onClick={onOpenFiles}
          >
            {SCREEN.files.name}
          </Button>
          {review(TEXT.headerReview, "header-review")}
        </div>
        {hint}
      </header>
    );
  }
  return (
    <div
      role={SCREEN.progress.role}
      aria-label={SCREEN.progress.name}
      className="sticky top-0 z-20 flex shrink-0 flex-wrap items-center gap-2 bg-background py-2"
    >
      <p className="m-0 text-sm text-muted-foreground">{`${projectTitle} · ${organizationName}`}</p>
      <p className="m-0 text-sm">{stage}</p>
      <p className="m-0 text-sm font-semibold">{progress.percent}%</p>
      <p className="m-0 text-sm">{TEXT.topicsAnswered(progress.agreed, progress.total)}</p>
      <p aria-live="polite" className="m-0 text-sm text-muted-foreground">{saveState}</p>
      {review(SCREEN.finish.name)}
      {account}
      {hint}
    </div>
  );
}
