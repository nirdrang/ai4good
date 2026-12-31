import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeading, SendBox, useSend } from "../parts";
import type { Action, QuestionRow } from "../port";
import { useCoordinator } from "../state";
import { testIds } from "../testids";

export function Questions() {
  const { world } = useCoordinator();
  return (
    <div className="flex max-w-[860px] flex-col gap-3">
      <PageHeading>Questions</PageHeading>
      <p className="m-0 text-[13px] text-muted-foreground">
        Every open question in the project, for you and for {world.project.ngo}. A thread that waits
        on one spends nothing.{" "}
        {world.push.running.length ? "Other threads go on meanwhile." : "No thread is running now."}
      </p>
      {world.questions.map((group) => (
        <Card
          key={group.key}
          data-testid={testIds.questionsGroup}
          aria-labelledby={"questions-" + group.key}
          className="flex flex-col gap-2 px-4 py-3 shadow-none"
          role="region"
        >
          <h2 id={"questions-" + group.key} className="m-0 text-[15px] font-semibold">
            {group.label} · {group.rows.length}
          </h2>
          {group.rows.length === 0 ? (
            <p className="m-0 text-[13px] text-muted-foreground">Nothing here.</p>
          ) : (
            group.rows.map((row) => <Row key={row.key} row={row} />)
          )}
        </Card>
      ))}
    </div>
  );
}

function Row({ row }: { row: QuestionRow }) {
  const { act, go, busy } = useCoordinator();
  const send = useSend();
  const { thread, suggestion, act: next } = row;
  const accept: Action | null = suggestion
    ? { kind: "command", command: { type: "suggestion", id: suggestion, action: "accept" } }
    : null;
  return (
    <div data-testid={testIds.questionRow} className="flex flex-col gap-1 border-t pt-2">
      <span className="text-[11px] text-muted-foreground">{row.meta}</span>
      <span className="text-sm font-semibold">{row.question}</span>
      {row.answer && <span className="text-[13px] text-green-800">Answer: {row.answer}</span>}
      {row.note && (
        <span role="status" className="text-[13px] text-amber-700">
          {row.note}
        </span>
      )}
      <div className="flex flex-wrap gap-2">
        {thread && (
          <Button
            variant="outline"
            size="sm"
            data-testid={testIds.questionOpenThread}
            onClick={() => go({ view: "thread", tid: thread.id })}
          >
            Open thread: {thread.title}
          </Button>
        )}
        <Button
          variant="outline"
          size="sm"
          data-testid={testIds.questionOpenChat}
          onClick={() => go({ view: "chat", about: row.chatTopic || row.question })}
        >
          Discuss with the coordinator
        </Button>
        {next && (
          <Button
            variant={suggestion ? "outline" : "default"}
            size="sm"
            data-testid={testIds.questionAct}
            onClick={() => send("question-" + row.key, next.action)}
          >
            {next.label}
          </Button>
        )}
        {suggestion && accept && (
          <>
            <Button
              size="sm"
              data-testid={testIds.suggestionAccept}
              disabled={busy}
              onClick={() => send("accept-" + row.key, accept)}
            >
              Accept
            </Button>
            <Button
              variant="outline"
              size="sm"
              data-testid={testIds.suggestionDismiss}
              disabled={busy}
              onClick={() => void act({ type: "suggestion", id: suggestion, action: "dismiss" })}
            >
              Dismiss
            </Button>
          </>
        )}
        {next && <SendBox box={"question-" + row.key} action={next.action} />}
        {accept && <SendBox box={"accept-" + row.key} action={accept} />}
      </div>
    </div>
  );
}
