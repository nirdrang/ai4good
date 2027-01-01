import { TEXT } from "../../../src/components/discovery/a11y";
import type {
  BriefQuestion,
  BriefSnapshot,
  BriefTopic,
  DiscoveryFile,
  DiscoveryState,
  DiscoveryUIMessage,
  DiscoveryUsage,
  Importance,
  SuggestedAnswer,
} from "../../../src/lib/discovery-stream";
import { GIVEN, SAMPLE_ACCOUNT, type ScreenScenario } from "./givens";

const NEED =
  "We coordinate 45 volunteers across three community kitchens using spreadsheets and messages. Filling shifts takes four hours every week, and last-minute gaps are easy to miss.";

const THANKS =
  "Thanks, I read your intake. We need to agree six topics before a volunteer developer can start.";

const FILE_KINDS = GIVEN["first-reply"].fileKinds;
const FILE_REQUEST = `Do you have ${GIVEN["first-reply"].filePhrase}? A ${FILE_KINDS[0]}, a ${FILE_KINDS[1]}, or your ${FILE_KINDS[2]} would help. Add a file in Your files, ${GIVEN["first-reply"].fileFormat}. Use sample or redacted data, not real records. Your volunteer will see it.`;

const QUESTIONS_INTRO = "I marked my suggestions. You decide.";

export type FileScript = {
  id: string;
  name: string;
  size: string;
  facts: string[];
  correction?: { before: string; after: string };
};

const FILE_SCRIPTS: readonly FileScript[] = [
  {
    id: "volunteer-rota",
    name: "volunteer-rota.pdf",
    size: "48 KB",
    facts: [
      "Last month 38 of your 45 volunteers booked at least one shift.",
      "The same 20 people filled most shifts.",
      "Shifts are 4 hours long.",
      "Each kitchen needs three volunteers per shift.",
    ],
    correction: {
      before: "Last month 38 of your 45 volunteers booked at least one shift.",
      after: "Last month 38 of your 52 volunteers booked at least one shift.",
    },
  },
  {
    id: "sunday-gaps",
    name: "sunday-gaps.pdf",
    size: "6 KB",
    facts: [
      "There were 14 empty Sunday shifts this year.",
      "Most of them were in August.",
      "Most of them were at the harbor kitchen.",
    ],
  },
  {
    id: "kitchen-rules",
    name: "kitchen-rules.pdf",
    size: "31 KB",
    facts: [
      "Volunteers must be 16 or older.",
      "Volunteers finish a hygiene course before their first shift.",
      "Each shift has one shift lead.",
      "Volunteers sign in when they arrive.",
      "Volunteers cancel at least a day ahead.",
    ],
  },
  { id: "kitchen-photo", name: "kitchen-photo.pdf", size: "90 KB", facts: [] },
];

function slug(name: string): string {
  const base = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return base.length > 0 ? base : "file";
}

