import type { Credit, Direction, MoveOrder, ProjectCredit } from "./port";

export type PlacedOrder = MoveOrder & { readonly title: string };
export type Outcome = {
  readonly kind: "moved" | "unchanged" | "changed";
  readonly order: PlacedOrder;
};

const MICROS_PER_CENT = 10_000;
const QUICK_CENTS = [500, 1_000, 2_500] as const;
const ALL_OFFERED_UP_TO = 2_500;

const dollars = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

export const ABOUT_CREDIT =
  "Credit pays for planning chat replies after the free ones each day. A project also needs credit before ai4good can invite a volunteer. It cannot be paid out as money. Amounts are in US dollars.";

export function wholeCents(micros: number): number {
  return Math.trunc(micros / MICROS_PER_CENT) || 0;
}

export function money(cents: number): string {
  return dollars.format(cents / 100);
}

export function dollarsText(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function findProject(credit: Credit, projectId: string): ProjectCredit | null {
  return credit.projects.find((project) => project.id === projectId) ?? null;
}

export function movableCents(credit: Credit, projectId: string, direction: Direction): number {
  if (direction === "add") return Math.max(0, wholeCents(credit.donatedMicros));
  const project = findProject(credit, projectId);
  return project ? Math.max(0, wholeCents(project.leftMicros - project.heldMicros)) : 0;
}

export function sourceProjects(credit: Credit, projectId: string): readonly ProjectCredit[] {
  return credit.projects.filter(
    (project) => project.id !== projectId && movableCents(credit, project.id, "back") > 0,
  );
}

export function sameAmounts(a: Credit, b: Credit): boolean {
  return (
    a.donatedMicros === b.donatedMicros &&
    a.boughtMicros === b.boughtMicros &&
    a.projects.length === b.projects.length &&
    a.projects.every((project) => {
      const other = findProject(b, project.id);
      return (
        other !== null &&
        other.leftMicros === project.leftMicros &&
        other.heldMicros === project.heldMicros
      );
    })
  );
}

export function parseCents(text: string): number | null {
  const value = text.trim().replace(/^\$/, "");
  if (!/^((\d+|[1-9]\d{0,2}(,\d{3})+)(\.\d{0,2})?|\.\d{1,2})$/.test(value)) return null;
  return Math.round(Number(value.replace(/,/g, "")) * 100);
}

export function amountProblem(input: {
  text: string;
  movable: number;
  direction: Direction;
  submitted: boolean;
}): string | null {
  const cents = parseCents(input.text);
  if (cents !== null && cents > input.movable)
    return input.direction === "add"
      ? `You have ${money(input.movable)} of donated credit. Enter that or less.`
      : `You can move back up to ${money(input.movable)}.`;
  if (!input.submitted) return null;
  if (!input.text.trim()) return "Enter an amount.";
  if (cents === null) return "Enter an amount in dollars and cents, for example 12.50.";
  return cents === 0 ? "Enter an amount more than $0.00." : null;
}

export type QuickAmount = { readonly cents: number; readonly label: string };

export function quickAmounts(movable: number, direction: Direction): readonly QuickAmount[] {
  const amounts = QUICK_CENTS.filter((cents) => cents < movable).map((cents) => ({
    cents,
    label: `$${cents / 100}`,
  }));
  return direction === "back" || movable <= ALL_OFFERED_UP_TO
    ? [...amounts, { cents: movable, label: `All ${money(movable)}` }]
    : amounts;
}

function heldAmount({ heldMicros }: ProjectCredit): string | null {
  if (heldMicros <= 0) return null;
  const cents = wholeCents(heldMicros);
  return cents > 0 ? money(cents) : `less than ${money(1)}`;
}

export const DELETED_PROJECT =
  "This project is deleted, so it cannot take more credit. You can still move its unused credit back to your donated credit.";

export function leftText(project: ProjectCredit): string {
  const held = heldAmount(project);
  const left = `${project.deleted ? "Deleted project · " : ""}${money(wholeCents(project.leftMicros))} left`;
  return held ? `${left}, ${held} of it held for a reply` : left;
}

export function heldText(credit: Credit, project: ProjectCredit): string | null {
  const held = heldNow(project);
  return held && `${held} ${money(movableCents(credit, project.id, "back"))} can move back.`;
}

function heldNow(project: ProjectCredit): string | null {
  const held = heldAmount(project);
  return held && `${held.replace(/^l/, "L")} is held for a reply that is being written now.`;
}

export function donatedEmptyText(credit: Credit): string | null {
  if (wholeCents(credit.donatedMicros) > 0) return null;
  return credit.projects.some((project) => movableCents(credit, project.id, "back") > 0)
    ? "All donated credit is with your projects. Only ai4good adds more. You can move unused credit from one project back here, then add it to another."
    : "You have no donated credit to give now. Only ai4good adds it.";
}

export function draftNote(drafts: readonly string[]): string | null {
  if (drafts.length === 0) return null;
  if (drafts.length === 1)
    return `${drafts[0]} is a draft. You can give it credit after you post it.`;
  const names = `${drafts.slice(0, -1).join(", ")} and ${drafts.at(-1)}`;
  return `${names} are drafts. You can give them credit after you post them.`;
}

export function availableText(movable: number, direction: Direction): string {
  return direction === "add"
    ? `You have ${money(movable)} of donated credit. Unused credit can move back later.`
    : `Up to ${money(movable)} can go back to your donated credit`;
}

export function nothingToMoveText(
  credit: Credit,
  project: ProjectCredit,
  direction: Direction,
): string {
  if (direction === "back") {
    const left = wholeCents(project.leftMicros);
    return left > 0 && project.heldMicros > 0
      ? `Nothing can move back now. The ${money(left)} left is held until the reply is finished.`
      : "This project has no credit to move back.";
  }
  if (sourceProjects(credit, project.id).length > 0)
    return "You have no donated credit left to add. Move unused credit back from another project first, or wait until ai4good adds more.";
  return movableCents(credit, project.id, "back") > 0
    ? "You have no donated credit left to add. You can move unused credit back from this project. Only ai4good adds more."
    : "You have no donated credit left to add. Only ai4good adds more.";
}

export function runningText(order: PlacedOrder): string {
  return order.direction === "add"
    ? `Adding credit to ${order.title}…`
    : `Moving credit back from ${order.title}…`;
}

function doneText({ direction, title }: PlacedOrder): string {
  return direction === "add" ? `added to ${title}` : `moved back from ${title}`;
}

export function unknownText(order: PlacedOrder): string {
  return `We could not confirm whether ${money(order.cents)} was ${doneText(order)}. Check your connection, then press Check again. No other credit can move until then.`;
}

export function checkingText(order: PlacedOrder): string {
  return `Checking whether ${money(order.cents)} was ${doneText(order)}…`;
}

export function outcomeText(
  { kind, order }: Outcome,
  credit: Credit,
  amountsMayBeOld: boolean,
): string {
  const { direction } = order;
  const amount = money(order.cents);
  const done = doneText(order);
  const movable = movableCents(credit, order.projectId, direction);
  const project = findProject(credit, order.projectId);
  const donatedNow = `You now have ${money(wholeCents(credit.donatedMicros))} of donated credit.`;
  if (kind !== "moved" && direction === "add" && (!project || project.deleted))
    return [
      `${amount} was not ${done}.`,
      project ? "The project is deleted." : "The project is no longer in your list.",
      ...(amountsMayBeOld ? [] : [donatedNow]),
    ].join(" ");
  switch (kind) {
    case "moved":
      return direction === "add"
        ? `${amount} ${done}.`
        : `${amount} ${done}. ${donatedNow}`;
    case "unchanged":
      return `${amount} was not ${done}.${amountsMayBeOld ? "" : " Your amounts are unchanged."} Try again.`;
    case "changed": {
      const held = project && direction === "back" ? heldNow(project) : null;
      return [
        `${amount} was not ${done}. Your amounts changed after you opened this page.`,
        direction === "add"
          ? `You now have ${movable > 0 ? `${money(movable)} of` : "no"} donated credit.`
          : `${movable > 0 ? money(movable) : "Nothing"} can move back now.`,
        ...(held ? [held] : []),
        ...(movable > 0 ? ["Check the amount and try again."] : []),
      ].join(" ");
    }
  }
}
