import { chromium, type Browser, type Frame, type Page } from "playwright-core";

const HOST = `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="frame-src 'none'"><meta name="viewport" content="width=device-width"><style>body{margin:0}iframe{border:0;width:100vw;height:100vh;display:block}</style></head>
<body><script>window.told=[];addEventListener("message",(event)=>window.told.push(event.data))</script></body></html>`;

const PLATFORM = "https://platform.example/";

export type Phone = {
  page: Page;
  frame: Frame;
  errors: string[];
  requests: string[];
  look: () => Promise<{ outline: string; image: string }>;
  tap: (el: string) => Promise<{ outline: string; image: string }>;
  told: () => Promise<Record<string, unknown>[]>;
};

export async function openPhone(
  browser: Browser,
  html: string,
  prepare?: (page: Page) => Promise<unknown>,
): Promise<Phone> {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors: string[] = [];
  const requests: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("request", (request) => requests.push(request.url()));
  await page.route(PLATFORM, (route) => route.fulfill({ contentType: "text/html", body: HOST }));
  await prepare?.(page);
  await page.goto(PLATFORM);
  await page.evaluate((text) => {
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.srcdoc = text;
    document.body.append(frame);
  }, html);
  const frame = await (await page.waitForSelector("iframe")).contentFrame();
  if (!frame) throw new Error("The preview frame did not open.");
  await frame
    .waitForSelector("[data-el]", { timeout: 10_000 })
    .catch(() => errors.push("Nothing was drawn."));

  const look = async () => {
    await page.waitForTimeout(100);
    const parts = await frame.$$eval("[data-el]", (all) =>
      all
        .map((node) => {
          const own = [...node.childNodes]
            .filter((child) => child.nodeType === 3)
            .map((child) => child.textContent)
            .join("")
            .trim();
          const kind =
            node.tagName === "BUTTON"
              ? (node as HTMLButtonElement).disabled
                ? "button, off"
                : "button"
              : node.tagName === "LABEL"
                ? "field"
                : "";
          return kind || own
            ? `[${node.getAttribute("data-el")}]${kind ? ` (${kind})` : ""} ${kind ? (node as HTMLElement).innerText.replace(/\s+/g, " ") : own}`
            : "";
        })
        .filter(Boolean),
    );
    return {
      outline: `What is on the screen:\n${parts.join("\n")}`,
      image: (await page.screenshot()).toString("base64"),
    };
  };
  return {
    page,
    frame,
    errors,
    requests,
    look,
    tap: async (el) => {
      const part = frame.locator(`[data-el="${el.replaceAll('"', "")}"]`).first();
      const tapped = await part.tap({ timeout: 2_000 }).then(
        () => true,
        () => false,
      );
      const now = await look();
      return tapped
        ? now
        : { ...now, outline: `Nothing happened: "${el}" could not be tapped.\n${now.outline}` };
    },
    told: () =>
      page.evaluate(() => (window as unknown as { told: Record<string, unknown>[] }).told),
  };
}

export const openBrowser = () =>
  chromium.launch({ executablePath: "/opt/pw-browsers/chromium_headless_shell" });
