import { globSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { log } from "./agent.ts";
import { openBrowser, openPhone, type Phone } from "./phone.ts";

const out = process.argv[2]!;
const browser = await openBrowser();
const left = (text: string) =>
  Number(
    /(\d+)\s+(?:places?|spots?|spaces?)\b|(?:places|spots) left:\s*(\d+)/i
      .exec(text)
      ?.slice(1)
      .find(Boolean) ?? 0,
  );
const TIME = /\d{1,2}:\d{2}(?:\s*[ap]m)?\s*(?:to|–|-)\s*\d{1,2}:\d{2}/i;
const PUBLISHED = [
  "4 Jan",
  "5 Jan",
  "6 Jan",
  "7 Jan",
  "8 Jan",
  "9 Jan",
  "11 Jan",
  "12 Jan",
  "13 Jan",
  "14 Jan",
  "15 Jan",
  "16 Jan",
];

const buttons = (phone: Phone, which = "button[data-el]") =>
  phone.frame.$$eval(which, (all) =>
    all.map((node) => ({
      el: node.getAttribute("data-el")!,
      text: (node as HTMLElement).innerText,
    })),
  );
const datesIn = (text: string) =>
  [...text.matchAll(/(\d{1,2})\s+(Jan|Feb)|(Jan|Feb)[a-z]*\s+(\d{1,2})/gi)].map(
    (match) => `${match[1] ?? match[4]} ${match[2] ?? match[3]}`,
  );

async function drawnHandles(phone: Phone): Promise<string[]> {
  const drawn = new Set<string>();
  const note = async () =>
    (
      await phone.frame.$$eval("[data-el]", (all) =>
        all.map((node) => node.getAttribute("data-el")!),
      )
    ).forEach((el) => drawn.add(el));
  await note();
  for (const card of (await buttons(phone)).filter((button) => TIME.test(button.text))) {
    await phone.tap(card.el);
    await note();
    await phone.tap("back");
  }
  return [...drawn];
}

const drawnBefore = new Map<string, string[]>();
for (const path of globSync(join(out, "run-*/[1-4]-*.html"))
  .filter((name) => !name.includes("-vite"))
  .sort()) {
  const run = dirname(path);
  const name = basename(path);
  const html = readFileSync(path, "utf8");
  const walk = await openPhone(browser, html);
  const drawn = await drawnHandles(walk);
  await walk.page.close();
  drawnBefore.set(`${run}/${name}`, drawn);
  const before = name.startsWith("1-")
    ? null
    : drawnBefore.get(
        `${run}/${name.startsWith("2-") ? "1-first-draft.html" : "2-revision.html"}`,
      )!;

  const phone = await openPhone(browser, html);
  const cards = (await buttons(phone)).filter((card) => TIME.test(card.text));
  const titles = await phone.frame.$$eval("h2", (all) => all.map((node) => node.textContent ?? ""));
  const days = [...new Set(datesIn([...titles, ...cards.map((card) => card.text)].join("\n")))];
  const open = cards.find(
    (card) => left(card.text) > 1 && !/yours|your shift|you have/i.test(card.text),
  );
  let after = "";
  if (open) {
    await phone.tap(open.el);
    const claim = (await buttons(phone, "button[data-el]:not([disabled])")).find((button) =>
      /claim|take|sign up|join|book/i.test(button.text),
    );
    if (claim) {
      await phone.tap(claim.el);
      await phone.tap("back");
      after = await phone.frame.locator(`[data-el="${open.el}"]`).first().innerText();
    }
  }
  const row = {
    preview: `${basename(run)}/${name}`,
    shifts: cards.length,
    days,
    rightShifts:
      cards.length === 14 &&
      days.length === PUBLISHED.length &&
      PUBLISHED.every((day) => days.includes(day)),
    before: open?.text.replace(/\s+/g, " ") ?? null,
    after: after.replace(/\s+/g, " "),
    placesGoDown: open ? left(after) === left(open.text) - 1 : null,
    marked: /your|you/i.test(after),
    lostHandles: before && before.filter((el) => !drawn.includes(el)),
    errors: [...walk.errors, ...phone.errors],
  };
  log(join(out, "claims.jsonl"), row);
  console.log(JSON.stringify({ ...row, days: days.join(", ") }));
  await phone.page.close();
}
await browser.close();
