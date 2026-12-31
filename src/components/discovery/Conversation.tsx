import { Fragment, useLayoutEffect, useRef, type ReactNode } from "react";
import type { BriefQuestion, DiscoveryUIMessage } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { NAME, SCREEN, TEXT } from "./a11y";
import { isReply, presentMessages, reportedFile, type Draft, type PresentedMessage } from "./model";
import { QuestionGroup } from "./QuestionGroup";

function latestReply(node: HTMLElement): HTMLElement | null {
  const replies = node.querySelectorAll(`article[aria-label="${NAME.aiReply}"]`);
  const last = replies.length > 0 ? replies.item(replies.length - 1) : null;
  return last instanceof HTMLElement ? last : null;
}

function anchorOf(node: HTMLElement, reply: HTMLElement): Element {
  const first = node.querySelectorAll(`article[aria-label="${NAME.aiReply}"]`).length <= 1;
  return (first ? node.querySelector('[data-testid="intro"]') : null) ?? reply;
}

function topIn(node: HTMLElement, item: Element): number {
  return item.getBoundingClientRect().top - node.getBoundingClientRect().top + node.scrollTop;
}

function FactList({ facts }: { facts: readonly string[] }) {
  return (
    <ul className="my-2 flex list-disc flex-col gap-1 pl-5">
      {facts.map((fact, index) => (
        <li key={index} className="[overflow-wrap:anywhere]">
          {fact}
        </li>
      ))}
    </ul>
  );
}

export function ChatMessage({
  message,
  compact,
  highlight = null,
  children,
}: {
  message: PresentedMessage;
  compact: boolean;
  highlight?: string | null;
  children?: ReactNode;
}) {
  const name = message.report
    ? NAME.fileReport(message.report.fileName)
    : message.role === "assistant"
      ? NAME.aiReply
      : NAME.yourTurn;
  return (
    <article
      aria-label={name}
      data-testid={message.report ? "file-report" : undefined}
      className={
        message.role === "assistant"
          ? `rounded-lg border border-border bg-card ${compact ? "p-3" : "p-4"}`
          : `rounded-lg bg-muted ${compact ? "p-3" : "p-4"}`
      }
    >
      <h2 className="sr-only">{name}</h2>
      {message.about ? (
        <p className="m-0 pb-2 text-sm text-muted-foreground [overflow-wrap:anywhere]">{TEXT.aboutFile.heading(message.about)}</p>
      ) : null}
      {message.paragraphs.map((paragraph, index) => {
        const current = highlight === paragraph;
        return (
          <p
            key={`${message.id}-p-${index}`}
            aria-current={current ? "true" : undefined}
            className={
              current
                ? "mt-2 whitespace-pre-line rounded-md bg-accent px-2 py-1 outline outline-2 outline-offset-2 outline-ring first:mt-0"
                : "mt-2 whitespace-pre-line first:mt-0"
            }
          >
            {paragraph}
          </p>
        );
      })}
      {message.facts ? (
        <>
          <FactList facts={message.facts.items} />
          {message.facts.dropped.length > 0 ? (
            <>
              <p className="m-0">{TEXT.fileCorrected.dropped}</p>
              <FactList facts={message.facts.dropped} />
            </>
          ) : null}
          {message.facts.after ? <p className="m-0">{message.facts.after}</p> : null}
        </>
      ) : null}
      {message.filed.map((title, index) => (
        <p key={`${message.id}-f-${index}`} className="mt-2 text-sm">
          {TEXT.added}: {title}
        </p>
      ))}
      {message.receipt ? <p className="mt-2 text-sm text-muted-foreground">{message.receipt}</p> : null}
      {children}
    </article>
  );
}

