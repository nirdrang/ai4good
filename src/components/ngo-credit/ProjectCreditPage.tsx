import { useLayoutEffect, useRef, useState, type FormEvent, type RefObject } from "react";
import { cn } from "@/lib/utils";
import { isOpen, type CreditBook } from "./credit-book";
import {
  ABOUT_CREDIT,
  amountProblem,
  availableText,
  DELETED_PROJECT,
  findProject,
  heldText,
  dollarsText,
  money,
  movableCents,
  nothingToMoveText,
  parseCents,
  quickAmounts,
  sourceProjects,
  wholeCents,
} from "./model";
import { UpdateFailed } from "./LoadFailed";
import { MoveNotice } from "./MoveNotice";
import type { Credit, Direction, ProjectCredit } from "./port";
import { testIds } from "./testids";
import { FOCUS, LINK_BUTTON, LOCKED, TEXT } from "./ui";

const DIRECTIONS = ["add", "back"] as const;
const WORDS = {
  add: {
    tabTestId: testIds.addTab,
    verb: "Add",
    amount: "Amount to add",
    submit: "Add credit",
    running: "Adding…",
  },
  back: {
    tabTestId: testIds.backTab,
    verb: "Move back",
    amount: "Amount to move back",
    submit: "Move credit back",
    running: "Moving back…",
  },
} as const;

