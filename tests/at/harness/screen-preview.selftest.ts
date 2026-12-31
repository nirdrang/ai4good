import { createSocket } from "node:dgram";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { chromium, type Browser, type FrameLocator, type Page } from "playwright-core";
import { build, type Rollup } from "vite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import {
  previewPage,
  uncheckedPage,
  type PreviewInput,
} from "../../../supabase/functions/_shared/screens/page.ts";
import { screenProblems } from "../../../supabase/functions/_shared/screens/source.ts";
import { eventually } from "./screen.ts";
import { runtimeFile } from "./generate-screens-kit.ts";

vi.mock("@tanstack/react-start/server-entry", () => ({
  default: {
    fetch: () =>
      new Response(
        `<!doctype html><title>Platform</title><style>body{margin:0}#root{height:100vh}iframe{width:100%;height:100%;border:0}</style><div id="root"></div><script type="module" src="/host.js"></script>`,
        { headers: { "content-type": "text/html" } },
      ),
  },
}));

const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const PLATFORM = "https://platform.example/";
const OUTSIDE = "https://outside.example/";
const HOST_ID = `${ROOT}host.js`;
const HOST = `
import { createElement } from "react";
import { createRoot } from "react-dom/client";
import { ScreenPreview } from "${ROOT}src/components/screen-preview/ScreenPreview.tsx";
const root = createRoot(document.getElementById("root"));
window.told = [];
window.show = (html, pointing) => root.render(createElement(ScreenPreview, {
  html, pointing, title: "Preview",
  onScreen: (screen) => window.told.push({ screen }),
  onPoint: (part) => window.told.push({ part }),
}));`;

type Server = {
  default: { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> };
};
type Told = { screen: string } | { part: { screen: string; el: string } };
type HostWindow = { told: Told[]; show: (html: string, pointing: boolean) => void };

let browser: Browser;
let hostScript: string;

beforeAll(async () => {
  const [bundle] = (await build({
    root: ROOT,
    configFile: false,
    logLevel: "error",
    define: { "process.env.NODE_ENV": '"production"' },
    esbuild: { jsx: "automatic", jsxDev: false },
    plugins: [
      {
        name: "host",
        resolveId: (id) => (id === HOST_ID ? id : null),
        load: (id) => (id === HOST_ID ? HOST : null),
      },
    ],
    build: { write: false, lib: { entry: HOST_ID, formats: ["es"] } },
  })) as Rollup.RollupOutput[];
  hostScript = bundle!.output[0].code;
  browser = await chromium.launch({ headless: true });
}, 60_000);
afterAll(() => browser?.close());

type Opened = {
  page: Page;
  frame: FrameLocator;
  outside: string[];
  told: () => Promise<Told[]>;
  point: (on: boolean) => Promise<void>;
};

async function open(html: string, from = browser): Promise<Opened> {
  const { default: server } = await vi.importActual<Server>("../../../src/server.ts");
  const page = await from.newPage({ viewport: { width: 390, height: 844 } });
  const outside: string[] = [];
  await page.route(PLATFORM, async (route) => {
    const response = await server.fetch(new Request(PLATFORM), {}, {});
    await route.fulfill({
      headers: Object.fromEntries(response.headers),
      body: await response.text(),
    });
  });
  await page.route(`${PLATFORM}host.js`, (route) =>
    route.fulfill({ contentType: "text/javascript", body: hostScript }),
  );
  await page.route(`${OUTSIDE}**`, (route) => {
    outside.push(route.request().url());
    return route.fulfill({
      headers: { "access-control-allow-origin": "*" },
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    });
  });
  await page.goto(PLATFORM);
  const show = (pointing: boolean) =>
    page.evaluate(([text, on]) => (window as unknown as HostWindow).show(text, on), [
      html,
      pointing,
    ] as const);
  await show(false);
  return {
    page,
    frame: page.frameLocator("iframe"),
    outside,
    told: () => page.evaluate(() => (window as unknown as HostWindow).told),
    point: show,
  };
}

