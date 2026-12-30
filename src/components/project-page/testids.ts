export const testIds = {
  accountButton: "account-button",
  accountClose: "account-close",
  accountDialog: "account-dialog",
  accountSignOut: "account-sign-out",
  designWorkspaceOpen: "design-workspace-open",
  discoveryBriefOpen: "discovery-brief-open",
  fileDownload: "file-download",
  filesAccessNote: "files-access-note",
  headerBack: "header-back",
  headerSignIn: "header-sign-in",
  navProjects: "nav-projects",
  navPublicList: "nav-public-list",
  navWork: "nav-work",
  ngoNothingToDo: "ngo-nothing-to-do",
  ngoVetting: "ngo-vetting",
  ngoWaitingJump: "ngo-waiting-jump",
  placeholderBack: "placeholder-back",
  placeholderCancel: "placeholder-cancel",
  placeholderDialog: "placeholder-dialog",
  prdReadOpen: "prd-read-open",
  prdWorkspaceOpen: "prd-workspace-open",
  projectCauses: "project-causes",
  projectIdentity: "project-identity",
  projectNeed: "project-need",
  projectNgo: "project-ngo",
  projectRepoEmpty: "project-repo-empty",
  projectRepoLink: "project-repo-link",
  projectStatus: "project-status",
  projectSteps: "project-steps",
  projectTier: "project-tier",
  projectTitle: "project-title",
  projectVolunteer: "project-volunteer",
  projectVolunteerConsent: "project-volunteer-consent",
  publicPreviewExit: "public-preview-exit",
  publicPreviewNotice: "public-preview-notice",
  publicPreviewOpen: "public-preview-open",
  publicScopeNote: "public-scope-note",
  referenceFiles: "reference-files",
  requirements: "requirements",
  requirementsEmpty: "requirements-empty",
  requirementsList: "requirements-list",
  requirementsProgress: "requirements-progress",
  signedOutNotice: "signed-out-notice",
  workspaces: "workspaces",
  workspacesPrivateNote: "workspaces-private-note",
  wsDesign: "ws-design",
  wsDesignLine: "ws-design-line",
  wsDesignLockedNote: "ws-design-locked-note",
  wsDesignState: "ws-design-state",
  wsPrd: "ws-prd",
  wsPrdLine: "ws-prd-line",
  wsPrdState: "ws-prd-state",
} as const;

export type TestId = (typeof testIds)[keyof typeof testIds];

export const stepTestId = (key: string) => `step-${key}`;
export const stepMarkTestId = (key: string) => `step-${key}-mark`;
export const stepBarTestId = (key: string) => `step-${key}-bar`;
export const stepPercentTestId = (key: string) => `step-${key}-percent`;
export const stepGoalTestId = (key: string) => `step-${key}-goal`;
export const stepMoveTestId = (key: string) => `step-${key}-move`;
export const stepNoticeTestId = (key: string) => `step-${key}-notice`;
export const requirementTestId = (index: number) => `requirement-r${index + 1}`;
export const fileTestId = (id: string) => `file-${id}`;
export const fileOpenTestId = (id: string) => `file-open-${id}`;
