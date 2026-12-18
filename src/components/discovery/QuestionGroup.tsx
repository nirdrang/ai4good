import { useEffect, useId, useRef } from "react";
import type { BriefQuestion } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { BRIEF_STATUS, NAME, TEXT } from "./a11y";
import { answerText, ownStart, typedOwn, type Draft } from "./model";

export function QuestionGroup({
  question,
  importance,
  draft,
  inReplyBox,
  replyBox,
  tag,
  reason,
  focused,
  focusNonce,
  compact,
  onPick,
  onWriteOwn,
  onSave,
  onCancel,
  canSave,
}: {
  question: BriefQuestion;
  importance: string;
  draft: Draft | undefined;
  inReplyBox: boolean;
  replyBox: boolean;
  tag: "carried" | "changing" | "review" | null;
  reason: string | null;
  focused: boolean;
  focusNonce: number;
  compact: boolean;
  onPick(questionId: string, draft: Draft | null): void;
  onWriteOwn?(): void;
  onSave?(): void;
  onCancel?(): void;
  canSave?: boolean;
}) {
  const headingId = useId();
  const card = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const filesId = useId();
  const firstOption = useRef<HTMLButtonElement>(null);
  const ownField = useRef<HTMLTextAreaElement>(null);
  const focusOwn = useRef(false);
  const held = replyBox && !inReplyBox ? answerText(question, draft) : null;
  const chosen = held ? undefined : draft;
  const selected = chosen?.kind === "option" ? chosen.optionId : chosen?.kind === "own" ? (chosen.from ?? null) : null;
  const own = chosen?.kind === "own" ? chosen : undefined;
  const writing = own !== undefined && own.from === undefined;
  const uncertain = chosen?.kind === "uncertain";
  const about = (
    <>
      <p className="text-sm">{importance}</p>
      <p className="text-sm text-muted-foreground">{question.reason}</p>
      {question.files && question.files.length > 0 ? (
        <div className="text-sm text-muted-foreground">
          <p id={filesId}>{TEXT.fromFiles(question.files.length)}</p>
          <ul aria-labelledby={filesId} className="list-disc pl-5">
            {question.files.map((file) => (
              <li key={file.fileId} className="[overflow-wrap:anywhere]">
                {file.fileName}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </>
  );
  useEffect(() => {
    if (!focused) return;
    const node = firstOption.current;
    if (!node) return;
    touched.current = false;
    const timer = window.setTimeout(() => {
      if (touched.current || card.current?.contains(document.activeElement)) return;
      node.scrollIntoView({ block: "center" });
      node.focus();
    }, 300);
    return () => window.clearTimeout(timer);
  }, [focused, focusNonce]);
  useEffect(() => {
    if (!writing || !focusOwn.current) return;
    focusOwn.current = false;
    ownField.current?.focus();
  }, [writing]);
  return (
    <div
      ref={card}
      role="group"
      aria-labelledby={headingId}
      onPointerDown={() => {
        touched.current = true;
      }}
      data-testid="answer-card"
      className={`flex flex-col rounded-lg border border-border ${compact ? "gap-2 p-3" : "gap-3 p-4"}`}
    >
      <h3 id={headingId} className="text-base font-semibold">
        {question.text}
      </h3>
      {tag === "changing" ? <p className="text-sm">{TEXT.changing}</p> : null}
      {tag === "carried" ? <p className="text-sm">{TEXT.carried}</p> : null}
      {tag === "review" ? <p className="text-sm">{BRIEF_STATUS.needsReview}</p> : null}
      {tag === "review" && reason ? <p className="text-sm font-semibold">{reason}</p> : null}
      {compact ? null : about}
      {compact ? null : <p className="text-sm text-muted-foreground">{question.recommendation}</p>}
      <div className="flex flex-col gap-2">
        {question.options.map((option, index) => {
          const suggested = option.id === question.suggestedId;
          const pressed = selected === option.id;
          return (
            <Button
              key={option.id}
              ref={index === 0 ? firstOption : undefined}
              data-testid={`option-${index + 1}`}
              type="button"
              variant={pressed ? "default" : "outline"}
              aria-pressed={pressed}
              aria-label={NAME.option(option.label, suggested)}
              className="h-auto min-h-11 justify-start whitespace-normal py-2 text-left"
              onClick={() => onPick(question.id, pressed ? null : { kind: "option", optionId: option.id })}
            >
              {option.label}
              {suggested ? <span className="text-xs">{TEXT.suggested}</span> : null}
            </Button>
          );
        })}
        <Button
          type="button"
          variant={writing ? "default" : "outline"}
          aria-pressed={writing}
          className="h-auto min-h-11 justify-start whitespace-normal"
          onClick={() => {
            if (onWriteOwn) {
              onWriteOwn();
              return;
            }
            focusOwn.current = !writing;
            onPick(question.id, writing ? null : { kind: "own", text: ownStart(chosen) });
          }}
        >
          {NAME.writeOwn}
        </Button>
        {own && !onWriteOwn ? (
          <Textarea
            ref={ownField}
            aria-label={NAME.ownAnswer(question.text)}
            rows={2}
            value={own.text}
            onChange={(event) => onPick(question.id, typedOwn(question, event.target.value, own))}
          />
        ) : null}
        <Button
          type="button"
          variant={uncertain ? "default" : "outline"}
          aria-pressed={uncertain}
          data-testid="not-sure"
          className="h-auto min-h-11 justify-start whitespace-normal"
          onClick={() => onPick(question.id, uncertain ? null : { kind: "uncertain" })}
        >
          {NAME.notSure}
        </Button>
        {uncertain ? <p className="text-sm text-muted-foreground">{question.uncertaintyHelp}</p> : null}
        {!onWriteOwn && chosen?.kind === "uncertain" && chosen.note ? (
          <p className="text-sm">{TEXT.withNote(BRIEF_STATUS.notSure, chosen.note)}</p>
        ) : null}
        {held ? <p className="text-sm text-muted-foreground">{TEXT.heldDraft(held)}</p> : null}
      </div>
      {compact ? about : null}
      {replyBox ? <p className="text-sm text-muted-foreground">{TEXT.choiceNote}</p> : null}
      {onSave ? (
        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-auto min-h-11 whitespace-normal" disabled={!canSave} onClick={onSave}>
            {TEXT.saveChange}
          </Button>
          {onCancel ? (
            <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={onCancel}>
              {TEXT.cancelChange}
            </Button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
