import type { DraftText, Urgency } from "./port";

export const TITLE_MAX = 80;
export const DESCRIPTION_MAX = 2000;

export const URGENCIES: readonly {
  key: Urgency;
  label: string;
  sub: string;
  chip: string;
}[] = [
  { key: "urgent", label: "Urgent", sub: "Needed within a month.", chip: "Urgent: within a month" },
  {
    key: "soon",
    label: "Soon",
    sub: "Needed in one to three months.",
    chip: "Soon: in 1 to 3 months",
  },
  { key: "flexible", label: "No fixed date", sub: "Whenever it is ready.", chip: "No fixed date" },
];

export function urgencyChip(urgency: Urgency): string {
  return URGENCIES.find((item) => item.key === urgency)?.chip ?? "";
}

const graphemes = new Intl.Segmenter("en", { granularity: "grapheme" });

export function textLength(text: string): number {
  let count = 0;
  for (const _ of graphemes.segment(text)) count += 1;
  return count;
}

export function formatCount(count: number): string {
  return count.toLocaleString("en-US");
}

export function isBlank(draft: DraftText): boolean {
  return !draft.title.trim() && !draft.description.trim();
}

export type FormProblems = { title?: string; description?: string; urgency?: string };

export function formProblems(draft: DraftText): FormProblems {
  const problems: FormProblems = {};
  const titleLength = textLength(draft.title);
  const descriptionLength = textLength(draft.description);
  if (!draft.title.trim()) problems.title = "Add a project title.";
  else if (titleLength > TITLE_MAX)
    problems.title = `Shorten the title to 80 characters or fewer. It has ${titleLength}.`;
  if (!draft.description.trim()) problems.description = "Describe the problem.";
  else if (descriptionLength > DESCRIPTION_MAX)
    problems.description = `Shorten the description to 2,000 characters or fewer. It has ${formatCount(descriptionLength)}.`;
  if (!draft.urgency) problems.urgency = "Choose how urgent it is.";
  return problems;
}

export function hasProblems(problems: FormProblems): boolean {
  return Boolean(problems.title || problems.description || problems.urgency);
}

export function errorSummary(problems: FormProblems, before = "Before the preview"): string {
  const missing = [problems.title, problems.description, problems.urgency].filter(Boolean);
  return `${before}: ${missing.join(" ")}`;
}

export type ContactKind = "an email address" | "a phone number" | "a street address";
export type FieldCheck = { contacts: ContactKind[]; name: string; health: string };

const ADDRESS_WORD =
  "(?:(?!(?:the|a|an|on|in|of|at|to|and|for|our|their|my|your|per|with|by|from|near)\\b)[\\p{L}'’.-]+\\s+)";

function addressPatterns(global: boolean): RegExp[] {
  const flag = global ? "g" : "";
  return [
    new RegExp(
      `\\b\\d{1,5}[a-z]?\\s+${ADDRESS_WORD}{1,4}(street|road|rd|avenue|ave|lane|ln|boulevard|blvd|crescent|terrace|gardens|mews|parade|grove|court)\\b`,
      `${flag}iu`,
    ),
    new RegExp(
      "\\b\\d{1,5}[A-Za-z]?\\s+(\\p{Lu}[\\p{L}'’.-]*\\s+){1,4}(Way|Court|Ct|Place|Pl|Close|Green|Row|Walk|Hill|Rise|Drive|Dr|St|Square|Sq)\\b",
      `${flag}u`,
    ),
  ];
}

const DATES_AND_TIMES: readonly RegExp[] = [
  /(?<!\d|\d[.-])(19|20)\d{2}\s*[-\u2013]\s*(19|20)\d{2}(?!\d|[.-]\d)/g,
  /(?<!\d|\d[.-])(19|20)\d{2}[-.]\d{1,2}[-.]\d{1,2}(?!\d|[.-]\d)/g,
  /(?<!\d|\d[.-])\d{1,2}[./-]\d{1,2}[./-](19|20)\d{2}(?!\d|[.-]\d)/g,
  /(?<!\d|\d[.:])\d{1,2}[.:]\d{2}(?!\d|[.:]\d)/g,
];

const YEARS_AND_REGISTER_NUMBERS: readonly RegExp[] = [
  /(?<!\d|\d[.,-])(19|20)\d{2}(?!\d|[.,-]\d)/g,
  /(?<!\d|\d[.,-])\d{7,9}(?!\d|[.,-]\d)/g,
];

function maskRanges(text: string): string {
  return text.replace(
    /(?<!\d|\d[.,])(\d[\d,]*)\s*[-\u2013]\s*(\d[\d,]*)(?!\d|[.,]\d)/g,
    (range, from, to) => {
      const low = Number(from.replace(/,/g, ""));
      const high = Number(to.replace(/,/g, ""));
      const round = low % 10 === 0 || high % 10 === 0;
      return !from.startsWith("0") && low < high && round ? " " : range;
    },
  );
}

function hasPhone(text: string): boolean {
  let rest = text.replace(/[\u2010-\u2015\u2212]/g, "-").replace(/[\u00a0\u2007\u202f]/g, " ");
  for (const pattern of DATES_AND_TIMES) rest = rest.replace(pattern, " ");
  rest = maskRanges(rest);
  for (const pattern of YEARS_AND_REGISTER_NUMBERS) rest = rest.replace(pattern, " ");
  const runs = rest.match(/\+?\(?\d[\d\s().-]{5,}\d/g) ?? [];
  return runs.some((run) => run.replace(/\D/g, "").length >= 7);
}

function contactsIn(text: string): ContactKind[] {
  const kinds: ContactKind[] = [];
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text)) kinds.push("an email address");
  if (hasPhone(text)) kinds.push("a phone number");
  if (addressPatterns(false).some((pattern) => pattern.test(text))) kinds.push("a street address");
  return kinds;
}