export function Conversation({
  messages,
  questions,
  drafts,
  bound,
  target,
  settled,
  replyBox,
  highlight,
  focusId,
  focusNonce,
  tags,
  reasons,
  importances,
  oneAtATime,
  canToggle,
  canAdvance,
  canGoBack,
  compact = false,
  tail,
  intro,
  closing,
  thinking,
  requestChanged = false,
  boxEmpty,
  waitingCorrections,
  correction,
  onOpenBrief,
  onPick,
  onWriteOwn,
  offerSave,
  onCancel,
  onSave,
  canSave,
  onShowOne,
  onShowTogether,
  onNext,
  onPrevious,
}: {
  messages: readonly DiscoveryUIMessage[];
  questions: readonly BriefQuestion[];
  drafts: Readonly<Record<string, Draft>>;
  bound: string | null;
  target: string | null;
  settled: boolean;
  replyBox: boolean;
  highlight: { messageId: string; text: string } | null;
  focusId: string | null;
  focusNonce: number;
  tags: Readonly<Record<string, "carried" | "changing" | "review" | null>>;
  reasons: Readonly<Record<string, string | null>>;
  importances: Readonly<Record<string, string>>;
  oneAtATime: boolean;
  canToggle: boolean;
  canAdvance: boolean;
  canGoBack: boolean;
  compact?: boolean;
  tail?: ReactNode;
  intro?: string | null;
  closing?: string | null;
  thinking?: string | null;
  requestChanged?: boolean;
  boxEmpty: boolean;
  waitingCorrections: Readonly<Record<string, string>>;
  correction: { cost: string | null; onStart(fileId: string): void } | null;
  onOpenBrief?(): void;
  onPick(questionId: string, draft: Draft | null): void;
  onWriteOwn?(questionId: string): void;
  offerSave?(questionId: string): boolean;
  onCancel?(questionId: string): void;
  onSave?(questionId: string): void;
  canSave?(questionId: string): boolean;
  onShowOne(): void;
  onShowTogether(): void;
  onNext(): void;
  onPrevious(): void;
}) {
  let lastAssistantId = "";
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const message = messages[index];
    if (message && isReply(message)) {
      lastAssistantId = message.id;
      break;
    }
  }
  const scroller = useRef<HTMLDivElement>(null);
  const followRef = useRef(true);
  const intentRef = useRef(true);
  const adjustingRef = useRef(false);
  const openedAt = useRef(lastAssistantId);
  const showTarget = useRef(true);
  intentRef.current = followRef.current;
  const presented = presentMessages(messages);
  const introAt = presented.findIndex((message) => message.role === "assistant" && message.report === null);
  const request = presented.find((message) => message.role === "user");
  const answersAboutFile = [...presented].reverse().find((message) => message.role === "user")?.about != null;
  const introLine = intro ? (
    <p data-testid="intro" className="m-0 text-sm text-muted-foreground">
      {intro}
    </p>
  ) : null;
  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node) return;
    const reply = latestReply(node);
    if (!reply) return;
    const atLoad = lastAssistantId === openedAt.current;
    const count = node.querySelectorAll(`article[aria-label="${NAME.aiReply}"]`).length;
    const pinTop = atLoad ? count <= 1 || reply.offsetHeight > node.clientHeight : intentRef.current;
    showTarget.current = atLoad || !answersAboutFile;
    if (!atLoad && !pinTop) return;
    adjustingRef.current = true;
    node.scrollTop = pinTop ? topIn(node, anchorOf(node, reply)) : node.scrollHeight;
    adjustingRef.current = false;
  }, [lastAssistantId]);
  const shownIds = (thinking ? [] : questions).map((question) => question.id);
  const targetAt = target === null ? -1 : shownIds.indexOf(target);
  useLayoutEffect(() => {
    const node = scroller.current;
    if (!node || !settled || !showTarget.current) return;
    showTarget.current = false;
    if (node.querySelectorAll(`article[aria-label="${NAME.aiReply}"]`).length <= 1) return;
    const card = node.querySelectorAll('[data-testid="answer-card"]').item(targetAt);
    if (!(card instanceof HTMLElement)) return;
    adjustingRef.current = true;
    node.scrollTop = topIn(node, card);
    adjustingRef.current = false;
  }, [lastAssistantId, settled, targetAt]);
  function onLogScroll() {
    if (adjustingRef.current) return;
    const node = scroller.current;
    if (!node) return;
    const reply = latestReply(node);
    if (!reply) return;
    followRef.current = node.scrollTop + 8 >= topIn(node, anchorOf(node, reply));
  }
  const lastMessage = messages.length > 0 ? messages[messages.length - 1] : undefined;
  const reportId = lastMessage && reportedFile(lastMessage) ? lastMessage.id : "";
  const seenReports = useRef<Set<string> | null>(null);
  seenReports.current ??= new Set(messages.filter((message) => reportedFile(message)).map((message) => message.id));
  useLayoutEffect(() => {
    if (!reportId || seenReports.current?.has(reportId)) return;
    seenReports.current?.add(reportId);
    const node = scroller.current;
    if (!node || !followRef.current || !boxEmpty) return;
    const report = node.querySelectorAll('[data-testid="file-report"]');
    adjustingRef.current = true;
    node.scrollTop = topIn(node, report.item(report.length - 1));
    adjustingRef.current = false;
  }, [reportId, boxEmpty]);
  const lastUserId = lastMessage?.role === "user" ? lastMessage.id : "";
  const seenUser = useRef<string | null>(null);
  useLayoutEffect(() => {
    if (seenUser.current === null) {
      seenUser.current = lastUserId;
      return;
    }
    if (!lastUserId || seenUser.current === lastUserId) return;
    seenUser.current = lastUserId;
    const node = scroller.current;
    if (!node) return;
    const people = node.querySelectorAll(`article[aria-label="${NAME.yourTurn}"]`);
    const line = people.item(people.length - 1);
    if (line instanceof HTMLElement) line.scrollIntoView({ block: "nearest" });
  }, [lastUserId]);
  useLayoutEffect(() => {
    if (!highlight) return;
    const current = scroller.current?.querySelector("[aria-current='true']");
    if (current instanceof HTMLElement) current.scrollIntoView({ block: "nearest" });
  }, [highlight]);
  return (
    <div
      ref={scroller}
      role={SCREEN.conversation.role}
      aria-label={SCREEN.conversation.name}
      className={`relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overscroll-contain ${compact ? "gap-3" : "gap-4"}`}
      onScroll={onLogScroll}
    >
      {introAt === -1 ? introLine : null}
      {presented.map((message, position) => {
        const { report } = message;
        return (
          <Fragment key={message.id}>
            {position === introAt ? introLine : null}
            <ChatMessage
              message={message}
              compact={compact}
              highlight={highlight?.messageId === message.id ? highlight.text : null}
            >
              {requestChanged && onOpenBrief && message === request && message.paragraphs[0] === TEXT.source.intake ? (
                <div data-testid="request-changed" className="mt-2 flex flex-col items-start">
                  <p className="m-0 text-sm text-muted-foreground">{TEXT.requestChanged}</p>
                  <Button
                    type="button"
                    variant="link"
                    className="h-auto min-h-11 px-0 text-sm font-semibold text-foreground underline transition-none"
                    onClick={onOpenBrief}
                  >
                    {TEXT.openYourBrief}
                  </Button>
                </div>
              ) : null}
              {report && correction ? (
                <div className="mt-2 flex flex-col items-start gap-2">
                  <p className="m-0">
                    {[TEXT.fileReport.invite, correction.cost, questions.length > 0 ? TEXT.fileReport.orAnswer : null]
                      .filter(Boolean)
                      .join(" ")}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                    id={`discovery-correct-${report.fileId}`}
                    aria-label={NAME.addOrCorrect(report.fileName)}
                    className="h-auto min-h-11"
                    onClick={() => correction.onStart(report.fileId)}
                  >
                    {TEXT.fileReport.button}
                  </Button>
                </div>
              ) : null}
              {report && waitingCorrections[report.fileId] ? (
                <p className="m-0 mt-2 whitespace-pre-line text-sm text-muted-foreground">
                  {TEXT.waitingText(waitingCorrections[report.fileId])}
                </p>
              ) : null}
            </ChatMessage>
          </Fragment>
        );
      })}
      {closing ? (
        <p data-testid="chat-closed" className="m-0 text-sm text-muted-foreground">
          {closing}
        </p>
      ) : null}
      {thinking ? (
        <div
          data-testid="thinking"
          role="status"
          className="flex items-center gap-2 self-start rounded-lg border border-border bg-card px-4 py-3 text-sm"
        >
          <span aria-hidden="true" className="flex gap-1">
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground" />
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:150ms]" />
            <span className="size-1.5 animate-pulse rounded-full bg-muted-foreground [animation-delay:300ms]" />
          </span>
          {thinking}
        </div>
      ) : null}
      {canToggle && !thinking ? (
        <Button type="button" variant="outline" className="h-auto min-h-11 self-start" onClick={oneAtATime ? onShowTogether : onShowOne}>
          {oneAtATime ? TEXT.showTogether : TEXT.oneAtATime}
        </Button>
      ) : null}
      {(thinking ? [] : questions).map((question) => (
        <QuestionGroup
          key={question.id}
          question={question}
          importance={importances[question.id]}
          draft={drafts[question.id]}
          inReplyBox={bound === question.id}
          replyBox={replyBox}
          tag={tags[question.id] ?? null}
          reason={reasons[question.id]}
          focused={focusId === question.id}
          focusNonce={focusNonce}
          compact={compact}
          onPick={onPick}
          onWriteOwn={onWriteOwn ? () => onWriteOwn(question.id) : undefined}
          onSave={onSave && offerSave?.(question.id) ? () => onSave(question.id) : undefined}
          onCancel={onCancel ? () => onCancel(question.id) : undefined}
          canSave={canSave?.(question.id) ?? false}
        />
      ))}
      {oneAtATime && (canGoBack || canAdvance) ? (
        <div className="flex flex-wrap gap-2">
          {canGoBack ? (
            <Button type="button" variant="outline" className="h-auto min-h-11" onClick={onPrevious}>
              {TEXT.previousQuestion}
            </Button>
          ) : null}
          {canAdvance ? (
            <Button type="button" variant="outline" className="h-auto min-h-11" onClick={onNext}>
              {TEXT.nextQuestion}
            </Button>
          ) : null}
        </div>
      ) : null}
      {tail}
    </div>
  );
}
