// @ts-nocheck
// Bun's chromium.launch hangs on this machine. Node owns the browser and answers JSON lines.

import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const load = createRequire(fileURLToPath(new URL('../../../package.json', import.meta.url)));
const { chromium } = load('playwright-core');

const LOCATOR_TIMEOUT_MS = 5_000;
const NAVIGATION_TIMEOUT_MS = 15_000;

let browser;
const pages = new Map();
let next = 1;
let queue = Promise.resolve();

function enqueue(job) {
  const run = queue.then(job, job);
  queue = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

function reply(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

function entry(pageId) {
  const found = pages.get(pageId);
  if (!found) throw new Error(`no open page ${pageId}`);
  return found;
}

function locate(page, chain) {
  if (!Array.isArray(chain) || chain.length === 0) throw new Error('a locator needs at least one step');
  let loc = page;
  for (const step of chain) {
    const exact = step.exact !== false;
    if (typeof step.testId === 'string') {
      loc = loc.getByTestId(step.testId);
      if (typeof step.text === 'string') loc = loc.filter({ hasText: step.text });
    } else if (typeof step.role === 'string') {
      loc = loc.getByRole(step.role, { name: step.name, exact });
    } else if (typeof step.text === 'string') {
      loc = loc.getByText(step.text, { exact });
    } else {
      throw new Error('a locator step needs a testId, a role, or text');
    }
    if (step.position === 'last') loc = loc.last();
    else if (typeof step.position === 'number') loc = loc.nth(step.position);
  }
  return loc;
}

const ops = {
  async launch() {
    browser ??= await chromium.launch({ headless: true });
    return null;
  },
  async open({ url, viewport, phone, colorScheme, probe, storageState }) {
    if (!browser) throw new Error('the browser is not launched');
    if (typeof url !== 'string' || url.length === 0) throw new Error('open needs a url');
    const context = await browser.newContext({
      viewport,
      isMobile: phone === true,
      hasTouch: phone === true,
      colorScheme: colorScheme === 'dark' ? 'dark' : 'light',
      storageState,
    });
    const calls = [];
    if (typeof probe === 'string' && probe.length > 0) {
      await context.exposeFunction(probe, (kind) => {
        calls.push(String(kind));
      });
    }
    const page = await context.newPage();
    page.setDefaultTimeout(LOCATOR_TIMEOUT_MS);
    page.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);
    // A phone context can still report a fine pointer. The drop area is only for a fine pointer.
    if (phone === true) {
      await page.addInitScript(() => {
        const native = window.matchMedia.bind(window);
        window.matchMedia = (query) => {
          if (query === '(pointer: fine)') {
            const real = native(query);
            return {
              matches: false,
              media: query,
              onchange: null,
              addListener: real.addListener.bind(real),
              removeListener: real.removeListener.bind(real),
              addEventListener: real.addEventListener.bind(real),
              removeEventListener: real.removeEventListener.bind(real),
              dispatchEvent: real.dispatchEvent.bind(real),
            };
          }
          return native(query);
        };
      });
    }
    const id = next++;
    const found = { page, context, calls, popups: 0 };
    context.on('page', () => {
      found.popups += 1;
    });
    pages.set(id, found);
    try {
      await page.goto(url, { waitUntil: 'load' });
    } catch (error) {
      pages.delete(id);
      await context.close();
      throw error;
    }
    return id;
  },
  async tab({ page, url }) {
    const { context, calls } = entry(page);
    const opened = await context.newPage();
    opened.setDefaultTimeout(LOCATOR_TIMEOUT_MS);
    opened.setDefaultNavigationTimeout(NAVIGATION_TIMEOUT_MS);
    const id = next++;
    pages.set(id, { page: opened, context, calls, popups: 0 });
    await opened.goto(url, { waitUntil: 'load' });
    return id;
  },
  async click({ page, chain, at }) {
    await locate(entry(page).page, chain).click(at ? { position: at } : undefined);
    return null;
  },
  async fill({ page, chain, text }) {
    await locate(entry(page).page, chain).fill(String(text ?? ''));
    return null;
  },
  async press({ page, chain, key }) {
    await locate(entry(page).page, chain).press(String(key));
    return null;
  },
  async text({ page, chain, timeout }) {
    const timeoutMs = typeof timeout === 'number' ? timeout : LOCATOR_TIMEOUT_MS;
    return locate(entry(page).page, chain).innerText({ timeout: timeoutMs });
  },
  async count({ page, chain }) {
    return locate(entry(page).page, chain).count();
  },
  async visible({ page, chain }) {
    return locate(entry(page).page, chain).isVisible();
  },
  async box({ page, chain }) {
    return locate(entry(page).page, chain).boundingBox();
  },
  async attribute({ page, chain, name }) {
    return locate(entry(page).page, chain).getAttribute(String(name));
  },
  async style({ page, chain, name }) {
    return locate(entry(page).page, chain).evaluate((element, prop) => {
      return getComputedStyle(element).getPropertyValue(prop);
    }, String(name));
  },
  async scroll({ page, chain, top }) {
    await locate(entry(page).page, chain).evaluate((element, scrollTop) => {
      element.scrollTop = scrollTop;
    }, Number(top ?? 0));
    return null;
  },
  async scrollIntoView({ page, chain }) {
    await locate(entry(page).page, chain).scrollIntoViewIfNeeded();
    return null;
  },
  async aria({ page, chain }) {
    return locate(entry(page).page, chain).ariaSnapshot();
  },
  async scrollPage({ page, x, y }) {
    return entry(page).page.evaluate(
      ([left, top]) => {
        window.scrollTo(left, top);
        return { scrollX: window.scrollX, scrollY: window.scrollY, scrollWidth: document.documentElement.scrollWidth };
      },
      [Number(x ?? 0), Number(y ?? 0)],
    );
  },
  async popups({ page }) {
    return entry(page).popups;
  },
  async focused({ page, chain }) {
    return locate(entry(page).page, chain).evaluate((element) => element === document.activeElement);
  },
  async value({ page, chain }) {
    return locate(entry(page).page, chain).inputValue();
  },
  async setFiles({ page, chain, files }) {
    const payload = (Array.isArray(files) ? files : []).map((file) => ({
      name: String(file.name),
      mimeType: String(file.mimeType),
      buffer: Buffer.from(String(file.base64 ?? ''), 'base64'),
    }));
    const root = locate(entry(page).page, chain);
    const nested = root.locator('input[type=file]');
    if ((await nested.count()) > 0) {
      await nested.first().setInputFiles(payload);
      return null;
    }
    const dialogInput = entry(page).page.locator('[role=dialog] input[type=file]');
    if ((await dialogInput.count()) > 0) {
      await dialogInput.first().setInputFiles(payload);
      return null;
    }
    await root.setInputFiles(payload);
    return null;
  },
  async resize({ page, viewport }) {
    await entry(page).page.setViewportSize(viewport);
    return null;
  },
  async screenshot({ page }) {
    const buffer = await entry(page).page.screenshot({ fullPage: false, type: 'png' });
    return buffer.toString('base64');
  },
  async modelCalls({ page }) {
    return entry(page).calls.slice();
  },
  async reload({ page, after }) {
    const target = entry(page).page;
    const waits = [];
    if (after) {
      let left = Infinity;
      target.once('framenavigated', () => {
        left = after.responses;
      });
      waits.push(
        target.waitForResponse(
          (response) => response.request().method() === 'POST' && response.url().endsWith(after.path) && --left === 0,
          { timeout: 15_000 },
        ),
      );
    }
    await Promise.all([...waits, target.reload({ waitUntil: 'load' })]);
    return null;
  },
  async back({ page }) {
    await entry(page).page.goBack({ waitUntil: 'commit' });
    return null;
  },
  async forward({ page }) {
    await entry(page).page.goForward({ waitUntil: 'commit' });
    return null;
  },
  async go({ page, delta }) {
    await entry(page).page.evaluate((steps) => history.go(steps), delta);
    return null;
  },
  async url({ page }) {
    return entry(page).page.url();
  },
  async installClock({ page }) {
    await entry(page).page.clock.install();
    return null;
  },
  async fastForward({ page, ms }) {
    await entry(page).page.clock.fastForward(Number(ms));
    return null;
  },
  async close({ page }) {
    const found = pages.get(page);
    if (!found) return null;
    pages.delete(page);
    await found.context.close();
    return null;
  },
  async shutdown() {
    const open = [...pages.values()];
    pages.clear();
    for (const found of open) {
      await found.context.close();
    }
    await browser?.close();
    browser = undefined;
    return null;
  },
};

createInterface({ input: process.stdin }).on('line', (line) => {
  if (line.trim().length === 0) return;
  enqueue(async () => {
    let id = null;
    try {
      const message = JSON.parse(line);
      id = message.id;
      const run = ops[message.op];
      if (!run) throw new Error(`unknown screen command ${message.op}`);
      const value = await run(message.args ?? {});
      reply({ id, ok: true, value });
    } catch (error) {
      reply({ id, ok: false, error: error instanceof Error ? error.message : String(error) });
    }
  });
});

process.stdin.on('end', () => {
  queue.then(() => process.exit(0));
});
