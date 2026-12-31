import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { delimiter, dirname, join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { INSTALL_ROOT } from "./check.ts";

const SCRIPT = join(INSTALL_ROOT, "scripts", "thread-reset.sh");
const BRANCH = "claude/old-thread";

const STUBS = {
  gh: '[ -f "$STUBS/pulls.json" ] || exit 1\nwhile [ "$1" != --jq ]; do shift; done\njq -r "$2" "$STUBS/pulls.json"',
  bun: '[ "$*" != "run db:start" ] || [ ! -f "$STUBS/db-fails" ]',
  bunx: 'echo "$*" >> "$STUBS/bunx.log"',
  claude: `[ "$*" != "$(cat "$STUBS/claude-fails" 2> /dev/null)" ] || exit 1
case "$*" in
  "plugin marketplace update open-pstack") cp "$STUBS/newest" "$STUBS/catalog" ;;
  "plugin update pstack@open-pstack --scope user")
    installed="$HOME/.claude/plugins/installed_plugins.json"
    updated="$(jq --arg v "$(cat "$STUBS/catalog")" '(.plugins[][] | select(.scope == "user")).version = $v' "$installed")"
    echo "$updated" > "$installed" ;;
  *) exit 2 ;;
esac`,
  docker: '[ "$1" != exec ] || echo 20260101000000',
  curl: "printf 400",
  pkill: "exit 1",
  pgrep: "exit 1",
  codex: '[ ! -f "$STUBS/signed-out" ]',
  agy: "exit 0",
};

let base: string;
let work: string;
let env: NodeJS.ProcessEnv;

function write(path: string, text: string, mode?: number): void {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text, { mode });
}

function git(...args: string[]): string {
  const run = spawnSync("git", args, { cwd: work, env, encoding: "utf8" });
  if (run.status !== 0) throw new Error(`git ${args.join(" ")}: ${run.stderr}`);
  return run.stdout.trim();
}

function commit(file: string, message: string): string {
  write(join(work, file), `${message}\n`);
  git("add", "-A");
  git("commit", "-qm", message);
  return git("rev-parse", "HEAD");
}

function pulls(
  ...list: { number: number; state: string; merged_at: string | null; base?: { ref: string } }[]
): void {
  write(join(base, "stubs", "pulls.json"), JSON.stringify(list));
}

function publishPstack(version: string): void {
  write(join(base, "stubs", "newest"), version);
}

function installPstack(...entries: { scope: string; version: string }[]): void {
  write(
    join(base, "home", ".claude", "plugins", "installed_plugins.json"),
    JSON.stringify({ plugins: { "pstack@open-pstack": entries } }),
  );
}

function markLoaded(version: string, procStart?: string): void {
  const stat = readFileSync(`/proc/${process.pid}/stat`, "utf8");
  const started = stat.slice(stat.lastIndexOf(")") + 2).split(" ")[19];
  write(
    join(pstackVersions(), version, ".in_use", String(process.pid)),
    JSON.stringify({ pid: process.pid, procStart: procStart ?? started }),
  );
}

function pstackVersions(): string {
  return join(base, "home", ".claude", "plugins", "cache", "open-pstack", "pstack");
}

function reset() {
  const run = spawnSync("bash", [SCRIPT], { cwd: work, env, encoding: "utf8" });
  return { status: run.status, stdout: run.stdout, output: `${run.stdout}\n${run.stderr}` };
}

function expectStop(reason: string): void {
  const before = git("for-each-ref", "refs/heads");
  const status = git("status", "--porcelain");
  const run = reset();
  expect(run.status, run.output).toBe(1);
  expect(run.stdout).toMatch(/^STOP: /m);
  expect(run.stdout).toContain(reason);
  expect(git("for-each-ref", "refs/heads")).toBe(before);
  expect(git("status", "--porcelain")).toBe(status);
}

function squashMergedBranch(): { old: string; main: string } {
  commit("one.txt", "first half");
  const old = commit("two.txt", "second half");
  git("push", "-q", "origin", BRANCH, `${BRANCH}:refs/pull/7/head`);
  git("checkout", "-q", "main");
  git("merge", "-q", "--squash", BRANCH);
  git("commit", "-qm", "both halves (#7)");
  const main = commit("later.txt", "later work on main");
  git("push", "-q", "origin", "main");
  git("checkout", "-q", BRANCH);
  pulls({ number: 7, state: "closed", merged_at: "2026-01-01T00:00:00Z", base: { ref: "main" } });
  return { old, main };
}

function ignoredWorkThatMainTracks(mainFile: string, localFile: string): void {
  write(join(work, ".gitignore"), "supabase/functions/.env\nout\n");
  commit("other.txt", "ignore out");
  git("push", "-q", "origin", `${BRANCH}:main`);
  git("checkout", "-q", "--detach");
  write(join(work, mainFile), "from main");
  git("add", "-f", mainFile);
  git("commit", "-qm", "track one ignored path");
  git("push", "-q", "origin", "HEAD:main");
  git("checkout", "-q", BRANCH);
  write(join(work, localFile), "my draft");
}

