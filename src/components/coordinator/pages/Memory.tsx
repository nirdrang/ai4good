import { useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Textarea } from "@/components/ui/textarea";
import { PageHeading } from "../parts";
import type { MemoryLine, MemoryList } from "../port";
import { useCoordinator, type ClientState } from "../state";
import { testIds } from "../testids";

type Edit = ClientState["memoryEdit"];

function shifted(edit: Edit, list: MemoryList, index: number, by: 1 | -1): Edit {
  if (!edit || edit.list !== list) return edit;
  if (by < 0 && edit.index === index) return null;
  if (edit.index > index || (by > 0 && edit.index === index))
    return { ...edit, index: edit.index + by };
  return edit;
}

export function Memory() {
  const { world, client, patch, act, busy } = useCoordinator();
  const { memory } = world;
  const gone = client.memoryGone;
  const rule = client.ruleDraft.trim();

  const undo = () => {
    if (!gone) return;
    patch((c) => ({
      memoryGone: null,
      memoryEdit: shifted(c.memoryEdit, gone.list, gone.index, 1),
    }));
    void act({ type: "memory-restore", list: gone.list, index: gone.index, line: gone.line });
  };

  return (
    <div className="flex max-w-[820px] flex-col gap-3.5">
      <PageHeading>What your coordinator remembers</PageHeading>
      <p className="m-0 text-[13px] text-muted-foreground">
        Every new session and every thread starts from this. Rules come only from your own words.
        You can remove any line, and a removed line never comes back.
      </p>
      {gone && (
        <div
          role="status"
          className="sticky top-0 z-[5] flex items-center gap-2.5 rounded-lg border bg-muted px-3 py-2 text-[13px]"
        >
          <span className="grow">Removed: "{gone.line.text}"</span>
          <Button variant="outline" size="sm" data-testid={testIds.memoryUndo} onClick={undo}>
            Undo
          </Button>
        </div>
      )}

      <Card
        data-testid={testIds.memoryHandoff}
        className="flex flex-col gap-2 px-4 py-3.5 shadow-none"
      >
        <h2 id="memory-handoff" className="m-0 text-[15px] font-semibold">
          How much to do without asking
        </h2>
        <RadioGroup
          aria-labelledby="memory-handoff"
          value={memory.handoff.find((h) => h.on)?.key ?? ""}
          onValueChange={(key) => void act({ type: "push", on: key === "auto", from: "memory" })}
          className="gap-0"
        >
          {memory.handoff.map((h) => (
            <Label
              key={h.key}
              className="flex min-h-9 cursor-pointer items-center gap-2.5 text-sm font-normal"
            >
              <RadioGroupItem value={h.key} data-testid={testIds.handoffOption} disabled={busy} />
              {h.label}
            </Label>
          ))}
        </RadioGroup>
        <span role="status" data-testid={testIds.memoryPushNote} className="text-[13px]">
          {memory.pushNote}
        </span>
        <span className="text-xs text-muted-foreground">
          Major decisions always stop the push and wait for your yes: merges, spending when project
          credits are low, product questions nobody has answered, and new messages to{" "}
          {world.project.ngo} (I still answer what she asks in a chat).
        </span>
      </Card>

      <Card
        data-testid={testIds.memoryRules}
        className="flex flex-col gap-1.5 px-4 py-3.5 shadow-none"
      >
        <h2 className="m-0 text-[15px] font-semibold">Rules you gave me</h2>
        {memory.rules.length === 0 && <Empty />}
        {memory.rules.map((line, index) => (
          <Line key={line.when + line.text} list="rules" index={index} line={line} />
        ))}
        <form
          className="mt-1 flex gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (!rule) return;
            patch({ ruleDraft: "" });
            void act({ type: "memory-add", text: rule });
          }}
        >
          <label htmlFor="rule-input" className="sr-only">
            New rule
          </label>
          <Input
            id="rule-input"
            data-testid={testIds.ruleInput}
            value={client.ruleDraft}
            onChange={(event) => patch({ ruleDraft: event.target.value })}
            placeholder="Add a rule in your words, for example: never start work after 23:00"
            className="h-10 grow"
          />
          <Button
            type="submit"
            variant="outline"
            className="h-10"
            data-testid={testIds.ruleAdd}
            disabled={!rule || busy}
          >
            Add
          </Button>
        </form>
      </Card>

      <Card
        data-testid={testIds.memoryState}
        className="flex flex-col gap-1.5 px-4 py-3.5 shadow-none"
      >
        <h2 className="m-0 text-[15px] font-semibold">Project facts, dated</h2>
        {memory.facts.length === 0 && <Empty />}
        {memory.facts.map((line, index) => (
          <Line key={line.when + line.text} list="facts" index={index} line={line} />
        ))}
      </Card>

      <Card
        data-testid={testIds.memoryAsks}
        className="flex flex-col gap-1.5 px-4 py-3.5 shadow-none"
      >
        <h2 className="m-0 text-[15px] font-semibold">Open asks, nearest first</h2>
        {memory.openAsks.length === 0 ? (
          <p className="m-0 text-[13px] text-muted-foreground">Nobody is waiting on anybody.</p>
        ) : (
          memory.openAsks.map((ask) => (
            <div key={ask} className="border-t py-1 text-[13px]">
              {ask}
            </div>
          ))
        )}
      </Card>
    </div>
  );
}

