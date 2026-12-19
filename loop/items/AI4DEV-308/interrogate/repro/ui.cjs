const { chromium } = require("playwright");
const seed = require("./seed.json");

const APP = process.env.APP ?? "http://127.0.0.1:4720";
const storageKey = `sb-${new URL(seed.apiUrl).hostname.split(".")[0]}-auth-token`;
const prdPath = `/projects/${seed.org}/${seed.prd}`;
const designPath = `/projects/${seed.org}/${seed.design}`;
const { execSync } = require("node:child_process");
const email = (who) =>
  execSync(`psql postgresql://postgres:postgres@127.0.0.1:44322/postgres -Atc "select email from auth.users where id = '${seed.accounts[who].accountId}'"`).toString().trim();

async function session(who) {
  const res = await fetch(`${seed.apiUrl}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: { apikey: seed.anonKey, "Content-Type": "application/json" },
    body: JSON.stringify({ email: email(who), password: seed.password }),
  });
  return res.json();
}

async function context(browser, who = null, viewport = { width: 1280, height: 800 }) {
  return browser.newContext({
    viewport,
    ...(who
      ? { storageState: { cookies: [], origins: [{ origin: APP, localStorage: [{ name: storageKey, value: JSON.stringify(await session(who)) }] }] } }
      : {}),
  });
}

async function passwordSignIn(page, who = "ngo-admin") {
  await page.fill("#signin-email", email(who));
  await page.fill("#signin-password", seed.password);
  await page.click('[data-testid="signin-submit"]');
}

const probes = {
  async oauth(browser) {
    for (const provider of ["github", "google"]) {
      const ctx = await context(browser);
      const page = await ctx.newPage();
      let authorize = null;
      await page.route("**/auth/v1/authorize*", (route) => { authorize = route.request().url(); return route.abort(); });
      await page.goto(`${APP}${prdPath}`);
      await page.click('[data-testid="header-sign-in"]');
      await page.click('[data-testid="placeholder-back"]');
      await page.waitForURL(/\/sign-in/);
      await page.click(`[data-testid="signin-${provider}"]`);
      await page.waitForTimeout(1500);
      const to = new URL(new URL(authorize).searchParams.get("redirect_to"));
      console.log(`${provider} redirect_to=${to.pathname}${to.search} project return preserved=${to.searchParams.get("return") === prdPath}`);
      await ctx.close();
    }
    const ctx = await context(browser, "ngo-admin");
    const page = await ctx.newPage();
    await page.goto(`${APP}/sign-in?return=${encodeURIComponent(prdPath)}`);
    await page.waitForTimeout(4000);
    console.log(`signed-in browser arriving at /sign-in?return=<project> lands on project=${new URL(page.url()).pathname === prdPath}`);
    await ctx.close();
  },
  async returns(browser) {
    for (const [label, raw] of [
      ["tab", "/%09/evil.example/pwn"],
      ["lf", "/%0a/evil.example/pwn"],
      ["cr", "/%0d/evil.example/pwn"],
      ["tab-backslash", "/%09%5cevil.example/pwn"],
      ["double-slash", "%2F%2Fevil.example%2Fpwn"],
      ["self-return", "%2Fsign-in"],
      ["project", encodeURIComponent(prdPath)],
    ]) {
      const ctx = await context(browser);
      const page = await ctx.newPage();
      await page.goto(`${APP}/sign-in?return=${raw}`);
      await passwordSignIn(page);
      await page.waitForTimeout(3000);
      const main = (await page.locator("body").innerText()).replace(/\s+/g, " ").trim().slice(0, 40);
      console.log(`${label.padEnd(14)} landed=${new URL(page.url()).pathname} body="${main}"`);
      await ctx.close();
    }
  },
  async back(browser) {
    const ctx = await context(browser);
    const page = await ctx.newPage();
    await page.goto(`${APP}/`);
    await page.goto(`${APP}${prdPath}`);
    await page.click('[data-testid="header-sign-in"]');
    await page.click('[data-testid="placeholder-back"]');
    await page.waitForURL(/\/sign-in/);
    await passwordSignIn(page);
    await page.waitForSelector('[data-testid="workspaces"]', { timeout: 15000 });
    console.log(`signed in, back on project=${new URL(page.url()).pathname === prdPath}`);
    for (const press of [1, 2]) {
      await page.goBack();
      await page.waitForTimeout(2500);
      console.log(`after browser Back ${press}: ${new URL(page.url()).pathname}`);
    }
    await ctx.close();
  },
  async preview(browser) {
    const ctx = await context(browser, "ngo-admin");
    const page = await ctx.newPage();
    await page.goto(`${APP}${prdPath}`);
    await page.click('[data-testid="discovery-brief-open"]');
    await page.waitForTimeout(1000);
    console.log(`NGO own view brief: path=${new URL(page.url()).pathname.split("/")[1]} hash=${new URL(page.url()).hash}`);
    await page.goto(`${APP}${prdPath}`);
    await page.click('[data-testid="public-preview-open"]');
    await page.waitForSelector('[data-testid="public-preview-notice"]');
    await page.click('[data-testid="discovery-brief-open"]');
    await page.waitForTimeout(1000);
    console.log(`NGO public-preview brief: path=${new URL(page.url()).pathname.split("/")[1]} hash=${new URL(page.url()).hash} brief placeholder=${await page.locator('[data-testid="placeholder-dialog"]').count() > 0}`);
    await ctx.close();
    const anon = await (await context(browser)).newPage();
    await anon.goto(`${APP}${prdPath}`);
    await anon.click('[data-testid="discovery-brief-open"]');
    await anon.waitForTimeout(1000);
    console.log(`signed-out brief: path=${new URL(anon.url()).pathname.split("/")[1]} brief placeholder=${await anon.locator('[data-testid="placeholder-dialog"]').count() > 0}`);
  },
  async publicList(browser) {
    for (const [who, viewport] of [
      [null, "desktop"], ["ngo-admin", "desktop"], ["other-ngo-admin", "desktop"], ["platform-admin", "desktop"], ["no-role", "desktop"],
      ["other-ngo-admin", "phone"], ["platform-admin", "phone"],
    ]) {
      const ctx = await context(browser, who, viewport === "phone" ? { width: 390, height: 844 } : undefined);
      const page = await ctx.newPage();
      const failed = [];
      page.on("response", (r) => { if (r.url().includes("/functions/v1/") && r.status() >= 400) failed.push(`${r.status()} ${new URL(r.url()).pathname}`); });
      await page.goto(`${APP}${prdPath}`);
      await page.click(viewport === "phone" ? '[data-testid="header-back"]' : '[data-testid="nav-public-list"]');
      await page.waitForTimeout(2500);
      const body = (await page.locator("body").innerText()).replace(/\s+/g, " ");
      const outcome = /not available right now/.test(body) ? "ERROR" : /Projects looking for help/.test(body) ? "public list" : (await page.locator('[data-testid="placeholder-dialog"]').count()) > 0 ? "placeholder" : "other";
      console.log(`${String(who ?? "signed-out").padEnd(16)} ${viewport.padEnd(7)} url=${new URL(page.url()).pathname}${new URL(page.url()).search} failed=${JSON.stringify(failed)} outcome=${outcome}`);
      await ctx.close();
    }
  },
  async spa(browser) {
    const ctx = await context(browser);
    const page = await ctx.newPage();
    await page.goto(`${APP}${prdPath}`);
    await page.waitForSelector('[data-testid="project-title"]');
    const first = await page.locator('[data-testid="project-title"]').innerText();
    await page.evaluate((next) => { window.history.pushState({}, "", next); window.dispatchEvent(new PopStateEvent("popstate")); }, designPath);
    await page.waitForTimeout(2500);
    const second = await page.locator('[data-testid="project-title"]').innerText();
    console.log(`url=${new URL(page.url()).pathname === designPath ? "second project" : page.url()} first title="${first}" title now="${second}" stale=${first === second}`);
    await ctx.close();
  },
};

(async () => {
  const browser = await chromium.launch();
  try {
    for (const name of process.argv.slice(2)) {
      console.log(`== ${name}`);
      await probes[name](browser);
    }
  } finally {
    await browser.close();
  }
})().catch((error) => { console.error(error); process.exitCode = 1; });
