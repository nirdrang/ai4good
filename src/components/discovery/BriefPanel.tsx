import { useEffect, useRef, useState, type Ref } from "react";
import type { BriefSnapshot, DiscoveryFile } from "@/lib/discovery-stream";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { NAME, SCREEN, TEXT } from "./a11y";
import { briefSections, progressOf } from "./model";

const FULL_SCREEN =
  "inset-0 top-0 left-0 flex h-dvh w-screen max-w-none translate-x-0 translate-y-0 flex-col gap-0 rounded-none border-0 p-0 sm:rounded-none [&>button:last-child]:hidden";

function briefHeading(brief: BriefSnapshot): string {
  const progress = progressOf(brief);
  return `Your live brief · ${TEXT.revision(brief.revision)} · ${progress.agreed} of ${progress.total} agreed`;
}

function FilesInBrief({ files }: { files: readonly DiscoveryFile[] }) {
  const taken = files.filter((file): file is DiscoveryFile & { tookFromIt: string } => Boolean(file.tookFromIt));
  if (taken.length === 0) return null;
  return (
    <section className="flex flex-col gap-2 border-t border-border pt-3">
      <h3 className="text-sm font-semibold">Files</h3>
      {taken.map((file) => (
        <div key={file.id} className="flex flex-col gap-1">
          <p className="text-sm">{TEXT.source.file(file.name)}</p>
          <p className="text-sm">{TEXT.review.took(file.tookFromIt)}</p>
        </div>
      ))}
    </section>
  );
}

function TextEdit({
  title,
  text,
  onSave,
}: {
  title: string;
  text: string;
  onSave(text: string): Promise<string | null>;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const editing = draft !== null;
  useEffect(() => {
    if (editing) fieldRef.current?.focus();
  }, [editing]);
  if (draft === null) {
    return (
      <Button type="button" variant="outline" className="mt-1 h-auto min-h-11 self-start whitespace-normal" onClick={() => setDraft(text)}>
        {NAME.editSection(title)}
      </Button>
    );
  }
  const close = () => {
    setDraft(null);
    setError(null);
  };
  return (
    <div className="mt-1 flex flex-col gap-2">
      <Textarea ref={fieldRef} aria-label={title} rows={4} value={draft} onChange={(event) => setDraft(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          className="h-auto min-h-11"
          disabled={draft.trim().length === 0}
          onClick={() =>
            void onSave(draft).then((refused) => {
              if (refused) setError(refused);
              else close();
            })
          }
        >
          {TEXT.review.save}
        </Button>
        <Button type="button" variant="outline" className="h-auto min-h-11" onClick={close}>
          {TEXT.review.cancel}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-sm">
          {error}
        </p>
      ) : null}
    </div>
  );
}

function Sections({
  brief,
  files,
  onEdit,
  onSaveText,
}: {
  brief: BriefSnapshot;
  files: readonly DiscoveryFile[];
  onEdit(questionId: string): void;
  onSaveText(sectionId: string, text: string): Promise<string | null>;
}) {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm">{TEXT.revision(brief.revision)}</p>
      <p className="text-sm text-muted-foreground">{TEXT.editsFree}</p>
      {briefSections(brief).map((section) => {
        const { questionId, editDraft } = section;
        return (
          <section key={section.id} className="flex flex-col gap-1 border-b border-border pb-3 last:border-b-0">
            <h3 className="text-sm font-semibold">{section.title}</h3>
            <p className="text-sm">{section.status}</p>
            {section.text ? <p className="text-sm">{section.text}</p> : null}
            {section.detail ? <p className="text-sm text-muted-foreground">{section.detail}</p> : null}
            {questionId ? (
              <Button type="button" variant="outline" className="mt-1 h-auto min-h-11 self-start whitespace-normal" onClick={() => onEdit(questionId)}>
                {NAME.editSection(section.title)}
              </Button>
            ) : editDraft !== null ? (
              <TextEdit title={section.title} text={editDraft} onSave={(text) => onSaveText(section.id, text)} />
            ) : null}
          </section>
        );
      })}
      <FilesInBrief files={files} />
    </div>
  );
}

export function BriefCard({
  brief,
  onOpen,
  buttonRef,
}: {
  brief: BriefSnapshot;
  onOpen(): void;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <section className="flex min-w-0 shrink-0 flex-col gap-3 rounded-xl border bg-card p-4">
      <h2 className="m-0 text-base font-semibold">{briefHeading(brief)}</h2>
      <Button
        ref={buttonRef}
        type="button"
        variant="outline"
        className="h-auto min-h-11 self-start whitespace-normal"
        onClick={onOpen}
      >
        {SCREEN.openBrief.name}
      </Button>
    </section>
  );
}

export function BriefSide({
  brief,
  files,
  onClose,
  onEdit,
  onSaveText,
}: {
  brief: BriefSnapshot;
  files: readonly DiscoveryFile[];
  onClose(): void;
  onEdit(questionId: string): void;
  onSaveText(sectionId: string, text: string): Promise<string | null>;
}) {
  return (
    <aside
      role={SCREEN.briefSide.role}
      aria-label={SCREEN.briefSide.name}
      className="flex min-h-0 min-w-0 flex-1 flex-col gap-3 overflow-y-auto rounded-xl border bg-card p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{SCREEN.briefSide.name}</h2>
        <Button type="button" variant="outline" className="h-auto min-h-11" onClick={onClose}>
          {SCREEN.backToChat.name}
        </Button>
      </div>
      <Sections brief={brief} files={files} onEdit={onEdit} onSaveText={onSaveText} />
    </aside>
  );
}

export function BriefDialog({
  brief,
  files,
  onClose,
  onEdit,
  onSaveText,
}: {
  brief: BriefSnapshot;
  files: readonly DiscoveryFile[];
  onClose(): void;
  onEdit(questionId: string): void;
  onSaveText(sectionId: string, text: string): Promise<string | null>;
}) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className={FULL_SCREEN} onCloseAutoFocus={(event) => event.preventDefault()}>
        <div className="flex shrink-0 flex-wrap items-center gap-2 border-b p-3">
          <Button type="button" variant="outline" className="h-auto min-h-11" onClick={onClose}>
            {SCREEN.backToChat.name}
          </Button>
          <DialogTitle className="text-base">{SCREEN.briefFull.name}</DialogTitle>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-3">
          <Sections brief={brief} files={files} onEdit={onEdit} onSaveText={onSaveText} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
