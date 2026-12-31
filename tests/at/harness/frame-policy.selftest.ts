import { expect, it, vi } from "vitest";

type Server = {
  default: { fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> };
};

const app = vi.hoisted(() => ({ fetch: vi.fn<() => Promise<Response>>() }));
vi.mock("@tanstack/react-start/server-entry", () => ({ default: app }));

const ask = async (response: () => Promise<Response>) => {
  app.fetch.mockImplementation(response);
  const { default: server } = await vi.importActual<Server>("../../../src/server.ts");
  return server.fetch(new Request("https://platform.example/"), {}, {});
};
const page = (headers: Record<string, string> = {}) =>
  new Response("<p>Hi</p>", {
    status: 201,
    headers: { "content-type": "text/html; charset=utf-8", ...headers },
  });

it("lets no page of the app hold a frame with an address", async () => {
  const response = await ask(async () => page());
  expect(response.headers.get("content-security-policy")).toBe("frame-src 'none'");
  expect([response.status, await response.text()]).toEqual([201, "<p>Hi</p>"]);
});

it("keeps a policy that the page already has", async () => {
  const response = await ask(async () => page({ "content-security-policy": "img-src 'self'" }));
  expect(response.headers.get("content-security-policy")).toBe("img-src 'self', frame-src 'none'");
});

it("covers the error page and leaves other responses alone", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const failed = await ask(async () => {
    throw new Error("down");
  });
  expect([failed.status, failed.headers.get("content-security-policy")]).toEqual([
    500,
    "frame-src 'none'",
  ]);
  const json = await ask(async () => Response.json({ ok: true }));
  expect(json.headers.get("content-security-policy")).toBeNull();
});