const LIST = `import { Button, Card, Field, Screen, Text, useNav, useShared } from "./kit";
import { shifts } from "./data";
export default function List() {
  const nav = useNav();
  const [name, setName] = useShared("name", "");
  return (
    <Screen el="list" title="Shifts">
      <Field el="name" label="Your name" value={name} onChange={setName} />
      {shifts.map((shift) => (
        <Card key={shift.id} el={"shift-" + shift.id} onTap={() => nav.go("details", { id: shift.id })}>
          <Text el={"text-" + shift.id}>{shift.name}</Text>
        </Card>
      ))}
      <Button el="full" disabled onTap={() => nav.go("details")}>Full</Button>
      <Button el="old" onTap={() => nav.go("old")}>Old</Button>
      <Button el="next" onTap={() => nav.go("next")}>Next</Button>
      <Button el="broken" onTap={() => nav.go("broken")}>Broken</Button>
    </Screen>
  );
}`;
const DETAILS = `import { Screen, Text, useNav, useShared } from "./kit";
import { shifts } from "./data";
export default function Details() {
  const { params } = useNav();
  const [name] = useShared("name", "");
  const shift = shifts.find((one) => one.id === params.id);
  return <Screen el="details" title="Details"><Text el="who">{name + " takes " + shift?.name}</Text></Screen>;
}`;
const FLOW: PreviewInput = {
  start: "list",
  screens: [
    { key: "list", title: "Shifts", source: LIST },
    { key: "details", title: "Details", source: DETAILS },
    {
      key: "broken",
      title: "Broken </script> <!-- screen",
      source: `const all: string[] = []; export default function Broken() { return all[0].length; }`,
    },
  ],
  missing: { old: "removed", next: "drafting" },
  dataSource: `export const shifts: { id: string; name: string }[] = [{ id: "a", name: "Morning" }, { id: "b", name: "Evening </script> shift" }];`,
};