function healthIn(text: string): string {
  const match = text.match(
    /\b(epilepsy|epileptic|seizures?|diabetes|diabetic|cancer|leukaemia|leukemia|HIV|autism|autistic|dementia|Alzheimer'?s|pregnant|pregnancy|diagnos[a-z]*|depression|schizophrenia|bipolar|dialysis|chemotherapy|ADHD|tuberculosis|hepatitis|asthma)\b/i,
  );
  return match ? match[0] : "";
}

const NOT_A_NAME =
  /^(The|This|That|These|Every|Each|Our|We|Some|Most|Last|Next|On|In|At|For|When|If|Then|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Google|Microsoft|Excel|Sheets|Word|Facebook|Harbor|Community|Kitchen|Food|Bank|Pantry|Eastside|Northside|High|Street|Road|Avenue|Lane|Animal|Shelter|Centre|Center|Church|School|Club|Trust|Foundation|Society|Charity|Council|House|Hall|Library|Hospital|Clinic|Group|Project|Garden|Park|Market|Youth|Legal|Aid|Refugee|Women|Men|Family|Families|Reading|City|Town|North|South|East|West|Saint|St|Gardens|Way|Court|Place|Close|Green|Row|Walk|Hill|Rise|Drive|Crescent|Terrace|Mews|Parade|Grove|Square)$/;

function nameIn(text: string): string {
  let rest = text;
  for (const pattern of addressPatterns(true)) rest = rest.replace(pattern, " ");
  const titled = rest.match(/\b(Mr|Mrs|Ms|Miss|Dr)\.?\s+\p{Lu}\p{Ll}+/u);
  if (titled) return titled[0];
  for (const match of rest.matchAll(/(?<![\p{L}])(\p{Lu}\p{Ll}+)\s+(\p{Lu}\p{Ll}+)(?![\p{L}])/gu)) {
    if (!NOT_A_NAME.test(match[1]) && !NOT_A_NAME.test(match[2])) return match[0];
  }
  return "";
}

export function fieldCheck(text: string): FieldCheck {
  return { contacts: contactsIn(text), name: nameIn(text), health: healthIn(text) };
}

export function joinKinds(kinds: readonly string[]): string {
  if (kinds.length <= 1) return kinds[0] ?? "";
  return `${kinds.slice(0, -1).join(", ")} and ${kinds[kinds.length - 1]}`;
}

function softWhat(name: string, health: string): string {
  return [name ? `a person’s name (“${name}”)` : "", health ? `a health detail (“${health}”)` : ""]
    .filter(Boolean)
    .join(" and ");
}

export type Field = "title" | "description";
export type HintTone = "block" | "warn";

export function fieldHint(
  field: Field,
  check: FieldCheck,
): { text: string; tone: HintTone } | null {
  if (check.contacts.length > 0) {
    const pronoun = check.contacts.length > 1 ? "them" : "it";
    return {
      tone: "block",
      text: `The ${field} seems to hold ${joinKinds(check.contacts)}. The ${field} will be public, so please remove ${pronoun}.`,
    };
  }
  if (!check.name && !check.health) return null;
  const tail =
    check.name && check.health
      ? ". If they are about someone you help, remove them."
      : ". If it is about someone you help, remove it.";
  return {
    tone: "warn",
    text: `The ${field} may hold ${softWhat(check.name, check.health)}${tail}`,
  };
}

export type Where = "title" | "description" | "title and description";
export type ReviewNotice =
  | { kind: "block"; what: string; where: Where; verb: "seem" | "seems" }
  | { kind: "warn"; text: string; where: Where }
  | null;

export function reviewNotice(title: FieldCheck, description: FieldCheck): ReviewNotice {
  const kinds = [
    ...title.contacts,
    ...description.contacts.filter((kind) => !title.contacts.includes(kind)),
  ];
  if (kinds.length > 0) {
    const where: Where =
      title.contacts.length && description.contacts.length
        ? "title and description"
        : title.contacts.length
          ? "title"
          : "description";
    return {
      kind: "block",
      what: joinKinds(kinds),
      where,
      verb: where === "title and description" ? "seem" : "seems",
    };
  }
  const inTitle = Boolean(title.name || title.health);
  const inDescription = Boolean(description.name || description.health);
  if (!inTitle && !inDescription) return null;
  const parts: string[] = [];
  if (inTitle)
    parts.push((inDescription ? "the title may hold " : "") + softWhat(title.name, title.health));
  if (inDescription)
    parts.push(
      (inTitle ? "the description may hold " : "") + softWhat(description.name, description.health),
    );
  const lead =
    parts.length > 1
      ? "Check the title and description: "
      : `Check the ${inTitle ? "title" : "description"}: it may hold `;
  const many =
    [title.name, title.health, description.name, description.health].filter(Boolean).length > 1;
  const end = many
    ? ". Remove them if they are about someone you help. If not, you can post."
    : ". Remove it if it is about someone you help. If not, you can post.";
  return {
    kind: "warn",
    text: lead + parts.join(", and ") + end,
    where: inTitle && inDescription ? "title and description" : inTitle ? "title" : "description",
  };
}

export function describedBy(field: Field, error: boolean, text: string): string {
  return [
    `${field}-hint`,
    error ? `${field}-error` : "",
    fieldHint(field, fieldCheck(text)) ? `${field}-personal` : "",
  ]
    .filter(Boolean)
    .join(" ");
}
