export type Role =
  | "log"
  | "region"
  | "complementary"
  | "dialog"
  | "form"
  | "group"
  | "button"
  | "textbox"
  | "checkbox"
  | "progressbar"
  | "img"
  | "listitem"
  | "article"
  | "main";

export type Landmark = { readonly role: Role; readonly name: string };

export const SCREEN = {
  progress: { role: "region", name: "Planning chat progress" },
  finish: { role: "button", name: "Finish chat" },
  conversation: { role: "log", name: "NGO and AI conversation" },
  composer: { role: "form", name: "Your reply" },
  messageBox: { role: "textbox", name: "Your message" },
  readyInvite: { role: "region", name: "The planning chat is ready for review" },
  questions: { role: "region", name: "Questions" },
  questionsFull: { role: "dialog", name: "Questions" },
  openQuestions: { role: "button", name: "Open the questions" },
  usage: { role: "region", name: "Planning chat usage" },
  openBrief: { role: "button", name: "Open your live brief" },
  briefSide: { role: "complementary", name: "Your live brief" },
  briefFull: { role: "dialog", name: "Your live brief" },
  backToChat: { role: "button", name: "Back to chat" },
  backToReview: { role: "button", name: "Back to review" },
  files: { role: "region", name: "Your files" },
  filesFull: { role: "dialog", name: "Your files" },
  addFile: { role: "button", name: "Add a file" },
  chooser: { role: "dialog", name: "Add a file" },
  chooseFile: { role: "button", name: "Choose a file" },
  addHeldFile: { role: "button", name: "Add this file" },
  chooseAnotherFile: { role: "button", name: "Choose another file" },
  cancelAdding: { role: "button", name: "Cancel adding this file" },
  review: { role: "main", name: "Review before you finish" },
  reviewOpen: { role: "region", name: "Open questions" },
  confirmation: { role: "region", name: "Confirm the planning chat" },
  reviewBack: { role: "button", name: "Back to the chat" },
  document: { role: "region", name: "Your planning document" },
  findVolunteer: { role: "button", name: "Find a volunteer" },
  chat: { role: "region", name: "Planning chat" },
  limits: { role: "region", name: "Reply limits" },
  fuelSwitch: { role: "region", name: "Free replies used" },
  limitsFull: { role: "dialog", name: "Reply limits" },
  status: { role: "region", name: "Project status" },
  closed: { role: "region", name: "Planning chat closed" },
  publishPreview: { role: "region", name: "What volunteers will see" },
} as const satisfies Record<string, Landmark>;

export const NAME = {
  option: (label: string, suggested: boolean) => (suggested ? `${label} Suggested` : label),
  writeOwn: "Write my own",
  ownAnswer: (question: string) => `Your own answer to: ${question}`,
  answerRow: (question: string) => `Answer: ${question}`,
  viewRow: (question: string) => `View your answer in the chat: ${question}`,
  editSection: (title: string) => `Edit ${title}`,
  reading: (fileName: string) => `Reading ${fileName}`,
  openFile: (fileName: string) => `Open ${fileName}`,
  beforeAdding: (fileName: string) => `Before we add ${fileName}`,
  removeFile: (fileName: string) => `Remove ${fileName}`,
  useSuggestion: "Use the suggestion",
  answerInChat: "Answer in the chat",
  notSure: "I'm not sure yet. Keep it open.",
  attach: "Attach a file",
  aiReply: "AI reply",
  fileReport: (fileName: string) => `What the AI took from ${fileName}`,
  addOrCorrect: (fileName: string) => `Add or correct what the AI took from ${fileName}`,
  cancelAbout: (fileName: string) => `Cancel your message about ${fileName}`,
  yourTurn: "You",
} as const;

export const IMPORTANCE = {
  needed: "Needed before build",
  suggested: "A suggestion exists",
  later: "Can wait",
} as const;
export type Importance = keyof typeof IMPORTANCE;

export const QUESTION_STATUS = {
  answered: "Answered",
  notSure: "Not sure",
  open: "Open",
  ready: "Ready to send",
  next: "Coming next",
} as const;
export type QuestionStatus = keyof typeof QUESTION_STATUS;

