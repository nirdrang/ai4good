import { spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { authPost, functionPost, redactValue } from "../../../../tests/at/harness/live-stack.ts";
import { repoRoot } from "./prepare-chat-page.ts";
import { prepareIntake } from "./prepare-intake-page.ts";

const outDir = resolve(
  repoRoot,
  process.argv[2] ?? `loop/verify-evidence/credit-screen-${Date.now()}`,
);
mkdirSync(outDir, { recursive: true });
const evidence: unknown[] = [];
const operator = {
  email: `verify-credit-operator-${Date.now()}@example.com`,
  password: `Operator-${randomBytes(18).toString("base64url")}-Aa1!`,
};

async function prepareNgo(name: string, titles: readonly string[], donated: string) {
  const setup = await prepareIntake(join(outDir, `setup-${name}`));
  const { stack, email, password, organizationId } = setup;
  const login = await authPost(stack, "/auth/v1/token?grant_type=password", { email, password });
  const call = async (route: string, body: Record<string, unknown>) => {
    const answer = await functionPost(
      stack,
      route,
      { organizationId, ...body },
      String(login.json.access_token),
    );
    evidence.push({ route, body, status: answer.status, answer: answer.json });
    if (answer.status !== 200) throw new Error(`${route} answered ${answer.status}`);
    return answer.json;
  };
  const organisation = `${name} ${Date.now()}`;
  await call("set-organization-profile", {
    name: organisation,
    mission: "We cook free hot meals.",
    country: "Kenya",
  });
  for (const title of titles) {
    const started = await call("project-need", {
      action: "start",
      title,
      description: "Volunteers sign up on paper and rounds go uncovered every week.",
      urgency: "soon",
    });
    if (title !== titles.at(-1) || titles.length === 1)
      await call("project-need", {
        action: "submit",
        projectId: (started.need as { projectId: string }).projectId,
      });
  }
  const granted = spawnSync(
    "bun",
    ["scripts/pilot-admin.ts", "credit", organisation, donated, "pilot credit for the drive"],
    {
      cwd: repoRoot,
      encoding: "utf8",
      env: {
        ...process.env,
        SUPABASE_URL: stack.apiUrl,
        SUPABASE_ANON_KEY: stack.anonKey,
        SUPABASE_SERVICE_ROLE_KEY: stack.serviceRoleKey,
        SUPABASE_DB_URL: stack.dbUrl,
        PILOT_ADMIN_EMAIL: operator.email,
        PILOT_ADMIN_PASSWORD: operator.password,
      },
    },
  );
  evidence.push({ operator: "pilot-admin.ts credit", donated, exitCode: granted.status });
  if (granted.status !== 0) throw new Error(`the operator grant failed: ${granted.stderr}`);
  return { ...setup, organisation };
}

let app: ReturnType<typeof spawn> | null = null;
try {
  const kitchen = await prepareNgo(
    "Credit Kitchen",
    ["Volunteer scheduling", "Weekly meal counts", "Food donation log"],
    "180",
  );
  const shelter = await prepareNgo("Credit Shelter", ["Bed bookings"], "40");
  const { stack } = kitchen;
  app = spawn(
    "node",
    [join(repoRoot, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", "0"],
    {
      cwd: repoRoot,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        ...process.env,
        VITE_SUPABASE_URL: stack.apiUrl,
        VITE_SUPABASE_PUBLISHABLE_KEY: stack.anonKey,
      },
    },
  );
  const baseUrl = await new Promise<string>((started, reject) => {
    let output = "";
    const timer = setTimeout(
      () => reject(new Error("The app did not start within 60 seconds.")),
      60_000,
    );
    const read = (chunk: Buffer) => {
      output += chunk.toString().replace(/\x1b\[[0-9;]*m/g, "");
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0];
      if (url) {
        clearTimeout(timer);
        started(url);
      }
    };
    app!.on("error", reject);
    app!.stdout!.on("data", read);
    app!.stderr!.on("data", read);
  });
  const person = ({ email, password, organizationId }: typeof kitchen) => ({
    email,
    password,
    organizationId,
  });
  const run = spawnSync(
    "node",
    [fileURLToPath(new URL("./drive-credit-screen.mjs", import.meta.url))],
    {
      cwd: repoRoot,
      encoding: "utf8",
      timeout: 600_000,
      input: JSON.stringify({
        dbUrl: stack.dbUrl,
        baseUrl,
        outDir,
        kitchen: person(kitchen),
        shelter: person(shelter),
      }),
    },
  );
  const clean = (text: string) =>
    [kitchen, shelter].reduce(
      (kept, { email, password }) =>
        kept.replaceAll(password, "[REDACTED]").replaceAll(email, "[REDACTED]"),
      text,
    );
  evidence.push({ exitCode: run.status, stdout: clean(run.stdout), stderr: clean(run.stderr) });
  console.log(clean(run.stdout));
  if (run.status !== 0) throw new Error(`The credit drive failed: ${clean(run.stderr)}`);
} catch (error) {
  evidence.push({ error: error instanceof Error ? error.message : String(error) });
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  app?.kill();
  writeFileSync(join(outDir, "transcript.json"), JSON.stringify(redactValue(evidence), null, 2));
}
