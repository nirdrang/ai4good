declare const Deno: {
  serve: (options: { port: number }, handler: (request: Request) => Promise<Response>) => void;
};
declare const EdgeRuntime: {
  userWorkers: {
    create: (options: object) => Promise<{ fetch: (request: Request) => Promise<Response> }>;
  };
};

Deno.serve({ port: 8000 }, async (request) => {
  const worker = await EdgeRuntime.userWorkers.create({
    servicePath: "/trial/worker",
    memoryLimitMb: 256,
    workerTimeoutMs: 60_000,
    cpuTimeSoftLimitMs: 1_000,
    cpuTimeHardLimitMs: 2_000,
    noModuleCache: false,
    importMapPath: null,
    envVars: [],
    forceCreate: false,
  });
  return worker.fetch(request);
});
