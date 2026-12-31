export type ProjectCredit = {
  readonly id: string;
  readonly title: string;
  readonly leftMicros: number;
  readonly heldMicros: number;
  readonly deleted: boolean;
};

export type Credit = {
  readonly donatedMicros: number;
  readonly boughtMicros: number;
  readonly projects: readonly ProjectCredit[];
  readonly drafts: readonly string[];
};

export type Direction = "add" | "back";

export type MoveOrder = {
  readonly id: string;
  readonly projectId: string;
  readonly direction: Direction;
  readonly cents: number;
};

export type MoveAnswer = { readonly moved: boolean; readonly credit: Credit };

export type CreditPort = {
  read(): Promise<Credit>;
  /** `moved: false` means that the server refused the order. A rejection means that the answer is lost. */
  move(order: MoveOrder): Promise<MoveAnswer>;
  /**
   * Tells whether the order moved credit, with the current amounts. It also ends the order: one that
   * has not moved credit by now never will, even if its request arrives later.
   */
  settle(orderId: string): Promise<MoveAnswer>;
};
