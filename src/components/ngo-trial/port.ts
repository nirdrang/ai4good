export type PartId = string;
export type ReportId = string;

export type BuildStage = "building" | "ngo_trial" | "online" | "complete";

export type Part = { readonly id: PartId; readonly name: string; readonly built: boolean };

export type ReportState =
  | { readonly kind: "sent" }
  | { readonly kind: "beingFixed" }
  | { readonly kind: "fixed" }
  | { readonly kind: "worksNow"; readonly at: string }
  | { readonly kind: "stillNotWorking" }
  | { readonly kind: "notChanged"; readonly reason: string };

export type TrialReport = {
  readonly id: ReportId;
  readonly part: PartId | null;
  readonly text: string;
  readonly sentAt: string;
  readonly keepTrying: boolean;
  readonly about: ReportId | null;
  readonly state: ReportState;
};

export type TrialWorld = {
  readonly stage: BuildStage;
  readonly ngo: string;
  readonly appUrl: string;
  readonly volunteer: string;
  readonly sentOn: string | null;
  readonly parts: readonly Part[];
  readonly reports: readonly TrialReport[];
  readonly works: { readonly at: string } | null;
  readonly sentBack: {
    readonly part: PartId | null;
    readonly note: string;
    readonly at: string;
  } | null;
  readonly tried: boolean;
};

export type TrialCommand =
  | {
      readonly kind: "report";
      readonly part: PartId | null;
      readonly text: string;
      readonly keepTrying: boolean;
      readonly about: ReportId | null;
    }
  | { readonly kind: "worksSay" }
  | { readonly kind: "worksUndo" }
  | { readonly kind: "fixWorks"; readonly report: ReportId }
  | { readonly kind: "fixWorksUndo"; readonly report: ReportId };

export type TrialPort = {
  load(): Promise<TrialWorld>;
  act(command: TrialCommand): Promise<TrialWorld>;
};