export const BRIEF_STATUS = {
  agreed: "Agreed",
  notSure: "Not sure yet",
  open: "To be discussed",
  needsReview: "Needs review",
} as const;

export const TEXT = {
  suggested: "Suggested",
  added: "Added to brief",
  carried: "Still open from last round",
  changing: "Changing your earlier answer",
  freeReceipt: "Used 1 free reply",
  noChargeReceipt: "No charge",
  keptOpenReceipt: "Kept open · no charge",
  intro: (topics: number) =>
    `Answer ${topics} short questions. Your answers become a brief a volunteer can build from.`,
  choiceNote: "Your choice, or Write my own, goes to the message box below. Change the words if you like, then press Send.",
  waitingText: (text: string) => `Not sent yet: ${text}`,
  heldDraft: (text: string) => `Not sent yet. It moves to the message box after you send: ${text}`,
  thinking: { next: "Preparing your next question…", brief: "Updating your brief…" },
  topicsAnswered: (agreed: number, total: number) => `${agreed} of ${total} topics answered`,
  keptOpenCount: (count: number) => `${count} kept open`,
  withNote: (status: string, note: string) => `${status} · Note: ${note}`,
  readyToReview: "Ready to review",
  headerReview: "Review",
  account: "Account",
  replyLimits: "Reply limits",
  usageLine: {
    free: (left: number, grant: number) => `Free reply · ${left} of ${grant} left today`,
    freeNoCharge: (left: number, grant: number) => `No charge · ${left} of ${grant} free replies left today`,
    freeNone: (reset: string) =>
      reset.length > 0
        ? `No free replies left today. Your draft stays; replies return at ${reset}.`
        : "No free replies left today. Your draft stays.",
    fuel: (fuel: string) => `Using project credit · ${fuel} left`,
    fuelFree: (fuel: string) => `Using project credit · ${fuel} left · no charge`,
    fuelWait: (reset: string) =>
      reset.length > 0
        ? `No free replies left today. Your draft stays; free replies return at ${reset}.`
        : "No free replies left today. Your draft stays; free replies return tomorrow.",
    useFuel: "Use project credit instead",
  },
  fuelBar: (fuel: string) => `Project credit left: ${fuel}`,
  fuelSwitch: {
    title: (grant: number) => `Your ${grant} free replies for today are used`,
    body: (fuel: string) =>
      `From now on, replies use this project's credit (${fuel} left). Free replies come back tomorrow.`,
    wait: "Wait until tomorrow",
    go: "Continue with project credit",
  },
  usedToday: (amount: string) => `Used today: ${amount}`,
  limitsFuel: "After your free replies, replies use this project's credit. It comes from your donation credit from ai4good.",
  limitsReset: (local: string) =>
    local.length > 0
      ? `Free replies reset at midnight UTC (${local} your time).`
      : "Free replies reset at midnight UTC.",
  limitsHeadline: (left: number) => `${left} free ${left === 1 ? "reply" : "replies"} left today`,
  limitsRules: [
    "Each answer you send, and the AI's reply to it, uses one free reply. Keeping a question open with “I'm not sure yet” is free.",
    "Reading files, editing your brief, keeping a question open with “I'm not sure yet”, and finishing are always free.",
    "A short line above the message box shows how many free replies are left today.",
  ],
  acceptedTypes: "A PDF or a picture (PNG, JPEG, GIF or WebP).",
  fileType: "Add a PDF or a picture (PNG, JPEG, GIF or WebP).",
  fileSpreadsheet: "Spreadsheets can't be added yet. Save it as a PDF, or take a screenshot, and add that.",
  sampleData: "Use sample or redacted data, not real records. ai4good and your volunteer will see it.",
  fileLimit: "Free projects can add 3 files in the planning chat.",
  fileLimitFull: "Free projects can add 3 files in the planning chat. Open a file to remove it and free a place.",
  removeFile: "Remove this file",
  removeConfirm: "Remove this file from your planning chat files? A place opens for another file.",
  removeWaits: "Another file is being sent. You can remove this one when it is done.",
  removeYes: "Remove",
  removeNo: "Keep the file",
  fileDuplicate: "This file is already in your files.",
  fileStillReading: "A file is still being read. You can finish when it is ready.",
  closeFile: "Close",
  dropHere: "Drop a file here",
  notSentYet: "This file has not been sent yet.",
  sendingFile: "Sending this file…",
  fileStatus: {
    readingPrefix: "Reading…",
    reading: (percent: number) => `Reading… ${percent}%`,
    ready: (facts: number) => `Ready · ${facts} ${facts === 1 ? "fact" : "facts"}`,
  },
  source: {
    intake: "From your request",
    chat: (round: number) => `From the chat, round ${round}`,
    accepted: "Suggestion you accepted",
    edit: "Your edit",
    file: (fileName: string) => `From ${fileName}`,
  },
  fileReport: {
    lead: (fileName: string) => `I finished reading ${fileName}. Here is what I took from it:`,
    nothing: (fileName: string) => `I finished reading ${fileName}. I found nothing in it about your need.`,
    invite: "Anything to add or correct?",
    cost: { free: "It uses 1 free reply.", paid: "It uses credit.", unavailable: null },
    orAnswer: "Or just answer the next question.",
    button: "Add or correct",
  },
  aboutFile: {
    heading: (fileName: string) => `About ${fileName}`,
    line: (fileName: string) => `About: ${fileName}`,
    placeholder: "What should change?",
    cancel: "Cancel",
  },
  fileCorrected: {
    changed: (fileName: string) => `I corrected what I took from ${fileName}:`,
    removed: (fileName: string) => `I removed this from what I took from ${fileName}:`,
    dropped: "I no longer use:",
    kept: "The other facts stay as they were.",
  },
  requestChanged: "You changed this in your brief. Volunteers see the brief.",
  openYourBrief: "Open your brief",
  fromFiles: (count: number) => (count === 1 ? "From your file" : "From your files"),
  revision: (n: number) => `Revision ${n}`,
  editsFree: "Edits are free.",
  editDuringReply: "The AI is still replying. Save your edit after the reply.",
  oneAtATime: "One question at a time",
  showTogether: "Show questions together",
  nextQuestion: "Next question",
  previousQuestion: "Previous question",
  send: "Send",
  keptOpenFree: `Send sends “${NAME.notSure}” at no charge.`,
  keptOpenOnly: (held: number) =>
    `Send sends only “${NAME.notSure}” at no charge. ${held === 1 ? "Your other answer stays" : "Your other answers stay"} as a draft.`,
  saveChange: "Save change",
  cancelChange: "Cancel",
  stage: { open: "Planning chat in progress", finished: "Planning chat finished" },
  saveState: { saving: "Saving…", unsaved: "Changed answer not saved", unsent: "Draft kept, not sent yet", saved: "All changes saved" },
  finishBlocked: {
    edit: (button: string) => `Save or cancel your changed answer first, then select ${button}.`,
  },
  reviewAfterReply: (button: string) => `${button} opens when the AI reply finishes.`,
  refused: {
    title: "You can't open this planning chat",
    body: "The planning chat is open only to the NGO that owns the project. The link may be wrong, or it may belong to another account.",
    home: "Go to the home page",
    signOut: "Sign out",
  },
  notLoaded: {
    title: "The planning chat did not load",
    body: "The internet connection may have dropped, or something went wrong on our side. Text that you typed and did not send is kept on this device. Try again. If it happens again, try later.",
  },
  aiFailure: {
    title: "The planning chat can't start right now",
    body: {
      "ai-unavailable":
        "The AI isn't available. Nothing is wrong with your project or your account, and your request is saved. Try again later.",
      "ai-answer-unusable":
        "Something went wrong with the AI's first message. Nothing is wrong with your project or your account, and your request is saved. Try again now. If it happens again, try later.",
    },
    retry: "Try again",
  },
  changedAnswer: (title: string, answer: string) => `You changed ${title}: ${answer}`,
  keptAnswer: (title: string, answer: string) => `You kept ${title}: ${answer}`,
  usedSuggestion: (title: string, answer: string) => `You used the suggestion for ${title}: ${answer}`,
  undidSuggestion: (title: string) => `You undid the suggestion for ${title}`,
  readyReply: "The planning chat is ready for review. I have stopped asking questions.",
  readyInvite: (button: string) =>
    `The planning chat is ready for review. The AI has stopped asking questions. Select ${button}.`,
  notePlaceholder: "Add a note to your answers (optional)",
  replyPlaceholder: "Reply to ai4good AI",
  answering: (question: string) => `Answering: ${question}`,
  usageValues: { daily: "Free today", fuel: "Project credit" },
  ack: {
    reviewed: (revision: number) =>
      `I have reviewed revision ${revision}. It describes the first version we need.`,
    gaps: (open: number) =>
      open === 1
        ? "I understand that 1 question remains open. I choose to finish the planning chat anyway and keep it in the brief."
        : `I understand that ${open} questions remain open. I choose to finish the planning chat anyway and keep them in the brief.`,
    data: "Our NGO takes responsibility for data access and keeps only the personal information this tool needs.",
    dataSensitive:
      "Our NGO keeps real sensitive data out of the build. The volunteer and the AI work only with fake or anonymized records.",
  },
  modeChanged: "The reply cost changed. Review the usage card, then send again.",
  finished: "Planning chat finished",
  finishedOpen: "Planning chat finished with open questions",
  finishedClosed: "The planning chat is finished. No further reply is charged.",
  chatClosed: (open: boolean) =>
    open
      ? "You finished the planning chat, so it takes no new replies. The open questions stay in your brief as still to decide. To answer one now, open Questions and select Answer."
      : "You finished the planning chat, so it takes no new replies. To change an answer, open Your brief.",
  closed: {
    title: "The planning chat is closed",
    body: (revision: number) =>
      `Your volunteer started the detailed plan. It is written from revision ${revision} of your brief, shown here. You can read the brief, but not change it.`,
    laterChanges: (revision: number) =>
      `You changed your brief after you confirmed revision ${revision}. Those later changes are not in the detailed plan. If they matter, tell your volunteer when you answer a question there.`,
    openPlan: "Open the detailed plan",
    planPending: "The detailed plan is still being set up. Reload this page in a few minutes to open it.",
    history: "Chat history",
  },
  filesFinished: "The planning chat is finished, so files cannot be added. Change an answer to reopen it.",
  review: {
    crumb: (heading: string) => `Your project / Planning chat · ${heading}`,
    heading: { open: SCREEN.review.name, saved: "Your saved brief", published: "Your published brief" },
    title: (project: string) => `${project} · your planning document`,
    intro:
      "This is your brief as it stands, in your words. Edit any section before you finish. Nothing here is rewritten by the AI.",
    openTitle: (open: number) => (open === 1 ? "1 question is still open" : `${open} questions are still open`),
    phoneIntro: "This is your brief in your words. A volunteer reads it before they agree to build. Editing is free, and the AI does not rewrite it.",
    openJump: (open: number) =>
      `${open === 1 ? "1 question is still open" : `${open} questions are still open`} · see them ↓`,
    stillToDecide: "Still to decide",
    reopenedBy: (title: string) => `You changed ${title}, so check that this answer still fits.`,
    neededToFinish: "Needed to finish",
    notDecided: "Not decided yet.",
    keyIntro: (titles: string) =>
      `To finish, answer ${titles}. The other open questions can stay open: a volunteer will ask about them before building starts.`,
    gateKey: (titles: string) => `To finish, answer ${titles} first. Finishing is free.`,
    added: (title: string) => `Added to your brief: ${title}`,
    undo: "Undo",
    savedBanner: "Brief saved, not yet published. Editing a section reopens it, and you confirm again.",
    publishedBanner:
      "Published. Volunteers can see this brief. It stays published while you edit, and a change goes live when you confirm it again.",
    publishedChange: (finish: string) =>
      `Still published. Volunteers see the brief you confirmed last. Your change goes live when you tick the boxes and press ${finish} again.`,
    backToStatus: "Back to project status",
    statusSaved: "Your brief is saved",
    statusPublished: "Your project is published",
    statusPublishedChip: "Published · volunteers can see it",
    statusOpen: (open: number) =>
      open === 0 ? "Every question has an answer." : `${open} ${open === 1 ? "question stays" : "questions stay"} open in it for the volunteer.`,
    nextVolunteer: "Next: find a volunteer",
    nextVolunteerBody:
      "Find a volunteer shows you what volunteers will see, then you publish. Once published, volunteers on ai4good can see it straight away, and ai4good helps you match with one. You can still edit the brief until a volunteer starts work.",
    seeBrief: "See your brief",
    previewTitle: (project: string, org: string) => `${project} · ${org}.`,
    previewOpen: "Still to decide. The volunteer will ask you.",
    publishNote: (open: number) =>
      open === 0
        ? "You can still edit the brief until a volunteer starts work."
        : `${open} ${open === 1 ? "question is" : "questions are"} still open. Volunteers see them as still to decide. You can still edit the brief until a volunteer starts work.`,
    publish: "Publish brief",
    notYet: "Not yet",
    publishedTitle: "What happens now",
    publishedBody:
      "Volunteers can now see your brief, and ai4good is looking for a match. We will email you when a volunteer is interested. Nothing else is needed from you today.",
    openNote: (open: number) =>
      open === 1
        ? "You can finish with it open. It stays in this document for the ai4good team and the volunteer."
        : "You can finish with them open. They stay in this document for the ai4good team and the volunteer.",
    suggestedLine: (text: string) => `Suggested: ${text}`,
    saveNote: "Saving makes a new revision. Editing is free.",
    emptyEdit: "Write something before you save. A section cannot be empty.",
    changeNote: (revision: number, changed: string, boxes: readonly string[]) =>
      boxes.length === 0
        ? `Revision ${revision} · you changed: ${changed}.`
        : `Revision ${revision} · you changed: ${changed}. To finish, tick ${
            boxes.length === 1 ? boxes[0] : `${boxes.slice(0, -1).join(", ")} and ${boxes[boxes.length - 1]}`
          } for this revision.`,
    boxes: { reviewed: "the review box", gaps: "the open questions box", data: "the data box" },
    took: (fact: string) => `The AI took from it: ${fact}`,
    tookNothing: "The AI took nothing from it yet.",
    addedInDiscovery: "added in the planning chat",
    causeNote: "The AI chose this label. You can remove it, but not type a new one.",
    noCause: "No cause label. You do not need one: ai4good matches volunteers by reading your need.",
    removeLabel: (label: string) => `Remove the label ${label}`,
    confirmLead: "You decide whether this is the right first version for your organisation.",
    dataPractice:
      "In practice: your NGO decides who can see volunteer details, and the tool stores only what “Information handled” lists.",
    nextTitle: "What happens next",
    nextBody:
      "ai4good reviews your project, then helps you find a volunteer. The technical plan, the tools and who builds what, is written later in the detailed plan, after a volunteer agrees.",
    goToFinish: "Go to Finish chat",
    save: "Save",
    cancel: "Cancel",
    edit: "Edit",
    gateEditing: "Save or cancel your edit first.",
    gateReady: (revision: number) => `Finishing is free. It records your name, the time, and revision ${revision}.`,
    gateIdle: "Tick the boxes above to finish. Finishing is free.",
    doneBody: (revision: number) => `You confirmed revision ${revision} of your planning document.`,
    doneOpen: (open: number) =>
      open === 0
        ? "Every question has an answer."
        : `${open === 1 ? "The open question stays" : `The ${open} open questions stay`} in it for the ai4good team and the volunteer.`,
    doneNext:
      "Next: find a volunteer. ai4good reviews your project first. The detailed plan, where the technical plan is written, starts after a volunteer agrees and your project is funded.",
    need: "The need",
    users: "Who uses it, and what they do today",
    success: "How you will know it works",
    cause: "Cause label",
    openQuestions: "Open questions",
  },
  dataTier: {
    0: "Data: no personal data. The tool keeps no personal information.",
    1: "Data: no sensitive personal data. The tool keeps ordinary personal information, such as names and contact details. Keep only what it needs.",
    2: "Data: sensitive personal data. The tool handles sensitive personal information, such as health, immigration or financial details, or records about many people. During the build, the volunteer uses sample data only. Your NGO connects real data after handoff.",
  },
  fit: {
    fits: "Fit: a staff member can look after this tool by chat after the volunteer leaves.",
    declined: "Fit: ai4good cannot take on this need. A person at ai4good reads every decline and will contact you if it was wrong.",
  },
} as const;
