import type {
  Credit,
  CreditPort,
  MoveOrder,
  ProjectCredit,
} from "../../../src/components/ngo-credit/port";
import {
  CREDIT_GIVEN,
  CREDIT_MOVE_MS,
  CREDIT_SCENARIOS,
  HELD_MICROS,
  type CreditScenario,
} from "./ngo-credit-givens";

const CENT = 10_000;

export function creditSelection(search = location.search): {
  scenario: CreditScenario;
  moveMs: number;
} {
  const params = new URLSearchParams(search);
  const requested = params.get("credit");
  const pace = params.get("pace") === "demo" ? "demo" : "test";
  return {
    scenario: CREDIT_SCENARIOS.find((item) => item === requested) ?? "normal",
    moveMs: Number(params.get("credit-ms") ?? CREDIT_MOVE_MS[pace]),
  };
}

export function creditFixturePort(selection: {
  scenario: CreditScenario;
  moveMs: number;
}): CreditPort {
  const given = CREDIT_GIVEN[selection.scenario];
  const applied = new Set<string>();
  const ended = new Set<string>();
  let late: MoveOrder | null = null;
  let credit: Credit = given.credit;
  let { firstMove, firstSettleFails, firstReadFails } = given;
  let reads = 0;

  const pause = () => new Promise((resolve) => setTimeout(resolve, selection.moveMs));

  function change(projectId: string, to: (project: ProjectCredit) => Partial<ProjectCredit>) {
    credit = {
      ...credit,
      projects: credit.projects.map((project) =>
        project.id === projectId ? { ...project, ...to(project) } : project,
      ),
    };
    credit = {
      ...credit,
      projects: credit.projects.filter(({ deleted, leftMicros }) => !deleted || leftMicros >= CENT),
    };
  }

  function otherAdds() {
    credit = { ...credit, donatedMicros: 800 * CENT };
    change("weekly-meal-counts", () => ({ leftMicros: 17_200 * CENT }));
  }

  function otherDeletes() {
    change("weekly-meal-counts", () => ({ deleted: true }));
  }

  function otherMovesFirst(order: MoveOrder) {
    if (order.direction === "add") otherAdds();
    else {
      credit = { ...credit, donatedMicros: credit.donatedMicros + 200 * CENT };
      change(order.projectId, () => ({ leftMicros: 300 * CENT }));
    }
  }

  function apply({ id, projectId, direction, cents }: MoveOrder): boolean {
    if (applied.has(id)) return true;
    if (ended.has(id)) return false;
    const project = credit.projects.find((item) => item.id === projectId);
    if (!project || (project.deleted && direction === "add")) return false;
    const micros = cents * CENT;
    const most =
      direction === "add" ? credit.donatedMicros : project.leftMicros - project.heldMicros;
    if (micros > most) return false;
    const signed = direction === "add" ? micros : -micros;
    credit = { ...credit, donatedMicros: credit.donatedMicros - signed };
    change(projectId, ({ leftMicros }) => ({ leftMicros: leftMicros + signed }));
    applied.add(id);
    return true;
  }

  return {
    async read() {
      if (firstReadFails) {
        firstReadFails = false;
        throw new Error("the sample read failed");
      }
      reads += 1;
      if (reads === 1 || given.reread === "answered") return credit;
      const fault = reads === 2 ? given.reread : "answered";
      if (fault === "changed") otherAdds();
      if (fault === "deleted") otherDeletes();
      const read = credit;
      await pause();
      if (fault === "fails") throw new Error("the sample read failed");
      if (fault === "late") await pause();
      return read;
    },
    async move(order) {
      const fault = firstMove;
      firstMove = "answered";
      await pause();
      if (fault === "lost-before-applied") {
        late = order;
        throw new Error("the sample request was delayed");
      }
      if (late) apply(late);
      if (fault === "refused") return { moved: false, credit };
      if (fault === "other-moves-first") otherMovesFirst(order);
      if (fault === "reply-starts-first")
        change(order.projectId, () => ({ heldMicros: HELD_MICROS }));
      if (fault === "project-deleted-first") otherDeletes();
      const moved = apply(order);
      if (fault === "applied-answer-lost") throw new Error("the sample answer was lost");
      return { moved, credit };
    },
    async settle(orderId) {
      await pause();
      if (firstSettleFails) {
        firstSettleFails = false;
        throw new Error("the sample answer was lost");
      }
      ended.add(orderId);
      return { moved: applied.has(orderId), credit };
    },
  };
}