export function nextFileId(name: string, taken: readonly string[]): string {
  const known = FILE_SCRIPTS.find((item) => item.name === name);
  const base = known?.id ?? slug(name);
  if (!taken.includes(base)) return base;
  let n = 2;
  while (taken.includes(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}

export function scriptForName(name: string): FileScript {
  const found = FILE_SCRIPTS.find((item) => item.name === name);
  if (found) return found;
  return {
    id: "",
    name,
    size: "1 KB",
    facts: [
      "Shifts are listed by kitchen and by day.",
      "Most shifts need three volunteers.",
      "Sunday evening shifts have the most gaps.",
    ],
  };
}

export function fileFacts(file: DiscoveryFile): string[] {
  return file.tookFromIt ? file.tookFromIt.split(/(?<=\.) /) : [];
}

export function correctFacts(file: DiscoveryFile, message: string): string[] {
  const facts = fileFacts(file);
  const { correction } = scriptForName(file.name);
  return correction && facts.includes(correction.before)
    ? facts.map((fact) => (fact === correction.before ? correction.after : fact))
    : [...facts, message];
}

export function replyKind(
  usage: Pick<DiscoveryUsage, "dailyLeft" | "availableMicros" | "holdMicros">,
): DiscoveryUsage["nextReply"] {
  if (usage.dailyLeft > 0) return "free";
  if (usage.availableMicros >= usage.holdMicros) return "paid";
  return "unavailable";
}

export function questionPart(question: BriefQuestion): DiscoveryUIMessage["parts"][number] {
  return {
    type: "data-question",
    data: {
      id: question.id,
      topicId: question.topicId,
      text: question.text,
      reason: question.reason,
      suggestions: question.options,
      suggestedId: question.suggestedId,
      importance: question.importance,
      recommendation: question.recommendation,
      uncertaintyHelp: question.uncertaintyHelp,
    },
  };
}

function option(id: string, label: string): SuggestedAnswer {
  return { id, label, answer: label };
}

const KEY_TOPICS = new Set(["priority", "info", "owner"]);

function topic(input: {
  id: string;
  title: string;
  plannedQuestion: string;
  why: string;
  suggestion: string;
}): BriefTopic {
  return {
    id: input.id,
    title: input.title,
    required: true,
    key: KEY_TOPICS.has(input.id),
    importance: "needed",
    why: input.why,
    suggestion: input.suggestion,
    plannedQuestion: input.plannedQuestion,
    state: { kind: "open" },
  };
}

function asked(
  topicId: string,
  text: string,
  reason: string,
  options: SuggestedAnswer[],
  suggestedId: string,
  recommendation: string,
  uncertaintyHelp: string,
  importance: Importance = "needed",
  askedInRound = 1,
): BriefQuestion {
  return {
    id: topicId,
    topicId,
    text,
    reason,
    options,
    suggestedId,
    importance,
    recommendation,
    uncertaintyHelp,
    askedInRound,
  };
}

const TOPIC_ORDER = ["priority", "booking", "measure", "owner", "info", "rules"] as const;

function questionBank(topic: BriefTopic): {
  text: string;
  options: SuggestedAnswer[];
  suggestedId: string;
  recommendation: string;
  uncertaintyHelp: string;
} {
  const suggestion = topic.suggestion ?? "Something else";
  switch (topic.id) {
    case "priority":
      return {
        text: topic.plannedQuestion,
        options: [option("time", suggestion), option("coverage", "Fewer unfilled shifts"), option("swaps", "Easier shift swaps")],
        suggestedId: "time",
        recommendation: "Suggested: less coordination time. Your intake says scheduling takes four hours each week.",
        uncertaintyHelp: "To find out: ask your coordinators which problem causes the most work.",
      };
    case "booking":
      return {
        text: topic.plannedQuestion,
        options: [option("self", suggestion), option("coordinators", "Coordinators book shifts")],
        suggestedId: "self",
        recommendation: "Suggested: volunteers book themselves, and coordinators handle exceptions.",
        uncertaintyHelp: "To find out: check whether your volunteers can book online.",
      };
    case "measure":
      return {
        text: topic.plannedQuestion,
        options: [option("two", "Two hours a week"), option("one", "One hour a week")],
        suggestedId: "two",
        recommendation: "Suggested: two hours a week, down from four.",
        uncertaintyHelp: "To find out: ask the people who schedule shifts how long last week took.",
      };
    case "owner":
      return {
        text: topic.plannedQuestion,
        options: [option("lead", suggestion), option("coordinators", "Our coordinators")],
        suggestedId: "lead",
        recommendation: "Suggested: your operations lead already handles access.",
        uncertaintyHelp: "To find out: ask who fixes a problem when a coordinator is away.",
      };
    case "info":
      return {
        text: topic.plannedQuestion,
        options: [option("phone", suggestion), option("email", "Name, phone and email")],
        suggestedId: "phone",
        recommendation: "Suggested: name and phone are enough to fill a shift.",
        uncertaintyHelp: "To find out: list the fields your rota uses today.",
      };
    case "rules":
      return {
        text: topic.plannedQuestion,
        options: [option("weekly", suggestion), option("none", "No weekly limit")],
        suggestedId: "weekly",
        recommendation: "Suggested: a weekly shift limit keeps the rota fair.",
        uncertaintyHelp: "To find out: ask how many shifts one volunteer may take.",
      };
    default:
      return {
        text: topic.plannedQuestion,
        options: [option("suggested", suggestion), option("other", "Something else")],
        suggestedId: "suggested",
        recommendation: `Suggested: ${suggestion}.`,
        uncertaintyHelp: "To find out: ask the people who do this work.",
      };
  }
}

export function questionForTopic(topic: BriefTopic, round: number): BriefQuestion {
  const bank = questionBank(topic);
  return asked(
    topic.id,
    bank.text,
    topic.why,
    bank.options,
    bank.suggestedId,
    bank.recommendation,
    bank.uncertaintyHelp,
    topic.importance,
    round,
  );
}

export function nextOpenQuestions(brief: BriefSnapshot, round: number): BriefQuestion[] {
  const booking = brief.topics.find((item) => item.id === "booking");
  const askedTopics = new Set(brief.questions.map((question) => question.topicId));
  const added: BriefQuestion[] = [];
  for (const id of TOPIC_ORDER) {
    if (added.length >= 2) break;
    const topic = brief.topics.find((item) => item.id === id);
    if (!topic || topic.state.kind !== "open" || askedTopics.has(topic.id)) continue;
    if (topic.id === "rules" && booking?.state.kind !== "agreed") continue;
    added.push(questionForTopic(topic, round));
  }
  return added;
}

function kilobytes(size: string): number {
  const match = /^(\d+) KB$/.exec(size);
  return match ? Number(match[1]) * 1024 : 0;
}

function openingText(discoveryCount: number): string {
  const paragraphs = [THANKS];
  if (discoveryCount < 3) paragraphs.push(FILE_REQUEST);
  paragraphs.push(QUESTIONS_INTRO);
  return paragraphs.join("\n\n");
}

function discoveryFiles(): DiscoveryFile[] {
  return GIVEN["first-reply-three-files"].files.map((name) => {
    const script = FILE_SCRIPTS.find((item) => item.name === name);
    if (!script) throw new Error(`missing file script ${name}`);
    return {
      id: script.id,
      name: script.name,
      sizeBytes: kilobytes(script.size),
      status: { kind: "ready", facts: script.facts.length },
      tookFromIt: script.facts.join(" "),
    };
  });
}

function usage(): DiscoveryUsage {
  const value: DiscoveryUsage = {
    dailyLeft: 10,
    dailyGrant: 10,
    availableMicros: 5_000_000,
    reservedMicros: 0,
    allocationMicros: 10_000_000,
    settledMicros: 0,
    holdMicros: 250_000,
    spentTodayMicros: 0,
    nextResetAt: "2026-09-30T00:00:00.000Z",
    nextReply: "free",
  };
  value.nextReply = replyKind(value);
  return value;
}

function brief(): BriefSnapshot {
  const priorityOptions = [option("time", GIVEN["first-reply"].suggested), option("coverage", "Fewer unfilled shifts"), option("swaps", "Easier shift swaps")];
  const bookingOptions = [option("self", "Volunteers book themselves"), option("coordinators", "Coordinators book shifts")];
  const topics: BriefTopic[] = [
    topic({
      id: "priority",
      title: "Main priority",
      plannedQuestion: GIVEN["first-reply"].questions.priority,
      why: "A clear priority keeps the first version small and useful.",
      suggestion: GIVEN["first-reply"].suggested,
    }),
    topic({
      id: "booking",
      title: "Who books shifts",
      plannedQuestion: GIVEN["first-reply"].questions.booking,
      why: "This decides who needs access and which rules we ask about next.",
      suggestion: "Volunteers book themselves",
    }),
    topic({
      id: "measure",
      title: "Success measure",
      plannedQuestion: "What weekly scheduling time would count as success?",
      why: "You can use this target to check whether the first version helps.",
      suggestion: "Two hours a week, down from four",
    }),
    topic({
      id: "owner",
      title: "Maintenance owner",
      plannedQuestion: "Who will look after the tool?",
      why: "Someone must manage access and small changes after handoff.",
      suggestion: "Our operations lead",
    }),
    topic({
      id: "info",
      title: "Information handled",
      plannedQuestion: "What volunteer information will the tool keep?",
      why: "Less personal information means less risk and simpler rules.",
      suggestion: "Name and phone only",
    }),
    topic({
      id: "rules",
      title: "Booking rules",
      plannedQuestion: "Which booking rules should the tool enforce?",
      why: "Rules such as a weekly shift limit keep the rota fair, whoever books the shifts.",
      suggestion: "Weekly shift limit",
    }),
  ];
  const questions: BriefQuestion[] = [
    asked(
      "priority",
      GIVEN["first-reply"].questions.priority,
      "A clear priority keeps the first version small and useful.",
      priorityOptions,
      "time",
      "Suggested: less coordination time. Your intake says scheduling takes four hours each week.",
      "To find out: ask your coordinators which problem causes the most work.",
    ),
    asked(
      "booking",
      GIVEN["first-reply"].questions.booking,
      "This decides who needs access and which rules we ask about next.",
      bookingOptions,
      "self",
      "Suggested: volunteers book themselves, and coordinators handle exceptions.",
      "To find out: check whether your volunteers can book online.",
    ),
  ];
  return {
    revision: 1,
    need: { text: NEED, source: { kind: "intake" } },
    usersToday: null,
    successMeasure: null,
    topics,
    questions,
    dataTier: null,
    fit: null,
    causeLabels: [],
  };
}

function message(id: string, role: "user" | "assistant", text: string, extra: DiscoveryUIMessage["parts"] = []): DiscoveryUIMessage {
  return { id, role, parts: [{ type: "text", text }, ...extra] };
}

function filed(id: string, title: string): DiscoveryUIMessage["parts"][number] {
  return { type: "data-filed", data: { topics: [{ id, title }] } };
}

const NO_CHARGE: DiscoveryUIMessage["parts"][number] = { type: "data-charge", data: { kind: "none" } };
const FREE_CHARGE: DiscoveryUIMessage["parts"][number] = { type: "data-charge", data: { kind: "free" } };

function midUsage(paid: boolean): DiscoveryUsage {
  const value: DiscoveryUsage = paid
    ? {
        dailyLeft: 0,
        dailyGrant: 10,
        availableMicros: 1_600_000,
        reservedMicros: 0,
        allocationMicros: 10_000_000,
        settledMicros: 8_400_000,
        holdMicros: 250_000,
        spentTodayMicros: 0,
        nextResetAt: null,
        nextReply: "paid",
      }
    : {
        dailyLeft: 3,
        dailyGrant: 10,
        availableMicros: 10_000_000,
        reservedMicros: 0,
        allocationMicros: 10_000_000,
        settledMicros: 0,
        holdMicros: 250_000,
        spentTodayMicros: 0,
        nextResetAt: "2026-09-30T00:00:00.000Z",
        nextReply: "free",
      };
  value.nextReply = replyKind(value);
  return value;
}

function midState(paid: boolean): DiscoveryState {
  const given = GIVEN["mid-interview"];
  const priority = given.agreed[0];
  const booking = given.agreed[1];
  const measure = given.notSure;
  const owner = given.open[0];
  const info = given.open[1];
  const rules = given.next;
  const measureHelp = "To find out: ask the people who schedule shifts how long last week took.";
  const topics: BriefTopic[] = [
    {
      id: "priority",
      title: priority.title,
      required: true,
      key: true,
      importance: "needed",
      why: "A clear priority keeps the first version small and useful.",
      suggestion: priority.answer,
      plannedQuestion: priority.question,
      state: {
        kind: "agreed",
        answer: priority.answer,
        source: { kind: "chat", round: 2 },
        answerMessageId: "u-priority",
      },
    },
    {
      id: "booking",
      title: booking.title,
      required: true,
      key: false,
      importance: "needed",
      why: "This decides who needs access and which rules we ask about next.",
      suggestion: booking.answer,
      plannedQuestion: booking.question,
      state: {
        kind: "agreed",
        answer: booking.answer,
        source: { kind: "chat", round: 3 },
        answerMessageId: "u-booking",
      },
    },
    {
      id: "measure",
      title: measure.title,
      required: true,
      key: false,
      importance: "suggested",
      why: "You can use this target to check whether the first version helps.",
      suggestion: "Two hours a week, down from four",
      plannedQuestion: measure.question,
      state: { kind: "not-sure", questionId: "measure", help: measureHelp },
    },
    {
      id: "owner",
      title: owner.title,
      required: true,
      key: true,
      importance: "needed",
      why: "Someone must manage access and small changes after handoff.",
      suggestion: owner.suggested,
      plannedQuestion: owner.question,
      state: { kind: "open" },
    },
    {
      id: "info",
      title: info.title,
      required: true,
      key: true,
      importance: "later",
      why: "Less personal information means less risk and simpler rules.",
      suggestion: info.suggested,
      plannedQuestion: info.question,
      state: { kind: "open" },
    },
    {
      id: "rules",
      title: rules.title,
      required: true,
      key: false,
      importance: "later",
      why: "The tool needs limits once volunteers book themselves.",
      suggestion: "Weekly shift limit",
      plannedQuestion: rules.question,
      state: { kind: "open" },
    },
  ];
  const questions: BriefQuestion[] = [
    asked(
      "priority",
      priority.question,
      "A clear priority keeps the first version small and useful.",
      [option("time", priority.answer), option("coverage", "Fewer unfilled shifts"), option("swaps", "Easier shift swaps")],
      "time",
      "Suggested: less coordination time. Your intake says scheduling takes four hours each week.",
      "To find out: ask your coordinators which problem causes the most work.",
      "needed",
      1,
    ),
    asked(
      "booking",
      booking.question,
      "This decides who needs access and which rules we ask about next.",
      [option("self", booking.answer), option("coordinators", "Coordinators book shifts")],
      "self",
      "Suggested: volunteers book themselves, and coordinators handle exceptions.",
      "To find out: check whether your volunteers can book online.",
      "needed",
      2,
    ),
    asked(
      "measure",
      measure.question,
      "You can use this target to check whether the first version helps.",
      [option("two", "Two hours a week"), option("one", "One hour a week")],
      "two",
      "Suggested: two hours a week, down from four.",
      measureHelp,
      "suggested",
      3,
    ),
    asked(
      "owner",
      owner.question,
      "Someone must manage access and small changes after handoff.",
      [option("lead", owner.suggested), option("coordinators", owner.other)],
      "lead",
      "Suggested: your operations lead already handles access.",
      "To find out: ask who fixes a problem when a coordinator is away.",
      "needed",
      4,
    ),
    asked(
      "info",
      info.question,
      "Less personal information means less risk and simpler rules.",
      [option("phone", info.suggested), option("email", info.other)],
      "phone",
      "Suggested: name and phone are enough to fill a shift.",
      "To find out: list the fields your rota uses today.",
      "later",
      4,
    ),
  ];
  const snapshot: BriefSnapshot = {
    revision: 4,
    need: { text: NEED, source: { kind: "intake" } },
    usersToday: null,
    successMeasure: null,
    topics,
    questions,
    dataTier: null,
    fit: null,
    causeLabels: [],
  };
  return {
    project: { title: "Volunteer scheduling", organizationName: "Harbor Community Kitchen", funded: false },
    transcript: [
      message("intake", "user", `${TEXT.source.intake}\n\n${NEED}`),
      message("a1", "assistant", THANKS, [NO_CHARGE]),
      message("u-priority", "user", priority.answer),
      message("a2", "assistant", "I saved your first decision in the brief.", [filed("priority", priority.title), FREE_CHARGE]),
      message("u-booking", "user", booking.answer),
      message("a3", "assistant", "I saved who books the shifts in the brief.", [filed("booking", booking.title), FREE_CHARGE]),
      message("u-measure", "user", "I'm not sure"),
      message(
        "a4",
        "assistant",
        "I kept the success measure open in your brief. Below are three questions: the success measure, in case you want to answer it now, and two new ones. Answer any of them when you are ready.",
        [NO_CHARGE, ...questions.filter((question) => ["measure", "owner", "info"].includes(question.id)).map(questionPart)],
      ),
    ],
    brief: snapshot,
    files: [],
    sampleDataAgreementNeeded: false,
    usage: midUsage(paid),
    confirmation: null,
  };
}

function tookFile(name: string, facts: readonly string[]): DiscoveryFile {
  const script = scriptForName(name);
  return {
    id: script.id,
    name,
    sizeBytes: kilobytes(script.size),
    status: { kind: "ready", facts: facts.length },
    tookFromIt: facts.join(" "),
  };
}

export function reportId(fileId: string): string {
  return `file-report:${fileId}`;
}

function withReportedFiles(state: DiscoveryState, names: readonly string[]): DiscoveryState {
  const scripts = names.map(scriptForName);
  return {
    ...state,
    files: scripts.map((script) => tookFile(script.name, script.facts)),
    transcript: [
      ...state.transcript,
      ...scripts.map((script): DiscoveryUIMessage => ({
        id: reportId(script.id),
        role: "assistant",
        parts: [{ type: "data-file-report", data: { fileId: script.id, fileName: script.name, facts: [...script.facts] } }],
      })),
    ],
  };
}

function finishOpenState(tier: 0 | 1 | 2): DiscoveryState {
  const given = GIVEN["finish-open"];
  const priority = given.agreed[0];
  const booking = given.agreed[1];
  const owner = given.agreed[2];
  const info = given.agreed[3];
  const rules = given.open[0];
  const measure = given.open[1];
  const measureHelp = "To find out: ask the people who schedule shifts how long last week took.";
  const topics: BriefTopic[] = [
    {
      id: "priority",
      title: priority.title,
      required: true,
      key: true,
      importance: "needed",
      why: "A clear priority keeps the first version small and useful.",
      suggestion: priority.answer,
      plannedQuestion: "What should improve first?",
      state: { kind: "agreed", answer: priority.answer, source: { kind: "chat", round: 2 }, answerMessageId: "u-priority" },
    },
    {
      id: "booking",
      title: booking.title,
      required: true,
      key: false,
      importance: "needed",
      why: "This decides who needs access and which rules we ask about next.",
      suggestion: booking.answer,
      plannedQuestion: "Who should book volunteers into shifts?",
      state: { kind: "agreed", answer: booking.answer, source: { kind: "chat", round: 3 }, answerMessageId: "u-booking" },
    },
    {
      id: "measure",
      title: measure.title,
      required: true,
      key: false,
      importance: "suggested",
      why: measure.why,
      suggestion: measure.suggested,
      plannedQuestion: measure.question,
      state: { kind: "not-sure", questionId: "measure", help: measureHelp },
    },
    {
      id: "owner",
      title: owner.title,
      required: true,
      key: true,
      importance: "needed",
      why: "Someone must manage access and small changes after handoff.",
      suggestion: owner.answer,
      plannedQuestion: "Who will look after the tool?",
      state: { kind: "agreed", answer: owner.answer, source: { kind: "chat", round: 4 }, answerMessageId: "u-owner" },
    },
    {
      id: "info",
      title: info.title,
      required: true,
      key: true,
      importance: "needed",
      why: "Less personal information means less risk and simpler rules.",
      suggestion: info.answer,
      plannedQuestion: "What volunteer information will the tool keep?",
      state: { kind: "agreed", answer: info.answer, source: { kind: "chat", round: 5 }, answerMessageId: "u-info" },
    },
    {
      id: "rules",
      title: rules.title,
      required: true,
      key: false,
      importance: "needed",
      why: rules.why,
      suggestion: rules.suggested,
      plannedQuestion: rules.question,
      state: { kind: "open" },
    },
  ];
  const questions: BriefQuestion[] = [
    asked(
      "priority",
      "What should improve first?",
      "A clear priority keeps the first version small and useful.",
      [option("time", priority.answer), option("coverage", "Fewer unfilled shifts"), option("swaps", "Easier shift swaps")],
      "time",
      "Suggested: less coordination time. Your intake says scheduling takes four hours each week.",
      "To find out: ask your coordinators which problem causes the most work.",
      "needed",
      1,
    ),
    asked(
      "booking",
      "Who should book volunteers into shifts?",
      "This decides who needs access and which rules we ask about next.",
      [option("self", booking.answer), option("coordinators", "Coordinators book shifts")],
      "self",
      "Suggested: volunteers book themselves, and coordinators handle exceptions.",
      "To find out: check whether your volunteers can book online.",
      "needed",
      2,
    ),
    asked(
      "measure",
      measure.question,
      measure.why,
      [option("two", "Two hours a week"), option("one", "One hour a week")],
      "two",
      "Suggested: two hours a week, down from four.",
      measureHelp,
      "suggested",
      3,
    ),
    asked(
      "owner",
      "Who will look after the tool?",
      "Someone must manage access and small changes after handoff.",
      [option("lead", owner.answer), option("coordinators", "Our coordinators")],
      "lead",
      "Suggested: your operations lead already handles access.",
      "To find out: ask who fixes a problem when a coordinator is away.",
      "needed",
      4,
    ),
    asked(
      "info",
      "What volunteer information will the tool keep?",
      "Less personal information means less risk and simpler rules.",
      [option("phone", info.answer), option("email", "Name, phone and email")],
      "phone",
      "Suggested: name and phone are enough to fill a shift.",
      "To find out: list the fields your rota uses today.",
      "needed",
      5,
    ),
    asked(
      "rules",
      rules.question,
      rules.why,
      [option("weekly", rules.suggested), option("none", "No limit")],
      "weekly",
      "Suggested: a weekly shift limit keeps the rota fair.",
      "To find out: ask your coordinators how often one volunteer takes many shifts.",
      "needed",
      5,
    ),
  ];
  return {
    project: { title: "Volunteer scheduling", organizationName: "Harbor Community Kitchen", funded: false },
    transcript: [
      message("intake", "user", `${TEXT.source.intake}\n\n${given.need}`),
      message("a4", "assistant", "Two questions are still open. Answer either one when you are ready.", [
        FREE_CHARGE,
        ...questions.filter((question) => question.id === "measure" || question.id === "rules").map(questionPart),
      ]),
    ],
    brief: {
      revision: given.revision,
      need: { text: given.need, source: { kind: "intake" } },
      usersToday: { text: given.users, source: { kind: "intake" } },
      successMeasure: null,
      topics,
      questions,
      dataTier:
        tier === 0
          ? null
          : {
              tier,
              reason: tier === 2 ? "The tool keeps health information." : "The tool keeps contact details.",
            },
      fit: null,
      causeLabels: [given.label],
    },
    files: given.files.map((file) => tookFile(file.name, file.facts)),
    sampleDataAgreementNeeded: tier === 2,
    usage: midUsage(false),
    confirmation: null,
  };
}

function confirmedState(scenario: "confirmed-tier-2" | "confirmed-tier-1"): DiscoveryState {
  const given = GIVEN[scenario];
  const info = given.open[0];
  const rules = given.open[1];
  const topics: BriefTopic[] = [
    ...given.agreed.map((item, index) => ({
      id: index === 0 ? "priority" : index === 1 ? "booking" : "owner",
      title: item.title,
      required: true,
      key: index !== 1,
      importance: "needed" as const,
      why: "This answer is already in the brief.",
      suggestion: item.answer,
      plannedQuestion: item.title,
      state: {
        kind: "agreed" as const,
        answer: item.answer,
        source: { kind: "chat" as const, round: item.round },
        answerMessageId: null,
      },
    })),
    {
      id: "info",
      title: info.title,
      required: true,
      key: true,
      importance: info.importance,
      why: info.why,
      suggestion: null,
      plannedQuestion: "What volunteer information will the tool keep?",
      state: { kind: "open" },
    },
    {
      id: "rules",
      title: rules.title,
      required: true,
      key: false,
      importance: rules.importance,
      why: rules.why,
      suggestion: null,
      plannedQuestion: "Which booking rules should the tool enforce?",
      state: { kind: "open" },
    },
  ];
  return {
    project: { title: "Volunteer scheduling", organizationName: "Harbor Community Kitchen", funded: false },
    transcript: [message("intake", "user", `${TEXT.source.intake}\n\n${given.need}`)],
    brief: {
      revision: given.revision,
      need: { text: given.need, source: { kind: "intake" } },
      usersToday: { text: given.users, source: { kind: "intake" } },
      successMeasure: { text: given.success, source: { kind: "chat", round: given.successRound } },
      topics,
      questions: [
        asked(
          "info",
          "What volunteer information will the tool keep?",
          info.why,
          [option("phone", "Name and phone only"), option("email", "Name, phone and email")],
          "phone",
          "Suggested: name and phone are enough to fill a shift.",
          "To find out: list the fields your rota uses today.",
          info.importance,
          4,
        ),
      ],
        dataTier: { tier: given.tier, reason: "The tool keeps contact details." },
      fit: { verdict: "fits", reason: "A staff member can keep this tool going by chat." },
      causeLabels: [...given.labels],
    },
    files: given.files.map((file) => tookFile(file.name, file.facts)),
    sampleDataAgreementNeeded: given.tier === 2,
    usage: midUsage(false),
    confirmation: {
      revision: given.revision,
      approver: SAMPLE_ACCOUNT.name,
      at: "2026-09-29T12:00:00.000Z",
      acceptedGaps: [
        { topicId: "info", title: info.title, importance: info.importance, reason: info.why },
        { topicId: "rules", title: rules.title, importance: rules.importance, reason: rules.why },
      ],
    },
  };
}

export function planStartedState(): DiscoveryState {
  return { ...confirmedState("confirmed-tier-1"), transcript: midState(false).transcript, frozen: { laterChanges: true, planReady: true } };
}

function planStartingState(): DiscoveryState {
  const state = confirmedState("confirmed-tier-1");
  return { ...state, brief: { ...state.brief, revision: state.brief.revision + 1 }, confirmation: null };
}

function dailyEmptyState(): DiscoveryState {
  const state = midState(false);
  const usage: DiscoveryUsage = {
    dailyLeft: 0,
    dailyGrant: 10,
    availableMicros: 0,
    reservedMicros: 0,
    allocationMicros: 10_000_000,
    settledMicros: 0,
    holdMicros: 250_000,
    spentTodayMicros: 0,
    nextResetAt: "2026-09-30T00:00:00.000Z",
    nextReply: "unavailable",
  };
  usage.nextReply = replyKind(usage);
  return { ...state, usage };
}

export function seedState(scenario: ScreenScenario): DiscoveryState {
  if (scenario === "finish-open") return finishOpenState(1);
  if (scenario === "finish-tier-0") return finishOpenState(0);
  if (scenario === "finish-tier-2") return finishOpenState(2);
  if (scenario === "confirmed-tier-2" || scenario === "confirmed-tier-1") return confirmedState(scenario);
  if (scenario === "confirmed-unvetted") return confirmedState("confirmed-tier-1");
  if (scenario === "plan-started") return planStartedState();
  if (scenario === "plan-starting") return planStartingState();
  if (scenario === "daily-empty") return dailyEmptyState();
  if (scenario === "ai-unusable-reply") return withReportedFiles(midState(false), GIVEN[scenario].files);
  if (scenario === "mid-interview" || scenario === "ai-down-reply" || scenario === "reply-cut" || scenario === "mid-interview-paid") return midState(scenario === "mid-interview-paid");
  const snapshot = brief();
  const three =
    scenario === "first-reply-three-files" ||
    scenario === "three-files-unfunded" ||
    scenario === "three-files-funded";
  const files = three ? discoveryFiles() : [];
  const discoveryCount = files.length;
  const opening: DiscoveryUIMessage = {
    id: "opening",
    role: "assistant",
    parts: [
      { type: "text", text: openingText(discoveryCount) },
      ...snapshot.questions.map(questionPart),
      NO_CHARGE,
    ],
  };
  const intake: DiscoveryUIMessage = {
    id: "intake",
    role: "user",
    parts: [{ type: "text", text: `${TEXT.source.intake}\n\n${NEED}` }],
  };
  return {
    project: {
      title: "Volunteer scheduling",
      organizationName: "Harbor Community Kitchen",
      funded: scenario === "three-files-funded",
    },
    transcript: [intake, opening],
    brief: snapshot,
    files,
    sampleDataAgreementNeeded: false,
    usage: usage(),
    confirmation: null,
  };
}
