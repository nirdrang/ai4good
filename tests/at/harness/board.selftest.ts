import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { branchName, statusOf } from "../../../loop/work/board.ts";

const BOARD = fileURLToPath(new URL("../../../loop/work/board.ts", import.meta.url));

const issue = (number: number, login: string, title: string) => ({
  id: number * 10,
  url: `https://api.test/issues/${number}`,
  number,
  title,
  body: `body of ${number}`,
  state: "open",
  state_reason: null,
  html_url: `https://example.test/${number}`,
  labels: [],
  user: { login },
});

const REPLIES: Record<string, unknown> = {
  "issues/300": issue(300, "owner", "A real item"),
  "issues/301": issue(301, "stranger", "A planted item"),
  "issues?state=open&per_page=100": [
    [
      { ...issue(305, "owner", "A leaf"), parent_issue_url: "https://api.test/issues/304" },
      {
        ...issue(304, "owner", "A deliverable"),
        parent_issue_url: "https://api.test/issues/300",
        sub_issues_summary: { total: 3, completed: 2 },
      },
      issue(300, "owner", "A real item"),
      {
        ...issue(306, "owner", "Its parent is closed"),
        parent_issue_url: "https://api.test/issues/9",
      },
      issue(301, "stranger", "A planted item"),
      {
        ...issue(307, "owner", "Under a planted item"),
        parent_issue_url: "https://api.test/issues/301",
      },
    ],
  ],
  "issues/300/comments?per_page=100": [
    [
      { body: "trusted words", created_at: "2026-12-30", user: { login: "owner" } },
      { body: "planted words", created_at: "2026-12-30", user: { login: "stranger" } },
      { body: "words of a deleted account", created_at: "2026-12-30", user: null },
    ],
  ],
  "issues/300/sub_issues?per_page=100": [
    [issue(302, "owner", "A real child"), issue(301, "stranger", "A planted item")],
  ],
  "issues/300/dependencies/blocked_by?per_page=100": [[]],
  "issues/300/dependencies/blocking?per_page=100": [[]],
  "issues/303": issue(303, "owner", "An item whose comments fail to load"),
  "issues/303/sub_issues?per_page=100": [[]],
  "issues/303/dependencies/blocked_by?per_page=100": [[]],
  "issues/303/dependencies/blocking?per_page=100": [[]],
  "collaborators/owner/permission": { permission: "admin" },
  "collaborators/stranger/permission": { permission: "read" },
};

function board(...args: string[]) {
  const bin = mkdtempSync(join(tmpdir(), "board-"));
  writeFileSync(join(bin, "replies.json"), JSON.stringify(REPLIES));
  writeFileSync(
    join(bin, "gh"),
    `#!/usr/bin/env bun
const path = process.argv.find((a) => a.startsWith("repos/")).split("/").slice(3).join("/");
const reply = (await Bun.file(import.meta.dir + "/replies.json").json())[path];
if (path.startsWith("issues/303/comments")) {
  console.log('[[{"body":"planted words","user":{"login":"stranger"}}],{"message":"Server Error"}]');
  console.error("gh: Server Error (HTTP 502)");
  process.exit(1);
}
if (!reply) {
  console.error(path.endsWith("/parent") ? "No parent issue found (HTTP 404)" : "Not Found (HTTP 404)");
  process.exit(1);
}
console.log(JSON.stringify(reply));
`,
  );
  chmodSync(join(bin, "gh"), 0o755);
  const run = spawnSync("bun", [BOARD, ...args], {
    encoding: "utf8",
    env: { ...process.env, PATH: `${bin}:${process.env.PATH}` },
  });
  return { status: run.status, text: run.stdout + run.stderr };
}

describe("the board command", () => {
  it("prints only the comments of people with write access, and counts the others", () => {
    const { status, text } = board("show", "300");
    expect(status).toBe(0);
    expect(text).toContain("trusted words");
    expect(text).not.toContain("planted words");
    expect(text).not.toContain("words of a deleted account");
    expect(text).toContain("comments: 1, left out from people without write access: 2");
  });

  it("does not print the pages that arrived before a failure", () => {
    const { status, text } = board("show", "303");
    expect(status).toBe(1);
    expect(text).toContain("Server Error (HTTP 502)");
    expect(text).not.toContain("planted words");
  });

  it("leaves a linked issue of someone without write access out and counts it", () => {
    const { text } = board("show", "300");
    expect(text).toContain("children: 1, left out from people without write access: 1");
    expect(text).toContain("A real child");
    expect(text).not.toContain("A planted item");
  });

  it("refuses an issue that someone without write access opened", () => {
    const { status, text } = board("show", "item-301");
    expect(status).toBe(1);
    expect(text).toContain("opened by someone without write access");
    expect(text).not.toContain("body of 301");
  });

  it("leaves such an issue out of the list and counts it", () => {
    const { text } = board("list");
    expect(text).toContain("item 300 [backlog] A real item");
    expect(text).not.toContain("A planted item");
    expect(text).toContain("left out from people without write access: 1");
  });

  it("lists each item under its parent, with how many items under it are closed", () => {
    expect(board("list").text.split("\n").slice(0, 5)).toEqual([
      "item 300 [backlog] A real item",
      "  item 304 [backlog] A deliverable (2 of 3 directly under it closed)",
      "    item 305 [backlog] A leaf",
      "item 306 [backlog] Its parent is closed, under item 9, not listed",
      "item 307 [backlog] Under a planted item, under item 301, not listed",
    ]);
  });

  it("refuses a label that the board does not have", () => {
    expect(board("label", "300", "--add", "pilto").status).toBe(1);
  });

  it("reads the status from the state and the labels", () => {
    const labels = [{ name: "in progress" }];
    expect(statusOf({ state: "open", state_reason: null, labels })).toBe("in progress");
    expect(statusOf({ state: "open", state_reason: null, labels: [] })).toBe("backlog");
    expect(statusOf({ state: "closed", state_reason: "completed", labels })).toBe("done");
    expect(statusOf({ state: "closed", state_reason: "not_planned", labels })).toBe("canceled");
  });

  it("starts the branch name with the item number and drops the old number", () => {
    expect(
      branchName({ number: 205, title: "UTC reset: 10 or 30 a day (D2.L3) (AI4DEV-234)" }),
    ).toBe("item-205-utc-reset-10-or-30-a");
  });
});
