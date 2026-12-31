export const reportAnchor = (id: string) => "rep-" + id;

export function scrollToReport(id: string) {
  window.setTimeout(
    () => document.getElementById(reportAnchor(id))?.scrollIntoView({ block: "start" }),
    0,
  );
}