describe.skipIf(process.platform === "win32")("thread-reset.sh", () => {
  beforeEach(() => {
    base = mkdtempSync(join(tmpdir(), "thread-reset-"));
    work = join(base, "work");
    const stubs = join(base, "stubs");
    env = {
      ...process.env,
      HOME: join(base, "home"),
      STUBS: stubs,
      PATH: `${stubs}${delimiter}${process.env.PATH}`,
      GIT_AUTHOR_NAME: "selftest",
      GIT_AUTHOR_EMAIL: "selftest@example.com",
      GIT_COMMITTER_NAME: "selftest",
      GIT_COMMITTER_EMAIL: "selftest@example.com",
    };
    mkdirSync(join(base, "home"));
    mkdirSync(work);
    for (const [name, body] of Object.entries(STUBS)) {
      write(join(stubs, name), `#!/usr/bin/env bash\n${body}\n`, 0o755);
    }
    pulls();
    publishPstack("1.22.0");
    installPstack({ scope: "user", version: "1.22.0" });
    markLoaded("1.22.0");

    const origin = join(base, "acme", "widgets.git");
    git("init", "-q", "--bare", "-b", "main", origin);
    git("init", "-q", "-b", "main");
    git("remote", "add", "origin", origin);
    write(join(work, ".gitignore"), "supabase/functions/.env\n");
    write(join(work, "supabase", "functions", "hook.ts"), "");
    write(join(work, "supabase", "config.toml"), 'project_id = "widgets"\n');
    write(join(work, "supabase", "migrations", "20260101000000_first.sql"), "");
    write(join(work, "scripts", "functions-env.sh"), "echo DISCOVERY_MODEL=stub\n");
    commit("readme.txt", "start");
    git("push", "-q", "origin", "main");
    git("checkout", "-qb", BRANCH);
  });

  afterEach(() => {
    rmSync(base, { recursive: true, force: true });
  });

  it("stops on uncommitted work", () => {
    write(join(work, "draft.txt"), "draft");
    expectStop("?? draft.txt");
  });

  it("stops on an untracked file that git is set to hide", () => {
    git("config", "status.showUntrackedFiles", "no");
    write(join(work, "draft.txt"), "draft");
    expectStop("?? draft.txt");
  });

  it("stops on a local commit that never landed", () => {
    commit("lost.txt", "work nobody merged");
    expectStop("work nobody merged");
  });

  it("stops on a commit that is only on origin and never landed", () => {
    commit("remote.txt", "pushed from elsewhere");
    git("push", "-q", "origin", BRANCH);
    git("reset", "-q", "--hard", "main");
    expectStop("pushed from elsewhere");
  });

  it("stops on a commit made after the pull request merged", () => {
    squashMergedBranch();
    commit("after.txt", "follow-up nobody merged");
    expectStop("follow-up nobody merged");
  });

  it("stops on an open pull request", () => {
    pulls({ number: 12, state: "open", merged_at: null });
    expectStop("pull request 12");
  });

  it("stops when the pull requests cannot be read", () => {
    rmSync(join(base, "stubs", "pulls.json"));
    expectStop("could not read the pull requests");
  });

  it.each([
    "plugin marketplace update open-pstack",
    "plugin update pstack@open-pstack --scope user",
  ])("stops when claude %s fails", (command) => {
    write(join(base, "stubs", "claude-fails"), command);
    expectStop("STOP: could not");
  });

  it("asks for a restart before any database work while the session runs an older pstack", () => {
    const { old, main } = squashMergedBranch();
    publishPstack("1.23.0");
    const run = reset();
    expect(run.status, run.output).toBe(3);
    expect(run.stdout).toMatch(/^RESTART NEEDED: .*1\.23\.0.*1\.22\.0/m);
    expect(git("symbolic-ref", "--short", "HEAD")).toBe(BRANCH);
    expect(git("rev-parse", "HEAD")).toBe(main);
    expect(existsSync(join(base, "stubs", "bunx.log"))).toBe(false);

    rmSync(pstackVersions(), { recursive: true });
    markLoaded("1.23.0");
    const rerun = reset();
    expect(rerun.status, rerun.output).toBe(0);
    expect(rerun.stdout).toContain("pstack: 1.23.0");
    expect(rerun.stdout).toContain(`kept/claude-old-thread-${git("rev-parse", "--short", old)}`);
    expect(rerun.stdout).toContain("--force-with-lease");
    expect(rerun.stdout.trimEnd()).toMatch(/CLEAN SLATE READY$/);
  });

  it("reads the user's pstack when a project entry is listed first", () => {
    installPstack({ scope: "project", version: "1.21.0" }, { scope: "user", version: "1.22.0" });
    const run = reset();
    expect(run.status, run.output).toBe(0);
    expect(run.stdout).toContain("pstack: 1.22.0");
  });

  it("stops when pstack is installed only for a project", () => {
    installPstack({ scope: "project", version: "1.22.0" });
    expectStop("could not read the installed pstack version");
  });

  it("does not trust a marker that an earlier process with the same pid left", () => {
    markLoaded("1.22.0", "1");
    const run = reset();
    expect(run.status, run.output).toBe(3);
    expect(run.stdout).toMatch(/^RESTART NEEDED: .*1\.22\.0.*unknown/m);
  });

  it("names no loaded version when the process is listed under two", () => {
    publishPstack("1.23.0");
    markLoaded("1.23.0");
    const run = reset();
    expect(run.status, run.output).toBe(3);
    expect(run.stdout).toMatch(
      /^RESTART NEEDED: pstack 1\.23\.0 is installed, .*unknown.*listed under 1\.22\.0 and 1\.23\.0$/m,
    );
  });

  it("moves a squash-merged branch to main and keeps its old commits", () => {
    const { old, main } = squashMergedBranch();
    const run = reset();
    expect(run.status, run.output).toBe(0);
    expect(run.stdout.trimEnd()).toMatch(/CLEAN SLATE READY$/);
    expect(git("symbolic-ref", "--short", "HEAD")).toBe(BRANCH);
    expect(git("rev-parse", "HEAD")).toBe(main);
    const kept = `kept/claude-old-thread-${git("rev-parse", "--short", old)}`;
    expect(git("rev-parse", kept)).toBe(old);
    expect(run.stdout).toContain(kept);
    expect(run.stdout).toContain("--force-with-lease");
  });

  it.each([
    { shape: "the same file", mainFile: "out/plan.md", localFile: "out/plan.md" },
    { shape: "a file over a folder", mainFile: "out", localFile: "out/plan.md" },
    { shape: "a folder over a file", mainFile: "out/plan.md", localFile: "out" },
  ])("stops when main puts $shape on ignored local work", ({ mainFile, localFile }) => {
    ignoredWorkThatMainTracks(mainFile, localFile);
    expectStop("out");
    expect(readFileSync(join(work, localFile), "utf8")).toBe("my draft");
  });

  it("stops on ignored local work before it asks for a restart", () => {
    ignoredWorkThatMainTracks("out/plan.md", "out/plan.md");
    publishPstack("1.23.0");
    expectStop("out/plan.md");
  });

  it("keeps merged commits that only origin's branch has", () => {
    const { old } = squashMergedBranch();
    git("reset", "-q", "--hard", `${old}~1`);
    const run = reset();
    expect(run.status, run.output).toBe(0);
    expect(git("branch", "--list", "kept/*", "--contains", old)).not.toBe("");
  });

  it("moves the old task's .env.local out of the checkout", () => {
    write(join(work, ".gitignore"), "supabase/functions/.env\n.env.local\n");
    commit("other.txt", "ignore local settings");
    git("push", "-q", "origin", `${BRANCH}:main`);
    write(join(work, ".env.local"), "OLD_TASK=1");
    const run = reset();
    expect(run.status, run.output).toBe(0);
    expect(existsSync(join(work, ".env.local"))).toBe(false);
    expect(readFileSync(join(base, "home", ".ai4good-previous.env.local"), "utf8")).toBe(
      "OLD_TASK=1",
    );
  });

  it("reaches the same end state on a rerun after a failed database start", () => {
    const { main } = squashMergedBranch();
    const settings = join(work, "supabase", "functions", ".env");
    const previous = join(base, "home", ".ai4good-previous-functions.env");
    write(settings, "OLD_THREAD=1\n");
    write(join(work, "supabase", "functions", ".ca-bundle.crt"), "left by the old thread");
    write(join(base, "stubs", "db-fails"), "");
    const failed = reset();
    expect(failed.status, failed.output).toBe(1);
    expect(failed.stdout).toContain("STOP: the database did not start");
    rmSync(join(base, "stubs", "db-fails"));

    const second = reset();
    expect(second.status, second.output).toBe(0);
    const third = reset();
    const report = (stdout: string) => stdout.replace(/^Free disk: .*$/m, "");
    expect(report(third.stdout)).toBe(report(second.stdout));
    expect(git("rev-parse", "HEAD")).toBe(main);
    expect(readFileSync(settings, "utf8")).toContain("LINEAR_WEBHOOK_SECRET=local-reset");
    expect(readFileSync(previous, "utf8")).toBe("OLD_THREAD=1\n");
    expect(existsSync(`${previous}.~1~`)).toBe(false);
  });

  it("reports a missing sign-in and still ends ready", () => {
    write(join(base, "stubs", "signed-out"), "");
    const run = reset();
    expect(run.status, run.output).toBe(0);
    expect(run.stdout).toContain("Codex sign-in: NOT signed in");
    expect(run.stdout).toContain("Gemini sign-in: stored");
    expect(run.stdout).toContain("CLEAN SLATE READY");
  });
});