describe("the preview", () => {
  it("has a built kit that matches its source", async () => {
    const built = readFileSync(
      new URL("../../../supabase/functions/_shared/screens/runtime.gen.ts", import.meta.url),
      "utf8",
    );
    expect(
      built.replaceAll("\r\n", "\n") === (await runtimeFile()),
      "run bun run screens:kit",
    ).toBe(true);
  });

  it("moves between screens and keeps shared state", async () => {
    expect(
      screenProblems(LIST, ["list", "details", "old", "next", "broken"], FLOW.dataSource),
    ).toEqual([]);
    const { page, frame, told } = await open(await previewPage(FLOW));
    await frame.getByLabel("Your name").fill("Dana");
    await frame.getByRole("button", { name: "Evening" }).press("Enter");
    await expect
      .poll(() => frame.locator('[data-el="who"]').innerText())
      .toBe("Dana takes Evening </script> shift");
    await frame.getByRole("button", { name: "Back" }).click();
    await expect.poll(() => frame.getByLabel("Your name").inputValue()).toBe("Dana");
    await expect
      .poll(told)
      .toEqual([{ screen: "list" }, { screen: "details" }, { screen: "list" }]);
    await page.close();
  });

  it("says why a link opens nothing, and shows a plain line for a screen with an error", async () => {
    const { page, frame, told } = await open(await previewPage(FLOW));
    await frame.getByRole("button", { name: "Old" }).click();
    await expect
      .poll(() => frame.getByRole("status").innerText())
      .toBe("This screen was removed from the list.");
    await frame.getByRole("button", { name: "Next" }).click();
    await expect
      .poll(() => frame.getByRole("status").innerText())
      .toBe("This screen is not drawn yet.");
    await expect.poll(told).toEqual([{ screen: "list" }]);
    await frame.getByRole("button", { name: "Broken" }).click();
    await frame.getByText("This screen has an error and cannot be shown.").waitFor();
    await frame.getByRole("button", { name: "Back" }).click();
    await frame.getByRole("heading", { name: "Shifts" }).waitFor();
    await page.close();
  });

  it("gives the part that the next tap marks, and does not press it", async () => {
    const { page, frame, told, point } = await open(await previewPage(FLOW));
    await expect.poll(told).toEqual([{ screen: "list" }]);
    await point(true);
    await frame.locator("[data-pointing]").waitFor();
    await frame.getByText("Morning").click();
    await eventually("the part arrives", told, (all) => all.length === 2);
    expect((await told())[1]).toEqual({ part: { screen: "list", el: "text-a" } });
    await point(false);
    await point(true);
    await frame.locator("[data-pointing]").waitFor();
    await frame.getByRole("button", { name: "Full" }).click({ force: true });
    await eventually("the second part arrives", told, (all) => all.length === 3);
    expect((await told())[2]).toEqual({ part: { screen: "list", el: "full" } });
    await frame.getByText("Morning").click();
    await frame.getByRole("heading", { name: "Details" }).waitFor();
    await page.close();
  });

  it("runs each way to import, export and name a value", async () => {
    const { page, frame } = await open(
      await previewPage({
        start: "ways",
        screens: [
          {
            key: "ways",
            title: "Ways",
            source: `import word, { shown, three as third, four, five } from "./data"
import { Screen, Text } from "./kit"
const late = [() => word]
import * as all from "./data"
[0].length
const name = "three"
const { [name]: again } = all as any
export default () => <Screen el="ways" title="Ways"><Text el="said">{[late[0]()[0], shown, third, four, five(), again, all[(name, "four")]].join(" ")}</Text></Screen>`,
          },
        ],
        missing: {},
        dataSource: `const hidden = "one"
export { hidden as shown }
export default ["two"]
export const { three, list: [four] } = { three: "three", list: ["four"] }
export function five() { return "five" }`,
      }),
    );
    await expect
      .poll(() => frame.locator('[data-el="said"]').innerText())
      .toBe("two one three four five three four");
    await page.close();
  });

  it("opens once, and a new drawing opens and points in its own frame", async () => {
    const { page, frame, told } = await open(await previewPage(FLOW));
    await expect.poll(told).toEqual([{ screen: "list" }]);
    const [, inner] = page.frames();
    const loaded = page.waitForEvent("framenavigated");
    await inner!.evaluate(() => {
      window.location.href = "about:srcdoc";
    });
    await loaded;
    await page.waitForTimeout(500);
    expect(await frame.locator("main").count()).toBe(0);
    expect(await told()).toEqual([{ screen: "list" }]);

    const next = await previewPage({ ...FLOW, start: "details" });
    await page.evaluate((html) => (window as unknown as HostWindow).show(html, true), next);
    await frame.getByRole("heading", { name: "Details" }).waitFor();
    await frame.locator("[data-pointing]").waitFor();
    await page.close();
  });

  it("has targets of at least 44 pixels", async () => {
    const { page, frame } = await open(await previewPage(FLOW));
    await frame.getByRole("heading", { name: "Shifts" }).waitFor();
    for (const target of await frame.locator("button, input").all())
      expect((await target.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await page.close();
  });

  it("takes messages from its own frame only", async () => {
    const { page, told } = await open(await previewPage(FLOW));
    await expect.poll(told).toEqual([{ screen: "list" }]);
    await page.evaluate(() => window.postMessage({ type: "screen", screen: "details" }, "*"));
    await page.evaluate(
      () =>
        new Promise<void>((done) => {
          addEventListener("message", () => done(), { once: true });
          window.postMessage({}, "*");
        }),
    );
    expect(await told()).toEqual([{ screen: "list" }]);
    await page.close();
  });
});

describe("a screen that", () => {
  const FIRST = `import { Button, Screen, useNav } from "./kit";
export default function First() {
  const nav = useNav();
  return <Screen el="first" title="First"><Button el="on" onTap={() => nav.go("second")}>Go on</Button></Screen>;
}`;
  const second = (body: string, before = "") => `import { useReducer, useState } from "react";
import { Button, Card, Choice, Field, Screen, Text, useNav, useShared } from "./kit";
${before}
export default function Second() { ${body} }`;
  const goOn = async (source: string) => {
    const opened = await open(
      await previewPage({
        start: "first",
        screens: [
          { key: "first", title: "First", source: FIRST },
          { key: "second", title: "Second", source },
        ],
        missing: {},
        dataSource: "",
      }),
    );
    await opened.frame.getByRole("button", { name: "Go on" }).click();
    return opened;
  };
  const fine = `return <Screen el="second" title="Second" />;`;

  it.each([
    ["breaks a rule", second(fine, "window;")],
    ["cannot be read", second(fine, "const a = ;")],
    [
      "has a sign that ends a script",
      second(fine, "const a = 1; const b = a </script/.lastIndex;"),
    ],
    ["has text that is no text", second(fine, `const a = "\0\ud800";`)],
    ["has the start of a comment", second(fine, "const a = 1; let b = 2; const c = a <!--b;")],
    [
      "is nested deeply",
      second(fine, `const a = 1; const b = ${"-(".repeat(900)}a${")".repeat(900)};`),
    ],
    ["makes a refused name", second(`const name = "con" + "structor"; return [][name].name;`)],
    [
      "takes a refused name",
      second(`const name = "con" + "structor"; const { [name]: a } = []; return a.name;`),
    ],
    [
      "shares a refused name",
      second(`const [a] = useShared<any>("__proto__", null); return a.toString();`),
    ],
    ["changes the language", second(`(Math as any).max = () => 1; ${fine}`)],
    [
      "copies a part",
      second(`const part: any = <Text el="a">A</Text>; return { ...part, type: "label" } as any;`),
    ],
    ["makes a part by hand", second(`return { type: "label", props: { children: "A" } } as any;`)],
  ])("%s shows the error line, and the flow goes on", async (_name, source) => {
    const { page, frame } = await goOn(source);
    await frame.getByText("This screen has an error and cannot be shown.").waitFor();
    expect(await frame.locator("label").count()).toBe(0);
    await frame.getByRole("button", { name: "Back" }).click();
    await frame.getByRole("heading", { name: "First" }).waitFor();
    await page.close();
  });

  it("changes what it got still goes back", async () => {
    const { page, frame } = await goOn(
      second(`const nav: any = useNav(); const [said, say] = useState("waiting");
nav.back = (...all: unknown[]) => say("back " + all.length);
return <Screen el="second" title="Second"><Text el="said">{said}</Text></Screen>;`),
    );
    await frame.getByRole("button", { name: "Back" }).click();
    await expect.poll(() => frame.locator('[data-el="said"]').innerText()).toBe("back 0");
    await page.close();
  });

  it("asks what a tap gives gets only its own values", async () => {
    const { page, frame } = await goOn(
      second(`const [said, add] = useReducer((all: string[], one: string) => [...all, one], []);
const tell = (name: string) => (...all: unknown[]) => add(name + JSON.stringify(all));
const one = { id: "b", label: "Pick" };
const options: any = { length: 1, 0: one, map: (make: any) => [make(one), add("map")] };
return (
  <Screen el="second" title="Second">
    <Button el="button" onTap={tell("button")}>Press</Button>
    <Card el="card" onTap={tell("card")}><Text el="card-text">Open</Text></Card>
    <Choice el="choice" options={options} value="a" onPick={tell("choice")} />
    <Field el="field" label="Name" value="" onChange={tell("field")} />
    <Text el="said">{said.join(" ")}</Text>
  </Screen>
);`),
    );
    await frame.getByRole("button", { name: "Press" }).click();
    await frame.getByRole("button", { name: "Open" }).click();
    await frame.getByRole("button", { name: "Pick" }).click();
    await frame.getByLabel("Name").fill("Dana");
    await expect
      .poll(() => frame.locator('[data-el="said"]').innerText())
      .toBe('button[] card[] choice["b"] field["Dana"]');
    await page.close();
  });
});

describe.each(["chromium-headless-shell", "chromium"])("in %s the page itself stops", (channel) => {
  const PORT = 18_998;
  const calls = createSocket("udp4");
  let packets = 0;
  let own: Browser;
  beforeAll(async () => {
    own = await chromium.launch({ headless: true, channel });
    calls.on("message", () => (packets += 1));
    await new Promise<void>((ready) => calls.bind(PORT, "127.0.0.1", ready));
  });
  afterAll(async () => {
    calls.close();
    await own?.close();
  });

  it("an outside file, by its policies alone", async () => {
    const html = await previewPage(FLOW);
    const policies = html.match(/<meta http-equiv[^>]*>/g)!.join("");
    const hash = html.match(/sha256-[^']+/)![0];
    const { page, frame, outside } = await open(
      `${policies}<script crossorigin integrity="${hash}" src="${OUTSIDE}a.js"></script><p>Ready</p>`,
      own,
    );
    await frame.getByText("Ready").waitFor();
    expect(outside).toEqual([]);
    await page.close();
  });

  const call = (from: string) =>
    `const line = new ${from}.RTCPeerConnection({ iceServers: [{ urls: "turn:127.0.0.1:${PORT}?transport=udp", username: "a", credential: "b" }] }); line.createDataChannel("a"); await line.setLocalDescription(await line.createOffer());`;
  const nested = (html: string) =>
    `const inner = document.createElement("iframe"); inner.srcdoc = '<div id="root"></div>' + ${html}; document.body.append(inner);`;

  it.each([
    ["a call", call("window"), "refused"],
    [
      "a call from a new frame",
      `const inner = document.createElement("iframe"); document.body.append(inner); ${call("inner.contentWindow")}`,
      "refused",
    ],
    [
      "a call from a nested page",
      nested(`"<script>(async () => {" + ${JSON.stringify(call("window"))} + "})()</scr" + "ipt>"`),
      "refused",
    ],
    [
      "a call from a nested copy of the page script",
      `if (window.parent !== window.top) { ${call("window")} } ${nested(`document.querySelector("script").outerHTML`)}`,
      "refused",
    ],
    [
      "text that ends a script",
      `const text = "</SCRIPT><b>out</b>"; if (!document.querySelector("b")) throw new Error(text);`,
      "refused",
    ],
    ["a request", `await fetch("${OUTSIDE}a");`, "refused"],
    [
      "a picture",
      `await new Promise((yes, no) => { const picture = new Image(); picture.onload = yes; picture.onerror = no; picture.src = "${OUTSIDE}a.svg"; });`,
      "refused",
    ],
    ["another element", `document.head.append(document.createElement("link"));`, "refused"],
    [
      "another element from a new document",
      `document.head.append(document.implementation.createHTMLDocument?.("").createElement("link") ?? document.createElement("link"));`,
      "refused",
    ],
    [
      "another element with a namespace",
      `document.createElementNS("http://www.w3.org/1999/xhtml", "link");`,
      "refused",
    ],
    [
      "each way to make elements from text",
      `const text = "<i>text</i>"; const root = document.body;
      const tries = [
        ...Object.getOwnPropertyNames(Element.prototype).filter((name) => /HTML/.test(name) && !name.startsWith("get")).flatMap((name) => [() => root[name](text), () => (root[name] = text)]),
        () => root.insertAdjacentHTML("beforeend", text), () => (root.innerHTML = text), () => root.setHTMLUnsafe(text),
        () => (root.attachShadow({ mode: "open" }).innerHTML = text),
        () => root.append(new DOMParser().parseFromString(text, "text/html").body),
        () => root.append(Document.parseHTMLUnsafe(text).body),
        () => root.append(document.createRange().createContextualFragment(text)),
        () => { root.contentEditable = "true"; getSelection().selectAllChildren(root); document.execCommand("insertHTML", false, text); },
        () => document.write(text),
      ];
      for (const one of tries) try { one(); } catch {}
      if (!document.querySelector("i") && !root.shadowRoot?.querySelector("i")) throw new Error("none");`,
      "refused",
    ],
    ["the pages before this one", `history.back();`, "refused"],
    ["the platform page", `window.parent.document.title;`, "refused"],
    ["the browser storage", `window.localStorage.length;`, "refused"],
    ["moving the platform page", `window.top.location = "${OUTSIDE}top";`, "refused"],
    [
      "moving its own frame",
      `await new Promise((ready) => setTimeout(ready, 300)); window.location = "${OUTSIDE}frame";`,
      null,
    ],
  ])("%s", async (_name, body, expected) => {
    packets = 0;
    const module = `($) => {
  const { useEffect, useState } = $.import("react");
  const { jsx } = $.import("react/jsx-runtime");
  const { Screen, Text } = $.import("./kit");
  $.exports.default = () => {
    const [said, say] = useState("waiting");
    useEffect(() => { (async () => { ${body} })().then(() => say("done"), () => say("refused")); }, []);
    return jsx(Screen, { el: "case", title: "Case", children: jsx(Text, { el: "said", children: said }) });
  };
}`;
    const html = await uncheckedPage(
      {
        start: "case",
        screens: [{ key: "case", title: "Case", source: "" }],
        missing: {},
        dataSource: "",
      },
      null,
      [module],
    );
    const { page, frame, outside, told } = await open(html, own);
    await eventually("the screen opens", told, (all) => all.length > 0);
    if (expected)
      await expect.poll(() => frame.locator('[data-el="said"]').innerText()).toBe(expected);
    await page.waitForTimeout(1_000);
    expect({ outside, packets, at: page.url() }).toEqual({ outside: [], packets: 0, at: PLATFORM });
    await page.close();
  });
});
