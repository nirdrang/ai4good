import { useId, useLayoutEffect, useState, type ChangeEvent, type RefObject } from "react";
import { Paperclip } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { NAME, SCREEN, TEXT } from "./a11y";

export function Composer({
  text,
  canSend,
  paid,
  sendNote,
  answering,
  placeholder,
  onText,
  onSend,
  onAttach,
  attachBlocked,
  fieldRef,
}: {
  text: string;
  canSend: boolean;
  paid: boolean;
  sendNote: string | null;
  answering: string | null;
  placeholder: string;
  onText(text: string): void;
  onSend(): void;
  onAttach?: () => void;
  attachBlocked: string | null;
  fieldRef: RefObject<HTMLTextAreaElement | null>;
}) {
  const sendNoteId = useId();
  const attachNoteId = useId();
  const [height, setHeight] = useState<number | null>(null);
  useLayoutEffect(() => {
    const field = fieldRef.current;
    if (!field) return;
    const style = getComputedStyle(field);
    const line = Number.parseFloat(style.lineHeight);
    const pad =
      Number.parseFloat(style.paddingTop) +
      Number.parseFloat(style.paddingBottom) +
      Number.parseFloat(style.borderTopWidth) +
      Number.parseFloat(style.borderBottomWidth);
    const lineHeight = Number.isFinite(line) ? line : 0;
    const padding = Number.isFinite(pad) ? pad : 0;
    const oneLine = lineHeight + padding;
    field.style.height = "auto";
    const grown = Math.min(field.scrollHeight, lineHeight * 5 + padding);
    const next = text.length === 0 ? oneLine : Math.max(grown, oneLine);
    field.style.height = `${next}px`;
    setHeight(next);
  }, [text]);
  function onChange(event: ChangeEvent<HTMLTextAreaElement>) {
    onText(event.target.value);
  }
  return (
    <>
      {sendNote ? (
        <p id={sendNoteId} data-testid="send-note" className="m-0 text-sm leading-[18px]">
          {sendNote}
        </p>
      ) : null}
      {answering ? (
        <p data-testid="answering" className="m-0 truncate text-sm leading-[18px] text-muted-foreground">
          {TEXT.answering(answering)}
        </p>
      ) : null}
      <form
        role={SCREEN.composer.role}
        aria-label={SCREEN.composer.name}
        className="mt-1.5 flex w-full min-w-0 shrink-0 items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (canSend) onSend();
        }}
      >
        {onAttach ? (
          <Button
            type="button"
            variant="outline"
            data-testid="attach"
            aria-label={NAME.attach}
            aria-disabled={attachBlocked ? true : undefined}
            aria-describedby={attachBlocked ? attachNoteId : undefined}
            className={`size-11 shrink-0 p-0 ${attachBlocked ? "opacity-50" : ""}`}
            onClick={onAttach}
          >
            <Paperclip aria-hidden="true" />
            {attachBlocked ? (
              <span id={attachNoteId} data-testid="attach-limit" className="sr-only">
                {attachBlocked}
              </span>
            ) : null}
          </Button>
        ) : null}
        <Textarea
          ref={fieldRef}
          data-testid="reply"
          aria-label={SCREEN.messageBox.name}
          rows={1}
          value={text}
          placeholder={placeholder}
          style={{ height: height ?? undefined, minHeight: 0 }}
          className="min-h-0 min-w-0 flex-1 resize-none overflow-y-auto py-2.5 text-base leading-[22px]"
          onChange={onChange}
        />
        <Button
          type="submit"
          data-testid="send"
          className="h-auto min-h-11 shrink-0"
          disabled={!canSend}
          aria-describedby={sendNote ? sendNoteId : undefined}
        >
          {paid ? TEXT.sendPaid : TEXT.send}
        </Button>
      </form>
    </>
  );
}