export function ProjectCreditPage({
  book,
  credit,
  project,
  startWith,
  startCents,
  returnTo,
  headingRef,
  onOpenProject,
}: {
  book: CreditBook;
  credit: Credit;
  project: ProjectCredit;
  startWith: Direction;
  startCents: number | null;
  returnTo: string | null;
  headingRef: RefObject<HTMLHeadingElement | null>;
  onOpenProject: (projectId: string, direction: Direction, cents: number | null) => void;
}) {
  const { current, dismiss } = book;
  const [direction, setDirection] = useState(startWith);
  const [text, setText] = useState(startCents === null ? "" : dollarsText(startCents));
  const [submitted, setSubmitted] = useState(false);
  const amountRef = useRef<HTMLInputElement>(null);

  if (project.deleted && direction === "add") {
    setDirection("back");
    setText("");
    setSubmitted(false);
  }

  const locked = isOpen(current);
  const movable = movableCents(credit, project.id, direction);
  const nothingToMove = movable === 0;
  const cents = parseCents(text);
  const valid = cents !== null && cents > 0 && cents <= movable ? cents : null;
  const problem = amountProblem({ text, movable, direction, submitted });
  const donated = wholeCents(credit.donatedMicros);
  const left = wholeCents(project.leftMicros);
  const change = direction === "add" ? 1 : -1;
  const next = returnTo ? findProject(credit, returnTo) : null;

  useLayoutEffect(() => {
    headingRef.current?.focus({ preventScroll: true });
    headingRef.current?.closest('[role="dialog"]')?.scrollTo({ top: 0 });
  }, [headingRef]);

  const shown = useRef({ direction, nothingToMove });
  useLayoutEffect(() => {
    const before = shown.current;
    shown.current = { direction, nothingToMove };
    if (nothingToMove && !before.nothingToMove && before.direction === direction)
      headingRef.current?.focus({ preventScroll: true });
  }, [direction, nothingToMove, headingRef]);

  useLayoutEffect(() => {
    if (current.kind === "moved") setText("");
  }, [current]);

  function focusForm() {
    (amountRef.current ?? headingRef.current)?.focus();
  }

  function changeText(value: string) {
    setText(value);
    setSubmitted(false);
    dismiss();
  }

  function choose(chosen: Direction) {
    if (locked || chosen === direction) return;
    setDirection(chosen);
    changeText("");
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (locked) return;
    if (valid === null) {
      amountRef.current?.focus();
      setSubmitted(true);
      if (current.kind !== "moved") dismiss();
      return;
    }
    setSubmitted(false);
    book.move({ projectId: project.id, title: project.title, direction, cents: valid });
  }

  const held = heldText(credit, project);
  const words = WORDS[direction];
  const readyLabel = valid === null ? words.submit : `${words.verb} ${money(valid)}`;

  return (
    <div className="flex flex-col gap-[18px] pt-2">
      <UpdateFailed book={book} returnFocus={focusForm} />
      <div className="flex flex-col gap-0.5">
        <h3 className="m-0! text-lg! font-semibold! leading-[26px]!">{project.title}</h3>
        <span
          data-testid={testIds.projectLeft}
          className="text-[34px] font-bold leading-[42px] tracking-tight"
        >
          {money(left)}
        </span>
        <span className="text-sm leading-5 text-muted-foreground">left in this project</span>
        {held ? (
          <span data-testid={testIds.held} className="text-sm leading-5 text-muted-foreground">
            {held}
          </span>
        ) : null}
        {project.deleted ? (
          <p data-testid={testIds.deleted} className="m-0! pt-2 text-[15px] leading-[22px]">
            {DELETED_PROJECT}
          </p>
        ) : null}
      </div>

      {current.kind === "running" ? null : (
        <MoveNotice book={book} credit={credit} returnFocus={focusForm} />
      )}
      {next && !next.deleted && current.kind === "moved" && current.order.direction === "back" ? (
        <button
          type="button"
          data-testid={testIds.nextProject}
          onClick={() => onOpenProject(next.id, "add", current.order.cents)}
          className={LINK_BUTTON}
        >
          <span className="text-[15px] font-semibold leading-[22px]">
            {`Add credit to ${next.title}`}
          </span>
        </button>
      ) : null}

      <form
        data-testid={testIds.moveForm}
        noValidate
        onSubmit={submit}
        className="flex flex-col gap-3.5"
      >
        {project.deleted ? null : (
          <div role="group" aria-label="What to do" className="flex gap-1 rounded-xl bg-border p-1">
            {DIRECTIONS.map((option) => (
              <button
                key={option}
                type="button"
                data-testid={WORDS[option].tabTestId}
                aria-pressed={option === direction}
                aria-disabled={locked}
                onClick={() => choose(option)}
                className={cn(
                  "min-h-11 flex-1 rounded-[10px]",
                  option === direction ? "bg-background shadow-sm" : "text-foreground/80",
                  FOCUS,
                  LOCKED,
                )}
              >
                <span className="text-[15px] font-semibold">{WORDS[option].verb}</span>
              </button>
            ))}
          </div>
        )}

        {nothingToMove ? (
          <>
            <p data-testid={testIds.nothingToMove} className="m-0! text-[15px] leading-[22px]">
              {nothingToMoveText(credit, project, direction)}
            </p>
            {direction === "add"
              ? sourceProjects(credit, project.id).map((source) => (
                  <button
                    key={source.id}
                    type="button"
                    data-testid={testIds.sourceProject}
                    data-testkey={source.id}
                    onClick={() => onOpenProject(source.id, "back", null)}
                    className={LINK_BUTTON}
                  >
                    <span className="text-[15px] font-semibold leading-[22px]">
                      {`Move back from ${source.title} · up to ${money(movableCents(credit, source.id, "back"))}`}
                    </span>
                  </button>
                ))
              : null}
          </>
        ) : (
          <>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="credit-amount" className="text-[15px] font-semibold leading-[22px]">
                {words.amount}
              </label>
              <div className="min-h-11 text-sm leading-5">
                {problem ? (
                  <span
                    id="credit-amount-note"
                    data-testid={testIds.amountError}
                    role="alert"
                    className="font-semibold text-destructive"
                  >
                    {problem}
                  </span>
                ) : (
                  <span
                    id="credit-amount-note"
                    data-testid={testIds.available}
                    className="text-muted-foreground"
                  >
                    {availableText(movable, direction)}
                  </span>
                )}
              </div>
              <div
                data-testid={testIds.amountBox}
                onClick={() => amountRef.current?.focus()}
                className={cn(
                  "flex cursor-text items-center gap-1.5 rounded-xl border bg-background px-3.5 focus-within:ring-[3px] focus-within:ring-actor-dev",
                  problem ? "border-destructive" : "border-muted-foreground",
                  locked && "opacity-55",
                )}
              >
                <span
                  aria-hidden="true"
                  className="text-xl font-semibold leading-7 text-muted-foreground"
                >
                  $
                </span>
                <input
                  ref={amountRef}
                  id="credit-amount"
                  data-testid={testIds.amount}
                  value={text}
                  onChange={(event) => changeText(event.target.value)}
                  readOnly={locked}
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0.00"
                  aria-invalid={problem !== null}
                  aria-describedby="credit-amount-note"
                  className="h-[50px] min-w-0 flex-1 border-0 bg-transparent text-xl! font-semibold! outline-none!"
                />
              </div>
            </div>
            <div role="group" aria-label="Quick amounts" className="flex flex-wrap gap-2">
              {quickAmounts(movable, direction).map((quick) => (
                <button
                  key={quick.cents}
                  type="button"
                  data-testid={testIds.quickAmount}
                  data-testkey={quick.cents}
                  aria-pressed={quick.cents === cents}
                  aria-disabled={locked}
                  onClick={() => (locked ? undefined : changeText(dollarsText(quick.cents)))}
                  className={cn(
                    "min-h-11 flex-auto whitespace-nowrap rounded-xl border bg-background px-2.5",
                    quick.cents === cents
                      ? "border-foreground inset-ring inset-ring-foreground"
                      : "border-muted-foreground/70",
                    FOCUS,
                    LOCKED,
                  )}
                >
                  <span className="text-[15px] font-semibold">{quick.label}</span>
                </button>
              ))}
            </div>
            <dl
              data-testid={testIds.after}
              className="m-0 flex flex-col gap-1.5 rounded-xl bg-muted px-3.5 py-3 text-[15px] leading-[22px]"
            >
              <AfterLine
                testId={testIds.afterProject}
                label={`${project.title} after`}
                cents={valid === null ? null : left + change * valid}
              />
              <AfterLine
                testId={testIds.afterDonated}
                label="Donated credit after"
                cents={valid === null ? null : donated - change * valid}
              />
            </dl>
            <button
              type="submit"
              data-testid={testIds.moveSubmit}
              aria-disabled={locked}
              className={cn(
                "min-h-[50px] rounded-xl bg-primary px-4 text-primary-foreground",
                FOCUS,
                LOCKED,
              )}
            >
              <span className="text-base font-semibold">
                {current.kind === "running" ? words.running : readyLabel}
              </span>
            </button>
          </>
        )}
      </form>
      <p className={TEXT}>{ABOUT_CREDIT}</p>
    </div>
  );
}

function AfterLine(props: { testId: string; label: string; cents: number | null }) {
  return (
    <div className="flex justify-between gap-3">
      <dt>{props.label}</dt>
      <dd data-testid={props.testId} className="m-0 whitespace-nowrap font-semibold">
        {props.cents === null ? "–" : money(props.cents)}
      </dd>
    </div>
  );
}
