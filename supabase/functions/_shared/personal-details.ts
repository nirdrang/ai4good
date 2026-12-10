export type ContactKind = "an email address" | "a phone number" | "a street address";

const ADDRESS_WORD =
  "(?:(?!(?:the|a|an|on|in|of|at|to|and|for|our|their|my|your|per|with|by|from|near|minutes?|mins?|hours?|hrs?|miles?|km|kilomet(?:re|er)s?|each|every|more|other)\\b)[\\p{L}'’.-]+\\s+)";

const COUNT_WORDS = ["our", "the", "all", "their", "these", "those", "my", "your", "his", "her", "its", "some", "we", "they", "have", "has", "had", "need", "needs", "about", "only", "with"]
  .flatMap((word) => [word, word[0].toUpperCase() + word.slice(1)])
  .join("|");

const CAPITALISED_SUFFIXES = ["Way", "Court", "Ct", "Place", "Pl", "Close", "Green", "Row", "Walk", "Hill", "Rise", "Drive", "Dr", "St", "Square", "Sq"];

export function addressPatterns(global: boolean): RegExp[] {
  const flag = global ? "g" : "";
  return [
    new RegExp(
      `\\b\\d{1,5}[a-z]?\\s+${ADDRESS_WORD}{1,4}(street|st|road|rd|avenue|ave|lane|ln|boulevard|blvd|crescent|terrace|gardens|mews|parade|grove|court|dr|pl|sq)\\b`,
      `${flag}iu`,
    ),
    new RegExp(
      `\\b\\d{1,5}[A-Za-z]?\\s+(\\p{Lu}[\\p{L}'’.-]*\\s+){1,4}(${[...CAPITALISED_SUFFIXES, ...CAPITALISED_SUFFIXES.map((word) => word.toUpperCase())].join("|")})\\b`,
      `${flag}u`,
    ),
    new RegExp(
      `(?<!\\b(?:${COUNT_WORDS})\\s+)\\b\\d{1,5}[a-z]?\\s+${ADDRESS_WORD}{1,4}(?<!\\bto\\s+)([Dd]rive|[Pp]lace|[Ss]quare)\\b(?!\\s+(?!(?:in|near|by|off|then|is|was|every|each|on|at|since|until|from|where|which|daily|weekly|and|or|for|with|twice|after|before|today|tomorrow|tonight)\\b)\\p{Ll})`,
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

export function contactsIn(text: string): ContactKind[] {
  const kinds: ContactKind[] = [];
  if (/[\w.+-]+@[\w-]+\.[\w.-]+/.test(text)) kinds.push("an email address");
  if (hasPhone(text)) kinds.push("a phone number");
  if (addressPatterns(false).some((pattern) => pattern.test(text))) kinds.push("a street address");
  return kinds;
}
