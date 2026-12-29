import { useEffect, useRef, useState, type ReactNode } from "react";
import { SAMPLE_DATA_AGREEMENT } from "../../../supabase/functions/_shared/acknowledgment-copy.ts";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { NAME, SCREEN, TEXT } from "./a11y";
import { Ack } from "./Ack";
import { FilesPage, type FilesPageProps } from "./FilesCard";
import type { FileReadView } from "./model";
import type { HeldFile } from "./use-discovery";

const FULL_SCREEN =
  "inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none [&>button:last-child]:hidden";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.gif,.webp";

function titleOf(mode: "chooser" | "file" | "files", view: FileReadView | null): string {
  if (mode === "files") return SCREEN.filesFull.name;
  return mode === "file" && view ? view.name : SCREEN.chooser.name;
}

function useFinePointer(): boolean {
  const query = "(pointer: fine)";
  const [fine, setFine] = useState(() => (typeof window !== "undefined" ? window.matchMedia(query).matches : false));
  useEffect(() => {
    const media = window.matchMedia(query);
    const update = () => setFine(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return fine;
}

function HeldFilePanel({
  held,
  sending,
  notice,
  onAgree,
  onAdd,
  onRelease,
}: {
  held: HeldFile;
  sending: boolean;
  notice: string | null;
  onAgree(agreed: boolean): void;
  onAdd(): void;
  onRelease(): void;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);
  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
      <h3 ref={headingRef} tabIndex={-1} className="m-0 text-base font-semibold [overflow-wrap:anywhere] focus:outline-none">
        {NAME.beforeAdding(held.file.name)}
      </h3>
      <p className="m-0 text-sm">
        {SAMPLE_DATA_AGREEMENT.intro} {sending || notice ? null : TEXT.notSentYet}
      </p>
      <ul className="m-0 flex list-disc flex-col gap-2 pl-5 text-sm">
        {SAMPLE_DATA_AGREEMENT.statements.map((statement) => (
          <li key={statement}>{statement}</li>
        ))}
      </ul>
      <Ack sentence={SAMPLE_DATA_AGREEMENT.agree} checked={held.agreed} disabled={sending} onChange={onAgree} />
      <Button type="button" className="h-auto min-h-11 whitespace-normal" disabled={!held.agreed || sending} onClick={onAdd}>
        {SCREEN.addHeldFile.name}
      </Button>
      <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal" disabled={sending} onClick={onRelease}>
        {SCREEN.chooseAnotherFile.name}
      </Button>
      <p aria-live="polite" className="m-0 text-sm">
        {sending ? TEXT.sendingFile : null}
      </p>
      {notice ? <p className="m-0 text-sm text-destructive">{notice}</p> : null}
    </div>
  );
}

function PanelBody({
  phone,
  mode,
  filesPage,
  view,
  notice,
  held,
  sending,
  onChoose,
  onAgree,
  onAddHeld,
  onReleaseHeld,
  onRemove,
  onClose,
}: {
  phone: boolean;
  mode: "chooser" | "file" | "files";
  filesPage: FilesPageProps;
  view: FileReadView | null;
  notice: string | null;
  held: HeldFile | null;
  sending: boolean;
  onChoose(file: File): void;
  onAgree(agreed: boolean): void;
  onAddHeld(): void;
  onReleaseHeld(): void;
  onRemove?: () => void;
  onClose(): void;
}) {
  const [confirming, setConfirming] = useState(false);
  const fine = useFinePointer();
  const inputRef = useRef<HTMLInputElement>(null);
  const title = titleOf(mode, view);
  const closeLabel = mode === "chooser" ? SCREEN.cancelAdding.name : TEXT.closeFile;
  const picker = (
    <input
      ref={inputRef}
      type="file"
      className="sr-only"
      tabIndex={-1}
      aria-hidden
      accept={ACCEPT}
      onChange={(event) => {
        const chosen = event.target.files?.[0];
        event.target.value = "";
        if (chosen) onChoose(chosen);
      }}
    />
  );
  const chooseButton = (
    <Button
      type="button"
      className="h-auto min-h-11 max-w-full whitespace-normal"
      onClick={() => inputRef.current?.click()}
    >
      {SCREEN.chooseFile.name}
    </Button>
  );
  let body: ReactNode;
  if (mode === "chooser" && held !== null) {
    body = <HeldFilePanel held={held} sending={sending} notice={notice} onAgree={onAgree} onAdd={onAddHeld} onRelease={onReleaseHeld} />;
  } else if (mode === "chooser") {
    body = (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {picker}
        {fine ? (
          <div
            className="flex min-h-32 flex-1 flex-col items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted p-5 text-center"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              const dropped = event.dataTransfer.files[0];
              if (dropped) onChoose(dropped);
            }}
          >
            <p className="m-0 text-sm font-semibold">{TEXT.dropHere}</p>
            <p className="m-0 text-sm text-muted-foreground">or</p>
            {chooseButton}
          </div>
        ) : (
          chooseButton
        )}
        <p className="m-0 text-sm">{TEXT.acceptedTypes}</p>
        <p className="m-0 text-sm text-muted-foreground">{TEXT.sampleData}</p>
        {notice ? <p className="m-0 text-sm text-destructive">{notice}</p> : null}
      </div>
    );
  } else if (mode === "files") {
    body = (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        {picker}
        <FilesPage {...filesPage} notice={notice} sending={sending} onAdd={() => inputRef.current?.click()} />
      </div>
    );
  } else if (view) {
    body = (
      <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto p-3">
        <p aria-live="polite" className="m-0 text-sm">
          {view.statusText}
        </p>
        {view.percent !== null && view.tone ? (
          <Progress
            className="h-1"
            indicatorClassName="bg-progress-reading"
            value={view.percent}
            aria-label={NAME.reading(view.name)}
          />
        ) : null}
        {view.factText ? <p className="m-0 text-sm">{view.factText}</p> : null}
        {onRemove && confirming ? (
          <div role="group" aria-label={NAME.removeFile(view.name)} className="flex flex-col gap-2 rounded-lg border border-border p-3">
            <p className="m-0 text-sm">{TEXT.removeConfirm}</p>
            {sending ? <p role="status" className="m-0 text-sm">{TEXT.removeWaits}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="destructive" className="h-auto min-h-11 whitespace-normal" disabled={sending} onClick={onRemove}>
                {TEXT.removeYes}
              </Button>
              <Button type="button" variant="outline" className="h-auto min-h-11 whitespace-normal" onClick={() => setConfirming(false)}>
                {TEXT.removeNo}
              </Button>
            </div>
          </div>
        ) : onRemove ? (
          <Button type="button" variant="outline" className="h-auto min-h-11 self-start whitespace-normal" onClick={() => setConfirming(true)}>
            {TEXT.removeFile}
          </Button>
        ) : null}
        {notice ? <p className="m-0 text-sm text-destructive">{notice}</p> : null}
      </div>
    );
  } else {
    body = null;
  }
  const closeAtBottom = phone && mode !== "file";
  return (
    <>
      <div className={`flex shrink-0 items-center gap-2 border-b border-border p-3 ${phone ? "flex-nowrap" : "flex-wrap"}`}>
        {closeAtBottom ? (
          <Button type="button" variant="outline" className="h-auto min-h-11 shrink-0 whitespace-normal" onClick={onClose}>
            {SCREEN.backToChat.name}
          </Button>
        ) : null}
        <div className="min-w-0 flex-1">
          {phone ? (
            <DialogTitle className={mode === "files" ? "text-base" : "truncate whitespace-nowrap text-base"}>{title}</DialogTitle>
          ) : (
            <h2 className="m-0 whitespace-normal text-base font-semibold">{title}</h2>
          )}
          {mode === "file" && view ? <p className="m-0 truncate text-sm text-muted-foreground">{view.sizeText}</p> : null}
        </div>
        {closeAtBottom ? null : (
          <Button type="button" variant="outline" className="h-auto min-h-11 shrink-0 whitespace-normal" onClick={onClose}>
            {closeLabel}
          </Button>
        )}
      </div>
      {body}
      {closeAtBottom ? (
        <div className="shrink-0 border-t border-border p-3">
          <Button type="button" variant="outline" className="h-auto min-h-11 w-full whitespace-normal" onClick={onClose}>
            {closeLabel}
          </Button>
        </div>
      ) : null}
    </>
  );
}

export function FileOverlay({
  phone,
  mode,
  filesPage,
  view,
  notice,
  held,
  sending,
  onChoose,
  onAgree,
  onAddHeld,
  onReleaseHeld,
  onRemove,
  onClose,
}: {
  phone: boolean;
  mode: "chooser" | "file" | "files";
  filesPage: FilesPageProps;
  view: FileReadView | null;
  notice: string | null;
  held: HeldFile | null;
  sending: boolean;
  onChoose(file: File): void;
  onAgree(agreed: boolean): void;
  onAddHeld(): void;
  onReleaseHeld(): void;
  onRemove?: () => void;
  onClose(): void;
}) {
  const title = titleOf(mode, view);
  const body = (
    <PanelBody
      key={mode === "file" ? view?.name : mode}
      phone={phone}
      mode={mode}
      filesPage={filesPage}
      view={view}
      notice={notice}
      held={held}
      sending={sending}
      onChoose={onChoose}
      onAgree={onAgree}
      onAddHeld={onAddHeld}
      onReleaseHeld={onReleaseHeld}
      onRemove={onRemove}
      onClose={onClose}
    />
  );
  if (phone) {
    return (
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) onClose();
        }}
      >
        <DialogContent
          className={`${FULL_SCREEN} [&>button]:hidden`}
          onCloseAutoFocus={(event) => event.preventDefault()}
        >
          <div className="flex h-full min-h-0 flex-col bg-background">{body}</div>
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <section
      role={mode === "chooser" ? "dialog" : "region"}
      aria-label={title}
      className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden rounded-lg border border-border bg-card"
    >
      {body}
    </section>
  );
}
