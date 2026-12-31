import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { parseArgs } from "node:util";
import board from "./board.json" with { type: "json" };

const USAGE = `The board is the GitHub issues of ${board.repo}.
An item is written 57, item-57 or by its old Linear number, AI4DEV-12.

  bun loop/work/board.ts show <item>
  bun loop/work/board.ts list [--label <label>] [--state open|closed|all]
  bun loop/work/board.ts create --title <text> --body-file <path> --milestone <title> --label pilot|post-pilot (--parent <item> | --no-parent) [--label <label>]... [--blocked-by <item>]...
  bun loop/work/board.ts create --title <text> --body-file <path> --group --parent <item> [--label <label>]...
  bun loop/work/board.ts create --title <text> --body-file <path> --label requirement
  bun loop/work/board.ts edit <item> [--title <text>] [--body-file <path>]
  bun loop/work/board.ts status <item> backlog|todo|"in progress"|done|canceled
  bun loop/work/board.ts milestone <item> <title>
  bun loop/work/board.ts label <item> [--add <label>]... [--remove <label>]...
  bun loop/work/board.ts parent <item> <parent item>
  bun loop/work/board.ts block <item> --blocked-by <item>
  bun loop/work/board.ts unblock <item> --blocked-by <item>
  bun loop/work/board.ts comment <item> --body-file <path>

A work item gets its parent, its milestone and its mark when it is filed. The parent is the
requirement or a group item under it. The milestone "After the pilot" goes with post-pilot, and
every other milestone with pilot. \`milestone\` sets both. An item that belongs to no requirement
takes --no-parent. A requirement and a group item, which only holds other items, get no milestone.`;

const STATUS_LABELS = ["todo", "in progress"];
const MARKS = ["blocked", "bug", "enhancement", "pilot", "post-pilot", "requirement"];
const STATUSES = ["backlog", ...STATUS_LABELS, "done", "canceled"];

const PILOT_MARKS = ["pilot", "post-pilot"];

type Author = { login: string } | null;

type Milestone = { number: number; title: string };

export type Issue = {
  id: number;
  url: string;
  number: number;
  title: string;
  body: string | null;
  state: "open" | "closed";
  state_reason: string | null;
  html_url: string;
  labels: { name: string }[];
  milestone?: Milestone | null;
  user: Author;
  parent_issue_url?: string | null;
  sub_issues_summary?: { total: number; completed: number };
  pull_request?: unknown;
};
type Comment = { body: string; created_at: string; user: Author };

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function call(method: string, path: string, body?: unknown, extra: string[] = []) {
  const run = spawnSync(
    "gh",
    [
      "api",
      "-X",
      method,
      ...extra,
      `repos/${board.repo}/${path}`,
      ...(body === undefined ? [] : ["--input", "-"]),
    ],
    {
      input: body === undefined ? undefined : JSON.stringify(body),
      encoding: "utf8",
      maxBuffer: 1 << 28,
    },
  );
  if (run.error) fail(`gh did not start: ${run.error.message}`);
  return run;
}

function api<T>(method: string, path: string, body?: unknown, extra?: string[]): T {
  const run = call(method, path, body, extra);
  if (run.status !== 0) fail(`${method} ${path} failed\n${run.stderr}`);
  return (run.stdout.trim() ? JSON.parse(run.stdout) : null) as T;
}

function all<T>(path: string): T[] {
  const query = `${path}${path.includes("?") ? "&" : "?"}per_page=100`;
  return api<T[][]>("GET", query, undefined, ["--paginate", "--slurp"]).flat();
}

const writers = new Map<string, boolean>();
function canWrite(author: Author): author is { login: string } {
  if (!author) return false;
  const { login } = author;
  const known = writers.get(login);
  if (known !== undefined) return known;
  const run = call("GET", `collaborators/${encodeURIComponent(login)}/permission`);
  const missing = run.status !== 0 && run.stderr.includes("HTTP 404");
  if (run.status !== 0 && !missing) fail(`the access of ${login} could not be read\n${run.stderr}`);
  const allowed = !missing && ["admin", "write"].includes(JSON.parse(run.stdout).permission);
  writers.set(login, allowed);
  return allowed;
}