function Empty() {
  return <p className="m-0 text-[13px] text-muted-foreground">Nothing saved here.</p>;
}

function Line({ list, index, line }: { list: MemoryList; index: number; line: MemoryLine }) {
  const { world, client, patch, act, busy } = useCoordinator();
  const edit = client.memoryEdit;
  const editing = edit?.list === list && edit.index === index;
  const kept = line.text in client.memoryKept;
  const isRule = list === "rules";

  const open = () =>
    patch((c) => {
      const current = c.memoryEdit;
      if (current?.list === list && current.index === index) return {};
      const memoryKept = { ...c.memoryKept };
      const was = current ? world.memory[current.list][current.index]?.text : undefined;
      if (current && was !== undefined) {
        if (current.draft !== was) memoryKept[was] = current.draft;
        else delete memoryKept[was];
      }
      return {
        memoryKept,
        memoryEdit: { list, index, draft: memoryKept[line.text] ?? line.text },
      };
    });

  const close = () =>
    patch((c) => {
      const memoryKept = { ...c.memoryKept };
      delete memoryKept[line.text];
      return { memoryEdit: null, memoryKept };
    });

  const remove = () => {
    patch((c) => ({
      memoryGone: { list, index, line },
      memoryEdit: shifted(c.memoryEdit, list, index, -1),
    }));
    void act({ type: "memory-remove", list, index });
  };

  if (edit && editing) {
    const draft = edit.draft.trim();
    const save = () => {
      if (!draft) return;
      close();
      if (draft !== line.text) void act({ type: "memory-edit", list, index, text: draft });
    };
    return (
      <form
        className="flex flex-wrap items-start gap-2 border-t py-1"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <EditBox
          value={edit.draft}
          onChange={(value) => patch({ memoryEdit: { list, index, draft: value } })}
          onSave={save}
          onCancel={close}
        />
        <Button type="submit" size="sm" data-testid={testIds.memorySave} disabled={!draft || busy}>
          Save
        </Button>
        <Button type="button" variant="outline" size="sm" onClick={close}>
          Cancel
        </Button>
      </form>
    );
  }

  const when = line.when + (kept ? " · your unsaved change is kept, press Edit" : "");
  return (
    <div className="flex items-center gap-2.5 border-t py-1 text-[13px]">
      <span className="grow">
        {isRule ? (
          <>
            "{line.text}" <span className="text-muted-foreground">· {when}</span>
          </>
        ) : (
          <>
            {when} · {line.text}
          </>
        )}
      </span>
      <Button
        variant="outline"
        size="sm"
        data-testid={isRule ? testIds.memoryEdit : testIds.factEdit}
        aria-label={(isRule ? "Edit rule: " : "Edit fact: ") + line.text}
        onClick={open}
      >
        Edit
      </Button>
      <Button
        variant="outline"
        size="sm"
        data-testid={isRule ? testIds.ruleRemove : testIds.factRemove}
        aria-label={(isRule ? "Remove rule: " : "Remove fact: ") + line.text}
        disabled={busy}
        onClick={remove}
      >
        Remove
      </Button>
    </div>
  );
}

function EditBox({
  value,
  onChange,
  onSave,
  onCancel,
}: {
  value: string;
  onChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    box.focus();
    box.setSelectionRange(box.value.length, box.value.length);
  }, []);
  return (
    <Textarea
      ref={ref}
      data-testid={testIds.memoryEditInput}
      aria-label="Edit memory"
      rows={1}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      onKeyDown={(event) => {
        if (event.key === "Escape") onCancel();
        if (event.key === "Enter" && !event.shiftKey) {
          event.preventDefault();
          onSave();
        }
      }}
      className="min-h-8 min-w-0 grow basis-52 resize-none py-1.5 text-[13px] [field-sizing:content] md:text-[13px]"
    />
  );
}
