export const reportAnchor = (id: string) => "rep-" + id;

export function scrollToReport(id: string) {
  window.setTimeout(
    () => document.getElementById(reportAnchor(id))?.scrollIntoView({ block: "start" }),
    0,
  );
}

export function scrollToTestId(testId: string) {
  window.setTimeout(
    () => document.querySelector(`[data-testid="${testId}"]`)?.scrollIntoView({ block: "start" }),
    0,
  );
}