export function statusOf(issue: Pick<Issue, "state" | "state_reason" | "labels">): string {
  if (issue.state === "closed") {
    if (issue.state_reason === "not_planned") return "canceled";
    return issue.state_reason === "duplicate" ? "duplicate" : "done";
  }
  const names = issue.labels.map((l) => l.name);
  return names.includes("in progress")
    ? "in progress"
    : names.includes("todo")
      ? "todo"
      : "backlog";
}

export function branchName(issue: Pick<Issue, "number" | "title">): string {
  const words = issue.title
    .replace(/\(AI4(DEV|PM)-\d+\)$/, "")
    .toLowerCase()
    .match(/[a-z0-9]+/g);
  return ["item", issue.number, ...(words ?? []).slice(0, 6)].join("-");
}

const leftOut = (count: number) => `left out from people without write access: ${count}`;
function line(i: Issue): string {
  const { total, completed } = i.sub_issues_summary ?? { total: 0, completed: 0 };
  const progress = total ? ` (${completed} of ${total} directly under it closed)` : "";
  return `item ${i.number} [${statusOf(i)}] ${i.title}${progress}`;
}

function tree(items: Issue[]): string[] {
  const listed = new Set(items.map((i) => i.url));
  const above = (url: string) => `, under item ${url.split("/").at(-1)}, not listed`;
  const print = (i: Issue, indent = ""): string[] => [
    indent + line(i) + (indent || !i.parent_issue_url ? "" : above(i.parent_issue_url)),
    ...items.filter((c) => c.parent_issue_url === i.url).flatMap((c) => print(c, `${indent}  `)),
  ];
  return items.filter((i) => !listed.has(i.parent_issue_url ?? "")).flatMap((i) => print(i));
}

function isItem(issue: Issue): boolean {
  return !issue.pull_request && canWrite(issue.user);
}

