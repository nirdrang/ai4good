import type { ModelMessage } from "ai";
import { tool } from "ai";
import { z } from "zod";
import { ask, fileTools } from "./agent.ts";
import type { Files } from "./assemble.ts";
import { type Phone } from "./phone.ts";

const show = (files: Files, wanted: (path: string) => boolean) =>
  Object.entries(files)
    .filter(([path]) => wanted(path))
    .map(([path, text]) => `<file path="${path}">\n${text}\n</file>`)
    .join("\n\n");

const RULES = `You draw app screens for ai4good. A small charity asked for an app, its PRD is closed, and people now review the screens before anyone builds the app.

The screens are React files in screens/, drawn as grey wireframe boxes with sample data.
- Use only the parts in screens/kit.tsx. No className, no style, no other HTML elements, no colours, no network, no browser storage.
- Import only "react", "./kit" and your own files in screens/. Write imports without a file extension.
- screens/flow.json is { "start": id, "screens": [{ "id", "title", "covers" }] }. Each id has screens/<id>.tsx with a default export that takes no props. "covers" lists the ids of the acceptance criteria the screen shows, such as "S2.1".
- Put sample data in screens/data.ts. Use real-looking names, dates and times that follow the PRD. Today is Monday 4 January 2027.
- State that two screens share goes through useShared, so a change on one screen shows on the other.
- Move between screens with useNav().go("id", { key: "text" }). The Screen part already draws Back.
- "el" names a part for people who point at it. Keep every existing "el" when you change a screen. In a list, add the item's id to it.
- Write labels in plain words for a volunteer who may be over 65. Never show PRD words or criterion ids on a screen.
- Read the PRD rules closely. A button must do what it says.`;

const base = (files: Files): ModelMessage[] => [
  {
    role: "user",
    content: `${show(files, (path) => path.startsWith("prd/") || path === "screens/kit.tsx")}`,
  },
];
const drawn = (files: Files) =>
  show(files, (path) => path.startsWith("screens/") && path !== "screens/kit.tsx");

async function draw(files: Files, request: string) {
  const state = { finished: false, rejected: [] as string[] };
  const work = await ask({
    system: `${RULES}\n\nWrite every file that changes in one go, then call finish in the same reply.`,
    messages: [...base(files), { role: "user", content: request }],
    tools: fileTools(files, state),
    steps: 8,
    done: () => state.finished,
  });
  return { ...work, finished: state.finished, rejected: state.rejected };
}

export const firstDraft = (files: Files) =>
  draw(
    files,
    `Draw two linked screens for a volunteer:
1. "shift-calendar": the calendar of the next two weeks (stories S2 and S3). It is the start screen.
2. "shift-details": one shift, opened by tapping it in the calendar, where the volunteer claims it or asks to swap it (stories S3 and S4).`,
  );

export const VOLUNTEER_REQUEST =
  "Add a filter to the calendar with three choices: All days, Saturdays, and Only my shifts. When nothing matches, say so in plain words.";
export const revise = (files: Files) =>
  draw(
    files,
    `${drawn(files)}\n\nThe volunteer who runs this project asks: "${VOLUNTEER_REQUEST}" Make this change and nothing else.`,
  );

export const applySuggestion = (files: Files, change: string) =>
  draw(
    files,
    `${drawn(files)}\n\nA test user had a problem. Draw this fix as a proposal: "${change}" Make this change and nothing else.`,
  );

const REQUEST = z.object({
  text: z
    .string()
    .describe(
      "The request to the developer, in the words the charity would use. One to three sentences.",
    ),
  criterion: z
    .string()
    .nullable()
    .describe("The id of the acceptance criterion it touches, or null."),
  newScope: z
    .boolean()
    .describe("True when it adds a feature or changes a criterion of the closed PRD."),
});
export type NgoRequest = z.infer<typeof REQUEST>;

export const NGO_WORDS =
  "Our older volunteers often turn up on the wrong day. Before they press the button, can it say the full date in big letters, like Saturday 9 January, and also where to come?";

