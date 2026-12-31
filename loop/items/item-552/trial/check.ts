import { globSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { log } from "./agent.ts";
import { openBrowser, openPhone } from "./phone.ts";

const out = process.argv[2]!;
const browser = await openBrowser();
const left = (text: string) =>
  Number(
    /(\d+)\s+(?:places?|spots?|spaces?)\b|(?:places|spots) left:\s*(\d+)/i
      .exec(text)
      ?.slice(1)
      .find(Boolean) ?? 0,
  );
const MONTHS = ["jan", "feb"];

for (const path of globSync(join(out, "run-*/[1-4]-*.html"))
  .filter((name) => !name.includes("-vite"))
  .sort()) {
  const phone = await openPhone(browser, readFileSync(path, "utf8"));
  const text = await phone.frame.locator("main").innerText();
  const days = [...text.matchAll(/(?:(\d{1,2})\s+(Jan|Feb)|(Jan|Feb)[a-z]*\s+(\d{1,2}))/gi)].map(
    (match) =>
      MONTHS.indexOf((match[2] ?? match[3])!.toLowerCase()) * 31 + Number(match[1] ?? match[4]),
  );
  const cards = await phone.frame.$$eval("button[data-el]", (all) =>
    all.map((node) => ({
      el: node.getAttribute("data-el")!,
      text: (node as HTMLElement).innerText,
    })),
  );
  const open = cards.find(
    (card) => left(card.text) > 1 && !/yours|your shift|you have/i.test(card.text),
  );
  let after = "";
  let claimed = "";
  if (open) {
    await phone.tap(open.el);
    const buttons = await phone.frame.$$eval("button[data-el]:not([disabled])", (all) =>
      all.map((node) => ({
        el: node.getAttribute("data-el")!,
        text: (node as HTMLElement).innerText,
      })),
    );
    const claim = buttons.find((button) => /claim|take|sign up|join|book/i.test(button.text));
    if (claim) {
      await phone.tap(claim.el);
      claimed = await phone.frame.locator("main").innerText();
      await phone.tap("back");
      after = await phone.frame
        .locator(`[data-el="${open.el}"]`)
        .first()
        .innerText({ timeout: 2_000 })
        .catch(() => "");
    }
  }
  const row = {
    preview: `${basename(join(path, ".."))}/${basename(path)}`,
    daysCovered: days.length ? Math.max(...days) - Math.min(...days) + 1 : null,
    before: open?.text.replace(/\s+/g, " ") ?? null,
    after: after.replace(/\s+/g, " "),
    placesGoDown: open ? left(after) === left(open.text) - 1 : null,
    marked: /your|you/i.test(after),
    detailsAfterClaim: claimed.replace(/\s+/g, " ").slice(0, 300),
    errors: phone.errors,
  };
  log(join(out, "claims.jsonl"), row);
  console.log(JSON.stringify(row));
  await phone.page.close();
}
await browser.close();