function item(ref: string | undefined): Issue {
  if (!ref) fail(USAGE);
  const number = ref.match(/^(?:item[- ]|#)?(\d+)$/i)?.[1];
  const old = ref.match(/^AI4(?:DEV|PM)-\d+$/i)?.[0].toUpperCase();
  if (!number && !old) fail(`${ref} is not an item`);
  const issue = number
    ? api<Issue>("GET", `issues/${number}`)
    : all<Issue>("issues?state=all").find((i) => i.title.endsWith(`(${old})`) && isItem(i));
  if (!issue) fail(`no item carries the old number ${old}`);
  if (issue.pull_request) fail(`${number} is a pull request, not an item`);
  if (!isItem(issue))
    fail(`${ref} was opened by someone without write access, so it is not an item`);
  return issue;
}

function parentOf(number: number): Issue | null {
  const run = call("GET", `issues/${number}/parent`);
  if (run.status === 0) return JSON.parse(run.stdout) as Issue;
  if (run.stderr.includes("No parent issue found")) return null;
  fail(`the parent of item ${number} could not be read\n${run.stderr}`);
}

function show(issue: Issue) {
  const chain = [issue];
  for (let up = parentOf(issue.number); up; up = parentOf(up.number)) {
    if (chain.length === 8 || chain.some((c) => c.number === up?.number) || !isItem(up)) {
      fail(`CHAIN UNRESOLVED above item ${chain[0].number}`);
    }
    chain.unshift(up);
  }
  const marks = issue.labels.map((l) => l.name).filter((n) => !STATUS_LABELS.includes(n));
  const comments = all<Comment>(`issues/${issue.number}/comments`);
  const trusted = comments.filter((c) => canWrite(c.user));
  const links = (title: string, path: string) => {
    const found = all<Issue>(`issues/${issue.number}/${path}`);
    const items = found.filter(isItem);
    return [
      `${title}: ${items.length}, ${leftOut(found.length - items.length)}`,
      ...items.map((i) => `  ${line(i)}`),
    ];
  };
  console.log(
    [
      line(issue),
      issue.html_url,
      `labels: ${marks.join(", ") || "none"}`,
      `milestone: ${issue.milestone?.title ?? "none"}`,
      `branch: ${branchName(issue)}`,
      `chain: ${chain.map((c) => `item ${c.number} (${c.title})`).join(" > ")}`,
      ...links("children", "sub_issues"),
      ...links("blocked by", "dependencies/blocked_by"),
      ...links("blocks", "dependencies/blocking"),
      "",
      issue.body ?? "",
      "",
      `comments: ${trusted.length}, ${leftOut(comments.length - trusted.length)}`,
      ...trusted.map((c) => `\n[${c.created_at}] ${c.user?.login}\n${c.body}`),
    ].join("\n"),
  );
}

function knownLabels(labels: string[] = []): string[] {
  const unknown = labels.filter((l) => !MARKS.includes(l));
  if (unknown.length) fail(`not a board label: ${unknown.join(", ")}. Use ${MARKS.join(", ")}`);
  return labels;
}

function milestoneCalled(title: string): Milestone {
  const milestones = all<Milestone>("milestones?state=open");
  const names = milestones.map((m) => m.title).join(", ");
  return milestones.find((m) => m.title === title) ?? fail(`no milestone ${title}. Use ${names}`);
}

function markFor(milestone: Milestone): string {
  return milestone.title === "After the pilot" ? "post-pilot" : "pilot";
}

function setMilestone(issue: Issue, title: string | undefined) {
  if (!title) fail(USAGE);
  const names = issue.labels.map((l) => l.name);
  if (names.includes("requirement") || issue.sub_issues_summary?.total) {
    fail(`item ${issue.number} holds other items, so it gets no milestone`);
  }
  const milestone = milestoneCalled(title);
  const mark = markFor(milestone);
  api("PATCH", `issues/${issue.number}`, {
    milestone: milestone.number,
    labels: [...names.filter((n) => !PILOT_MARKS.includes(n)), mark],
  });
  console.log(`item ${issue.number} is in the milestone ${title} and has the mark ${mark}`);
}

type Filing = { milestone?: string; parent?: string; "no-parent"?: boolean; group?: boolean };
function milestoneToFile(labels: string[], v: Filing): Milestone | undefined {
  if (v.parent && v["no-parent"]) fail("--parent and --no-parent exclude each other");
  if (v.group || labels.includes("requirement")) {
    if (v.milestone) fail("a requirement or a group item gets no milestone");
    if (v.group && !v.parent) fail("a group item needs --parent");
    return undefined;
  }
  if (!v.parent && !v["no-parent"]) {
    fail("a work item needs --parent, or --no-parent when it belongs to no requirement");
  }
  const marks = labels.filter((l) => PILOT_MARKS.includes(l));
  if (!v.milestone || marks.length !== 1) {
    fail("a work item needs --milestone and one mark, --label pilot or --label post-pilot");
  }
  const milestone = milestoneCalled(v.milestone);
  if (marks[0] !== markFor(milestone)) {
    fail(`the milestone ${milestone.title} goes with the mark ${markFor(milestone)}`);
  }
  return milestone;
}

function setStatus(issue: Issue, status: string | undefined) {
  if (!status || !STATUSES.includes(status)) fail(`the status is one of ${STATUSES.join(", ")}`);
  const kept = issue.labels.map((l) => l.name).filter((n) => !STATUS_LABELS.includes(n));
  const labels = STATUS_LABELS.includes(status) ? [...kept, status] : kept;
  const closed = { done: "completed", canceled: "not_planned" }[status];
  return api<Issue>("PATCH", `issues/${issue.number}`, {
    labels,
    ...(closed ? { state: "closed", state_reason: closed } : { state: "open" }),
  });
}

function putUnder(child: Issue, parent: Issue) {
  api("POST", `issues/${parent.number}/sub_issues`, {
    sub_issue_id: child.id,
    replace_parent: true,
  });
}

function blockBy(blocked: Issue, by: Issue) {
  api("POST", `issues/${blocked.number}/dependencies/blocked_by`, { issue_id: by.id });
}

function main(args: string[]) {
  const { values: v, positionals } = parseArgs({
    args,
    allowPositionals: true,
    options: {
      title: { type: "string" },
      "body-file": { type: "string" },
      label: { type: "string", multiple: true },
      add: { type: "string", multiple: true },
      remove: { type: "string", multiple: true },
      parent: { type: "string" },
      "no-parent": { type: "boolean" },
      group: { type: "boolean" },
      milestone: { type: "string" },
      "blocked-by": { type: "string", multiple: true },
      state: { type: "string", default: "open" },
    },
  });
  const [verb, ref, second] = positionals;
  const body = () => readFileSync(v["body-file"] ?? fail(USAGE), "utf8");

  switch (verb) {
    case "show":
      return show(item(ref));
    case "list": {
      const labels = encodeURIComponent((v.label ?? []).join(","));
      const found = all<Issue>(`issues?state=${v.state}${labels && `&labels=${labels}`}`);
      const issues = found.filter((i) => !i.pull_request);
      const items = issues.filter(isItem);
      console.log(tree(items).join("\n"));
      console.log(`${items.length} items, ${leftOut(issues.length - items.length)}`);
      return;
    }
    case "create": {
      if (!v.title) fail(USAGE);
      const labels = knownLabels(v.label);
      const milestone = milestoneToFile(labels, v)?.number;
      const input = { title: v.title, body: body(), labels, milestone };
      const parent = v.parent && item(v.parent);
      const blockers = (v["blocked-by"] ?? []).map(item);
      const made = api<Issue>("POST", "issues", input);
      console.log(`${line(made)}\n${made.html_url}\nbranch: ${branchName(made)}`);
      if (parent) putUnder(made, parent);
      blockers.forEach((b) => blockBy(made, b));
      return;
    }
    case "edit": {
      const issue = item(ref);
      const changes = {
        ...(v.title && { title: v.title }),
        ...(v["body-file"] && { body: body() }),
      };
      if (!Object.keys(changes).length) fail(USAGE);
      return console.log(line(api<Issue>("PATCH", `issues/${issue.number}`, changes)));
    }
    case "status":
      return console.log(line(setStatus(item(ref), second)));
    case "milestone":
      return setMilestone(item(ref), second);
    case "label": {
      const issue = item(ref);
      const add = knownLabels(v.add);
      const remove = knownLabels(v.remove);
      if (!add.length && !remove.length) fail(USAGE);
      if (add.length) api("POST", `issues/${issue.number}/labels`, { labels: add });
      for (const name of remove.filter((r) => issue.labels.some((l) => l.name === r))) {
        api("DELETE", `issues/${issue.number}/labels/${encodeURIComponent(name)}`);
      }
      return console.log(`item ${issue.number} labels updated`);
    }
    case "parent": {
      const child = item(ref);
      const parent = item(second);
      putUnder(child, parent);
      return console.log(`item ${child.number} is under item ${parent.number}`);
    }
    case "block":
    case "unblock": {
      const blocked = item(ref);
      const by = item(v["blocked-by"]?.[0]);
      if (verb === "block") blockBy(blocked, by);
      else api("DELETE", `issues/${blocked.number}/dependencies/blocked_by/${by.id}`);
      return console.log(`item ${blocked.number} ${verb}ed by item ${by.number}`);
    }
    case "comment": {
      const issue = item(ref);
      const made = api<{ html_url: string }>("POST", `issues/${issue.number}/comments`, {
        body: body(),
      });
      return console.log(made.html_url);
    }
    default:
      fail(USAGE);
  }
}

if (import.meta.main) main(process.argv.slice(2));
