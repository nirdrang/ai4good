import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { chromium } from "playwright-core";

const { dbUrl, baseUrl, outDir, kitchen, shelter } = JSON.parse(readFileSync(0, "utf8"));
const query = (text) =>
  JSON.parse(
    execFileSync(
      "psql",
      [
        dbUrl,
        "-At",
        "-v",
        "ON_ERROR_STOP=1",
        "-c",
        `select coalesce(json_agg(q), '[]') from (${text}) q`,
      ],
      { encoding: "utf8" },
    ),
  );
const rows = [];
const pass = (name) => console.log(`PASS ${name}`);
const id = (testId) => `[data-testid="${testId}"]`;
const ledger = ({ organizationId }) =>
  query(`select e.kind, p.name as project, e.amount_micros
    from public.fuel_ledger_entries e left join public.projects p on p.id = e.project_id
    where e.org_id = '${organizationId}'::uuid order by e.created_at`);
const orders = ({ organizationId }) =>
  query(`select o.entry_id is not null as moved from public.project_credit_orders o
    join public.org_memberships m on m.account_id = o.account_id
    where m.org_id = '${organizationId}'::uuid order by o.created_at`);
const SCHEDULING = "Volunteer scheduling";

const browser = await chromium.launch({ headless: true });
let page;

async function reads(testId, expected) {
  const target = page.locator(id(testId));
  await target.filter({ hasText: expected }).waitFor();
}

async function signIn({ email, password }) {
  await page.locator(id("signin-email")).fill(email);
  await page.locator(id("signin-password")).fill(password);
  await page.locator(id("signin-submit")).click();
  await page.waitForURL(`${baseUrl}/home`);
}

const openSettings = async () => {
  await page.locator(id("account-button")).click();
  await page.locator(id("credit-donated")).waitFor();
};
const openProject = (title) =>
  page.locator(id("credit-project")).filter({ hasText: title }).click();

async function move(amount) {
  await page.locator(id("credit-amount")).fill(amount);
  await page.locator(id("credit-move-submit")).click();
}

async function drive(viewport, label) {
  const context = await browser.newContext(viewport);
  page = await context.newPage();
  page.setDefaultTimeout(30_000);
  const shot = (name) => page.screenshot({ path: join(outDir, `${label}-${name}.png`) });
  const before = { ledger: ledger(kitchen).length, orders: orders(kitchen).length };

  await page.goto(`${baseUrl}/sign-in`);
  await signIn(kitchen);
  await openSettings();
  await reads("credit-donated", "$180.00 not yet given to a project");
  assert.equal(await page.locator(id("credit-project")).count(), 2);
  await reads("credit-draft-note", "Food donation log is a draft.");
  await shot("01-settings");
  pass(`${label}: Settings shows $180.00 donated, two posted projects and the draft note`);

  await openProject(SCHEDULING);
  await page.locator(id("credit-amount")).fill("12.50");
  await reads("credit-after-project", "$12.50");
  await reads("credit-after-donated", "$167.50");
  await shot("02-before-the-move");
  await page.locator(id("credit-move-submit")).click();
  await reads("credit-moved", `$12.50 added to ${SCHEDULING}.`);
  await shot("03-credit-added");
  assert.deepEqual(ledger(kitchen).at(-1), {
    kind: "project_allocation",
    project: SCHEDULING,
    amount_micros: 12_500_000,
  });
  pass(`${label}: $12.50 is added, and the ledger has one entry for it`);

  await page.goBack();
  await page.locator(id("credit-project-list")).waitFor();
  await page.reload();
  await openSettings();
  await reads("credit-donated", "$167.50 not yet given to a project");
  await page.locator(id("credit-project")).filter({ hasText: "$12.50 left" }).waitFor();
  pass(`${label}: the browser's Back shows Settings, and the amounts stay after a reload`);

  await openProject(SCHEDULING);
  await page.route(
    "**/functions/v1/move-project-credit",
    async (route) => {
      await route.fetch();
      await route.abort();
    },
    { times: 1 },
  );
  await move("5");
  await reads("credit-moved", `$5.00 added to ${SCHEDULING}.`);
  await reads("credit-project-left", "$17.50");
  assert.equal(ledger(kitchen).length, before.ledger + 2);
  pass(`${label}: a move whose answer is lost is found again and moves the credit once`);

  await page.locator(id("credit-back")).click();
  const answer = Promise.withResolvers();
  await page.route(
    "**/functions/v1/move-project-credit",
    async (route) => {
      await answer.promise;
      await route.continue();
    },
    { times: 1 },
  );
  await openProject(SCHEDULING);
  await move("2");
  await page.locator(id("credit-back")).click();
  await page.locator(id("account-close")).click();
  await page.locator(id("project-draft-continue")).click();
  await page.waitForURL(`${baseUrl}/projects/${kitchen.organizationId}?view=form`);
  await page.locator(id("project-title-input")).waitFor();
  answer.resolve();
  await openSettings();
  await reads("credit-moved", `$2.00 added to ${SCHEDULING}.`);
  await reads("credit-donated", "$160.50 not yet given to a project");
  await shot("04-result-on-another-screen");
  pass(`${label}: a move that ends on another screen shows its result in Settings there`);

  await openProject(SCHEDULING);
  await page.locator(id("credit-back-tab")).click();
  await page.locator(id("credit-quick-amount")).last().click();
  await page.locator(id("credit-move-submit")).click();
  await reads("credit-moved", `$19.50 moved back from ${SCHEDULING}.`);
  await reads("credit-nothing-to-move", "This project has no credit to move back.");
  await shot("05-all-moved-back");
  pass(`${label}: All moves the unused $19.50 back, and nothing is left to move`);

  await page.locator(id("credit-back")).click();
  await page.locator(id("account-close")).click();
  await page.goBack();
  await page.waitForURL(`${baseUrl}/home`);
  await page.locator(id("project-draft-continue")).waitFor();
  await openSettings();
  await page.evaluate(() => {
    window.samePage = true;
  });
  await page.locator(id("account-sign-out")).click();
  await page.locator(id("signed-out-sign-in")).click();
  await signIn(shelter);
  assert.equal(await page.evaluate(() => window.samePage), true);
  await page.locator(id("account-button")).click();
  const first = await page.locator(id("account-dialog")).innerText();
  assert.ok(!first.includes("$180.00") && !first.includes(SCHEDULING), first);
  await reads("credit-donated", "$40.00 not yet given to a project");
  await page.locator(id("credit-project")).filter({ hasText: "Bed bookings" }).waitFor();
  assert.equal(await page.locator(id("credit-project")).count(), 1);
  await shot("06-another-organisation");
  pass(
    `${label}: after sign-out, another organisation signs in with no reload and sees only its own credit`,
  );

  const added = ledger(kitchen).slice(before.ledger);
  assert.deepEqual(
    added.map((entry) => entry.amount_micros),
    [12_500_000, 5_000_000, 2_000_000, -19_500_000],
  );
  const made = orders(kitchen).slice(before.orders);
  assert.deepEqual(
    made.map((order) => order.moved),
    [true, true, true, true],
  );
  rows.push({ label, added, orders: made });
  await context.close();
}

try {
  await drive({ viewport: { width: 1280, height: 900 } }, "desktop");
  await drive({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }, "phone");
} catch (error) {
  await page?.screenshot({ path: join(outDir, "failure.png") });
  throw error;
} finally {
  writeFileSync(join(outDir, "rows.json"), JSON.stringify(rows, null, 2));
  await browser.close();
}