export async function ngoRequest(files: Files, pointedAt: string, withDrawing: boolean) {
  const state = { finished: false, rejected: [] as string[] };
  let request: NgoRequest | null = null;
  const record = tool({
    description: "Write the request the charity will send to the developer.",
    inputSchema: REQUEST,
    execute: (input) => {
      request = input;
      return "Recorded.";
    },
  });
  const work = await ask({
    system: `${RULES}\n\nMaya, the charity's coordinator, looks at a screen and says what she wants. You never change the screen yourself. Write her request with record_request.${
      withDrawing
        ? " Also draw it as a proposal: write every file that changes in the same reply, then call finish. The current screen stays as it is until the developer accepts the drawing."
        : ""
    }`,
    messages: [
      ...base(files),
      {
        role: "user",
        content: `${drawn(files)}\n\nMaya is on the screen "shift-details" and points at the part "${pointedAt}". She says: "${NGO_WORDS}"`,
      },
    ],
    tools: withDrawing
      ? { record_request: record, ...fileTools(files, state) }
      : { record_request: record },
    steps: withDrawing ? 8 : 1,
    done: () => state.finished && request !== null,
  });
  return {
    ...work,
    finished: request !== null && (state.finished || !withDrawing),
    rejected: state.rejected,
    request: request as NgoRequest | null,
  };
}

export const PERSONAS = [
  {
    id: "older-volunteer",
    who: "Ruth, 71, a volunteer who uses only a phone, reads slowly and worries about pressing the wrong thing",
    job: "Take a Saturday morning shift, then make sure you really have it.",
  },
  {
    id: "shift-lead",
    who: "Daniel, 34, a shift lead who is in a hurry and works at the kitchen every Saturday",
    job: "Find a shift you already have and ask to swap it.",
  },
  {
    id: "first-timer",
    who: "Noa, 17, who joined yesterday, has never been to the kitchen and does not know its words",
    job: "Find out which evening shifts still need people and take one next week.",
  },
];

const seen = z.object({ outline: z.string(), image: z.string() });

export async function personaWalk(phone: Phone, persona: (typeof PERSONAS)[number]) {
  const problems: { screen: string; el: string; problem: string; fix: string }[] = [];
  let outcome: { didTheJob: boolean; summary: string } | null = null;
  const look = {
    outputSchema: seen,
    toModelOutput: ({ output }: { output: z.infer<typeof seen> }) => ({
      type: "content" as const,
      value: [
        { type: "text" as const, text: output.outline },
        {
          type: "file" as const,
          mediaType: "image/png",
          data: { type: "data" as const, data: output.image },
        },
      ],
    }),
  };
  const first = await phone.look();
  const work = await ask({
    system: `You are ${persona.who}. You try a grey sketch of an app on your phone. The boxes are grey on purpose, so do not comment on looks. Today is Monday 4 January 2027.
Do the job by tapping, one tap for each reply. Call report_problem when something confuses you, stops you or could make you do the wrong thing. Report only what you met on the screen, at most three problems. Then call done.`,
    messages: [
      {
        role: "user",
        content: [
          { type: "text", text: `Your job: ${persona.job}\n\n${first.outline}` },
          { type: "file", mediaType: "image/png", data: first.image },
        ],
      },
    ],
    tools: {
      tap: tool({
        description: "Tap one part by its handle.",
        inputSchema: z.object({ el: z.string() }),
        execute: ({ el }) => phone.tap(el),
        ...look,
      }),
      report_problem: tool({
        description: "Report one problem and the smallest change to the screen that would fix it.",
        inputSchema: z.object({
          screen: z.string(),
          el: z.string(),
          problem: z.string(),
          fix: z.string(),
        }),
        execute: (input) => (problems.push(input), "Noted."),
      }),
      done: tool({
        description: "End the visit.",
        inputSchema: z.object({ didTheJob: z.boolean(), summary: z.string() }),
        execute: (input) => ((outcome = input), "Ended."),
      }),
    },
    steps: 15,
    done: () => outcome !== null,
  });
  return { ...work, problems, outcome: outcome as { didTheJob: boolean; summary: string } | null };
}

const SUGGESTION = z.object({
  title: z.string(),
  personas: z.array(z.string()),
  change: z.string().describe("The one change to draw, in plain words."),
  askCharity: z
    .boolean()
    .describe("True when it changes an acceptance criterion, money, consent or privacy."),
});
export type Suggestion = z.infer<typeof SUGGESTION>;

export async function mergeProblems(
  files: Files,
  reports: { persona: string; problems: unknown[] }[],
) {
  let suggestions: Suggestion[] | null = null;
  const work = await ask({
    system:
      "Test users tried a sketch of an app. Join problems that are the same, and drop those the closed PRD already settles. Order the rest by how many people met them. Give at most three.",
    messages: [
      ...base(files),
      { role: "user", content: `${drawn(files)}\n\n${JSON.stringify(reports)}` },
    ],
    tools: {
      suggest: tool({
        description: "Give the list.",
        inputSchema: z.object({ suggestions: z.array(SUGGESTION).max(3) }),
        execute: (input) => ((suggestions = input.suggestions), "Recorded."),
      }),
    },
    steps: 1,
  });
  return { ...work, suggestions: suggestions as Suggestion[] | null };
}
