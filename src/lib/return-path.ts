const HERE = "http://return.invalid";

export function isReturnPath(path: string): boolean {
  if (!path.startsWith("/") || path.startsWith("//")) return false;
  if ([...path].some((char) => char === "\\" || char <= "\u001f" || char === "\u007f"))
    return false;
  const target = new URL(path, HERE);
  return target.origin === HERE && target.pathname.replace(/\/+$/, "") !== "/sign-in";
}

export function returnSearch(search: Record<string, unknown>): { return?: string } {
  return typeof search.return === "string" && isReturnPath(search.return)
    ? { return: search.return }
    : {};
}
