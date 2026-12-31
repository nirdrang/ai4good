import { assemble } from "../assemble.ts";

declare const Deno: { serve: (handler: (request: Request) => Promise<Response>) => void };

Deno.serve(async (request) => {
  const { files, runtime } = await request.json();
  const began = performance.now();
  const html = await assemble(files, runtime);
  return new Response(html, { headers: { "x-assemble-ms": String(performance.now() - began) } });
});
