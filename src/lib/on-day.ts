const dayMonth = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" });

export function onDay(at: unknown): string {
  const date = new Date(typeof at === "string" ? at : "");
  return Number.isNaN(date.getTime()) ? "" : dayMonth.format(date);
}
