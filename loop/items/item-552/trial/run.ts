import {
  cpSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";
import type { Browser } from "playwright-core";
import { EFFORT, log, MODEL } from "./agent.ts";
import { assemble, type Files } from "./assemble.ts";
import { buildRuntime, viteBuild } from "./bundle.ts";
import { openBrowser, openPhone } from "./phone.ts";
import { PRD_FILES } from "./prd.ts";
import * as steps from "./steps.ts";

const HERE = import.meta.dir;
const NODE_MODULES = join(HERE, "../../../../node_modules");
const [out, from, to] = [
  process.argv[2]!,
  Number(process.argv[3] ?? 1),
  Number(process.argv[4] ?? 1),
];
const RESULTS = join(out, "results.jsonl");
mkdirSync(out, { recursive: true });

function repository(run: number) {
  const dir = join(out, `run-${run}/repo`);
  rmSync(join(out, `run-${run}`), { recursive: true, force: true });
  cpSync(join(HERE, "repo"), dir, { recursive: true });
  symlinkSync(NODE_MODULES, join(dir, "node_modules"));
  mkdirSync(join(dir, "prd"));
  for (const [path, text] of Object.entries(PRD_FILES)) writeFileSync(join(dir, path), text);
  writeFileSync(join(dir, ".gitignore"), "node_modules\ndist\n");
  const git = (...args: string[]) => {
    const done = Bun.spawnSync(
      [
        "git",
        "-c",
        "user.name=ai4good trial",
        "-c",
        "user.email=trial@example.invalid",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd: dir },
    );
    if (done.exitCode !== 0) throw new Error(done.stderr.toString());
    return done.stdout.toString();
  };
  git("init", "-q", "-b", "main");
  git("add", "-A");
  git("commit", "-qm", "The closed PRD and the wireframe parts");
  const read = (): Files => ({
    ...PRD_FILES,
    ...Object.fromEntries(
      readdirSync(join(dir, "screens")).map((name) => [
        `screens/${name}`,
        readFileSync(join(dir, "screens", name), "utf8"),
      ]),
    ),
  });
  const commit = (files: Files, branch: string, message: string) => {
    if (branch !== "main") git("checkout", "-qb", branch);
    for (const [path, text] of Object.entries(files))
      if (path.startsWith("screens/")) writeFileSync(join(dir, path), text);
    git("add", "-A");
    git("commit", "-qm", message);
    const changed = git("show", "--stat=200", "--format=", "HEAD").trim().split("\n").at(-1);
    git("checkout", "-q", "main");
    return changed;
  };
  return { dir, git, read, commit };
}

const handlesIn = (files: Files) =>
  new Set(
    Object.entries(files).flatMap(([path, text]) =>
      path.endsWith(".tsx") && path !== "screens/kit.tsx"
        ? [...text.matchAll(/\bel=(?:"([^"]+)"|\{`([^`]+)`\})/g)].map(
            (match) => match[1] ?? match[2]!,
          )
        : [],
    ),
  );
const lost = (before: Files, after: Files) =>
  [...handlesIn(before)].filter((el) => !handlesIn(after).has(el));

async function inspect(browser: Browser, html: string, shots: string) {
  const phone = await openPhone(browser, html);
  const handles = () =>
    phone.frame.$$eval("[data-el]", (all) => all.map((node) => node.getAttribute("data-el")!));
  const first = await handles();
  await phone.page.screenshot({ path: `${shots}-calendar.png`, fullPage: true });
  let linked = false;
  for (const el of first) {
    if (!(await phone.frame.locator(`button[data-el="${el}"]`).count())) continue;
    await phone.tap(el);
    if (
      (await phone.told()).some(
        (message) => message.type === "screen" && message.screen === "shift-details",
      )
    ) {
      linked = true;
      break;
    }
  }
  const second = linked ? await handles() : [];
  if (linked) await phone.page.screenshot({ path: `${shots}-details.png` });
  await phone.page.evaluate(() =>
    document.querySelector("iframe")!.contentWindow!.postMessage({ type: "point", on: true }, "*"),
  );
  await phone.page.waitForTimeout(100);
  const target = second.filter((el) => el !== "back").at(-1) ?? "";
  if (target) await phone.tap(target);
  const pointed = (await phone.told()).find((message) => message.type === "pointed");
  const report = {
    errors: phone.errors,
    requests: phone.requests.filter(
      (url) => !url.startsWith("about:") && url !== "https://platform.example/",
    ),
    linked,
    pointed: pointed?.el === target,
    repeatedHandles: [first, second].flatMap((list) =>
      list.filter((el, at) => list.indexOf(el) !== at),
    ),
  };
  const buttons = await phone.frame.$$eval("button[data-el]", (all) =>
    all.map((node) => node.getAttribute("data-el")!).filter((el) => el !== "back"),
  );
  await phone.page.close();
  return { report, button: buttons[0] ?? "" };
}

const runtime = await buildRuntime();
writeFileSync(join(out, "runtime.json"), JSON.stringify(runtime));
const browser = await openBrowser();

for (let run = from; run <= to; run += 1) {
  const repo = repository(run);
  const shot = (name: string) => join(out, `run-${run}/${name}`);
  const row = (
    step: string,
    work: { cost: object; ms: number; finished?: boolean; rejected?: string[]; calls: string[] },
    more: object = {},
  ) => {
    const line = {
      run,
      model: MODEL,
      effort: EFFORT,
      step,
      ms: Math.round(work.ms),
      ...work.cost,
      finished: work.finished,
      rejected: work.rejected,
      ...more,
    };
    log(RESULTS, line);
    console.log(JSON.stringify(line));
  };
  const preview = async (files: Files, name: string) => {
    const began = performance.now();
    const html = assemble(files, runtime);
    const assembleMs = performance.now() - began;
    writeFileSync(shot(`${name}.html`), html);
    return { html, assembleMs, bytes: html.length, ...(await inspect(browser, html, shot(name))) };
  };

  const draft = repo.read();
  const first = await steps.firstDraft(draft);
  repo.commit(draft, "main", "Draft both screens");
  const one = await preview(draft, "1-first-draft");
  row("first draft", first, { preview: one.report });

  const viteBegan = performance.now();
  const viteHtml = await viteBuild(repo.dir);
  const viteMs = performance.now() - viteBegan;
  writeFileSync(shot("1-first-draft-vite.html"), viteHtml);
  const viteLook = await inspect(browser, viteHtml, shot("1-first-draft-vite"));
  log(RESULTS, {
    run,
    step: "build",
    assembleMs: one.assembleMs,
    assembleBytes: one.bytes,
    viteMs,
    viteBytes: viteHtml.length,
    vitePreview: viteLook.report,
  });

  const revised = repo.read();
  const second = await steps.revise(revised);
  const changed = repo.commit(revised, "main", "Add a filter to the calendar");
  const two = await preview(revised, "2-revision");
  row("revision", second, { changed, preview: two.report, lostHandles: lost(draft, revised) });

  const arms = run % 2 === 0 ? [false, true] : [true, false];
  for (const withDrawing of arms) {
    const files = repo.read();
    const asked = await steps.ngoRequest(files, two.button, withDrawing);
    if (!withDrawing) {
      row("request in words only", asked, { request: asked.request });
      continue;
    }
    const drew = repo.commit(files, "draft/ngo-request", "Draft: the charity's request");
    const three = await preview(files, "3-ngo-draft");
    row("request with a drawing", asked, {
      request: asked.request,
      changed: drew,
      preview: three.report,
      lostHandles: lost(revised, files),
    });
  }

  const personasBegan = performance.now();
  const walks = await Promise.all(
    steps.PERSONAS.map(async (persona) => {
      const phone = await openPhone(browser, two.html);
      const walk = await steps.personaWalk(phone, persona);
      await phone.page.close();
      row(
        "persona walk",
        { ...walk, finished: walk.outcome !== null },
        {
          persona: persona.id,
          taps: walk.calls.filter((name) => name === "tap").length,
          outcome: walk.outcome,
          problems: walk.problems,
        },
      );
      return { persona: persona.id, problems: walk.problems };
    }),
  );
  const merged = await steps.mergeProblems(repo.read(), walks);
  row(
    "persona merge",
    { ...merged, finished: merged.suggestions !== null },
    { suggestions: merged.suggestions },
  );
  await Promise.all(
    (merged.suggestions ?? []).map(async (suggestion, at) => {
      if (suggestion.askCharity) return;
      const files = repo.read();
      const fix = await steps.applySuggestion(files, suggestion.change);
      const look = await preview(files, `4-persona-fix-${at + 1}`);
      row("persona fix drawing", fix, {
        title: suggestion.title,
        preview: look.report,
        lostHandles: lost(revised, files),
      });
    }),
  );
  log(RESULTS, {
    run,
    step: "persona run, start to end",
    ms: Math.round(performance.now() - personasBegan),
  });
  writeFileSync(
    shot("git-log.txt"),
    repo.git("log", "--all", "--graph", "--stat", "--format=%h %D%n%s"),
  );
}
await browser.close();
