import type { PartId, ReportId } from "./port";

export type Draft = {
  readonly pick: { readonly part: PartId | null } | null;
  readonly text: string;
  readonly keepTrying: boolean;
  readonly about: ReportId | null;
};

export const emptyDraft = (pick: Draft["pick"] = null, about: ReportId | null = null): Draft => ({
  pick,
  text: "",
  keepTrying: true,
  about,
});

export const draftStarted = (draft: Draft | null, withPick: boolean): boolean =>
  !!draft && (draft.text.trim() !== "" || !draft.keepTrying || (withPick && draft.pick !== null));
