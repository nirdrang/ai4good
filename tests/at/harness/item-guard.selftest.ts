import { spawnSync } from "node:child_process";
import { chmodSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const WORKFLOW = new URL("../../../.github/workflows/ci.yml", import.meta.url);
const STEP = "- name: Guard against a pull request that names an item it does not own";
const script = readFileSync(WORKFLOW, "utf8")
  .split(STEP)[1]
  .split("        run: |\n")[1]
  .split(/\n(?! {10}|\n)/)[0]
  .replace(/^ {10}/gm, "");

const bin = mkdtempSync(join(tmpdir(), "guard-"));
writeFileSync(
  join(bin, "gh"),
  `#!/bin/bash
case "$*" in
  *"$UNREADABLE"*) exit 1 ;;
  */commits*) printf '%s\\n' "$COMMITS" ;;
  *) printf '%s\\n' "$TEXT" ;;
esac
`,
);
chmodSync(join(bin, "gh"), 0o755);

function guard(branch: string, text: string, commits = "feat: x", unreadable = "nothing") {
  const run = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", "-c", script], {
    encoding: "utf8",
    env: {
      ...process.env,
      PATH: `${bin}:${process.env.PATH}`,
      HEAD_REF: branch,
      TEXT: text,
      COMMITS: commits,
      UNREADABLE: unreadable,
      REPOSITORY: "nirdrang/ai4good",
      PR_NUMBER: "1",
    },
  });
  return run.status === 0 ? "passes" : run.stdout.includes("::error::") ? "refused" : run.stderr;
}

const THREAD = "claude/project-thread-x";
const ITEM = "item-300-short-words";

describe("the pull request guard", () => {
  it.each([
    ["a thread branch that closes its item", THREAD, "t\n\nCloses #300\n"],
    ["a closing line with a Windows line end", THREAD, "t\r\nCloses #300\r\nx"],
    ["no item", THREAD, "t\nplain"],
    ["the branch's own item", ITEM, "t\nCloses #300\nitem 300 (short label)"],
    ["the own item and one partner", ITEM, "t\nCloses #300\nCloses #301"],
    ["an old branch with its old number", "nirdrang/ai4dev-333-x", "t\nAI4DEV-333"],
    ["colours", THREAD, "t\n#111827, #fff, #000 and #3b82f6"],
    ["a pull request in words", THREAD, "t\npull request 162"],
    ["small list numbers", THREAD, "t\nitem 3 of the brief. Fixed #1 and #2."],
    ["an issue of another repository", THREAD, "t\nsupabase/cli#1234"],
    ["its address", THREAD, "t\nhttps://github.com/oven-sh/bun/issues/12345"],
    ["HTML entities", THREAD, "t\na &#8212; b&#160;c"],
    ["a number in a label", ITEM, "t\nitem 300 (up to 500 a day)"],
  ])("passes %s", (_, branch, text) => {
    expect(guard(branch, text)).toBe("passes");
  });

  it.each([
    ["two closing lines on a thread branch", THREAD, "t\nCloses #300\nCloses #301"],
    ["the same closing line twice", THREAD, "t\nCloses #300\nCloses #300"],
    ["two partners", ITEM, "t\nCloses #300\nCloses #301\nCloses #302"],
    ["a mention", THREAD, "t\nsee #301"],
    ["a closing word inside a sentence", THREAD, "t\nThis closes #301 now"],
    ["a mention in the title", THREAD, "fix: item 301"],
    ["emphasis", ITEM, "t\n_Follow-up to #301_"],
    ["strong emphasis", ITEM, "t\n__#301__"],
    ["emphasised words", ITEM, "t\n_see item 301_"],
    ["a list", ITEM, "t\nitems 300 and 301"],
    ["a list with labels", ITEM, "t\nitems 300 (short label) and 301 (other)"],
    ["a number in a label", ITEM, "t\nitem 300 (see #301)"],
    ["words in a label", ITEM, "t\nitem 300 (after item 301)"],
    ["GH- in a label", ITEM, "t\nitem 300 (after GH-301)"],
    ["a colon", ITEM, "t\nitem: 301"],
    ["parentheses", ITEM, "t\nthe item (301)"],
    ["a line break", ITEM, "t\nthe item\n301"],
    ["a long run of spaces", ITEM, `t\nitem 300${" ".repeat(50000)}and${" ".repeat(50000)}301`],
    ["the issue address", ITEM, "t\nhttps://github.com/nirdrang/ai4good/issues/301"],
    ["the long form", ITEM, "t\nfixes nirdrang/ai4good#301"],
    ["GH-", ITEM, "t\n_GH-301_"],
    ["an old number", THREAD, "t\nAI4DEV-43"],
    ["an old number in emphasis", THREAD, "t\n_ref ai4pm-12_"],
    ["an old number in a closing line", THREAD, "t\nCloses AI4DEV-43"],
    ["another item's old number from the branch", "item-300-ai4pm-22-root", "t\nref AI4PM-22"],
    ["another item's number from the branch", "item-300-item-301-x", "t\n#301"],
  ])("refuses %s", (_, branch, text) => {
    expect(guard(branch, text)).toBe("refused");
  });

  it.each([
    ["a closing word", "fix: x\n\nfixes #301"],
    ["the issue address", "resolves https://github.com/nirdrang/ai4good/issues/301"],
    ["the long form", "Closes: nirdrang/ai4good#301"],
    ["a line break", "this closes\n#301"],
  ])("refuses a commit message that closes another item through %s", (_, commits) => {
    expect(guard(THREAD, "t\nCloses #300", commits)).toBe("refused");
  });

  it.each([
    ["its own item", "x\n\nCloses #300"],
    ["a pull request number", "feat: x (#301)"],
    ["a colour", "style: use the fixed #111827 heading, fix #3b82f6 contrast"],
    ["an issue of another repository", "fixes oven-sh/bun#12345"],
  ])("passes a commit message with %s", (_, commits) => {
    expect(guard(THREAD, "t\nCloses #300", commits)).toBe("passes");
  });

  it("refuses text it cannot read", () => {
    expect(guard(THREAD, "t", "x", "pulls/1 ")).toBe("refused");
    expect(guard(THREAD, "t", "x", "/commits")).toBe("refused");
  });
});
