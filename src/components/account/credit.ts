export type Credit = {
  readonly donated: number;
  readonly bought: number;
  readonly projects: readonly { readonly title: string; readonly left: number }[];
};
