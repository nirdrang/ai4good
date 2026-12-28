import { generateKeyPairSync } from "node:crypto";
import { expect } from "vitest";
import { githubConfig } from "../../../../supabase/functions/_shared/github/app.ts";
import {
  githubRepo,
  type CreateRepoResult,
} from "../../../../supabase/functions/_shared/github/repo.ts";
import { TIER } from "../../harness/registry.ts";
import { eventually, useScreenDriver, type ScreenPage } from "../../harness/screen.ts";
import { lineOf, productFiles, quotedStrings, type SourceFile } from "../req-002/_source-scan.ts";
import type { NeedsSut, Session, World } from "../req-003/_contract.ts";

export const PUBLIC_MIT = { visibility: "public", license: "MIT" } as const;
export const FORBIDDEN = { visibility: "private", license: "GPL-3.0" } as const;

export type SubmittedProject = {
  email: string;
  session: Session;
  organizationId: string;
  projectId: string;
  title: string;
};

export async function submittedProject(
  sut: NeedsSut,
  w: World,
  label: string,
): Promise<SubmittedProject> {
  const email = w.email(`ngo-${label}`);
  const ngo = await sut.provisionNgo(email, { emailVerified: true });
  const title = `Food bank rota ${label}`;
  const started = await sut.startNeed(ngo.session, {
    organizationId: ngo.organizationId,
    title,
    description: "Plan volunteer shifts across two food banks.",
  });
  if (!started.ok) throw new Error(started.reason);
  const submitted = await sut.submitNeed(ngo.session, {
    organizationId: ngo.organizationId,
    projectId: started.need.projectId,
  });
  if (!submitted.ok) throw new Error(submitted.reason);
  return {
    email,
    session: ngo.session,
    organizationId: ngo.organizationId,
    projectId: started.need.projectId,
    title,
  };
}

export async function publicAnswer(
  sut: NeedsSut,
  projectId: string,
): Promise<Record<string, unknown>> {
  const page = await sut.publicProjectPage(projectId);
  expect(page.answer.status, page.answer.body).toBe(200);
  return JSON.parse(page.answer.body) as Record<string, unknown>;
}

const ORG = "ai4good-projects";

export async function createRepoUnder(
  env: Record<string, string>,
  existing?: "public" | "private",
  existingLicense: string | null = "MIT",
): Promise<{ posted: Record<string, unknown>[]; created: CreateRepoResult }> {
  const { privateKey } = generateKeyPairSync("rsa", {
    modulusLength: 2048,
    privateKeyEncoding: { type: "pkcs8", format: "pem" },
    publicKeyEncoding: { type: "spki", format: "pem" },
  });
  const configured = githubConfig({
    PRD_GITHUB_ORG: ORG,
    GITHUB_APP_ID: "1",
    GITHUB_APP_PRIVATE_KEY: privateKey,
    ...env,
  });
  if (!configured.ok) throw new Error(configured.reason);
  const posted: Record<string, unknown>[] = [];
  const reply = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
  const fetchImpl = async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = init?.method ?? "GET";
    if (url.endsWith("/installation")) return reply(200, { id: 1 });
    if (url.endsWith("/access_tokens")) {
      return reply(201, {
        token: "issued",
        expires_at: new Date(Date.now() + 3_600_000).toISOString(),
      });
    }
    if (method === "POST" && url.endsWith(`/orgs/${ORG}/repos`)) {
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      posted.push(body);
      if (existing !== undefined)
        return reply(422, {
          message: "Repository creation failed.",
          errors: [{ message: "name already exists on this account" }],
        });
      return reply(201, {
        id: 7,
        full_name: `${ORG}/${String(body.name)}`,
        html_url: `https://github.com/${ORG}/${String(body.name)}`,
        visibility: body.visibility,
        private: body.private,
      });
    }
    if (
      method === "GET" &&
      existing !== undefined &&
      url.endsWith(`/repos/${ORG}/food-bank-rota`)
    ) {
      return reply(200, {
        id: 7,
        full_name: `${ORG}/food-bank-rota`,
        html_url: `https://github.com/${ORG}/food-bank-rota`,
        visibility: existing,
        private: existing === "private",
        license: existingLicense === null ? null : { spdx_id: existingLicense },
      });
    }
    if (method === "PUT" && url.endsWith("/protection")) return reply(200, {});
    return reply(418, { message: `unexpected ${method} ${url}` });
  };
  const created = await githubRepo(configured.config, fetchImpl).createRepo("food-bank-rota");
  return { posted, created };
}

export function expectPublicMitRepo(run: {
  posted: Record<string, unknown>[];
  created: CreateRepoResult;
}): void {
  expect(run.posted).toHaveLength(1);
  expect(run.posted[0]).toMatchObject({
    visibility: "public",
    private: false,
    license_template: "mit",
    auto_init: true,
  });
  expect(run.created).toMatchObject({ ok: true, result: "created", visibility: "public" });
}

const CHOICE_FIELD =
  /^(?:visibility|repo_?visibility|licen[cs]e|license_?template|is_?private|private)$/i;
const CHOICE_WORD =
  /\b(?:visibility|repo_?visibility|repoVisibility|licen[cs]e|license_?template|licenseTemplate|is_?private|isPrivate)\b/gi;
const SPEAKS_TO_GITHUB = "supabase/functions/_shared/github/";
const POLICY_SOURCE = "supabase/functions/_shared/repository-policy.ts";

export function backendFiles(): SourceFile[] {
  return productFiles("the repository-choice scan").filter(
    (file) =>
      file.path.startsWith("supabase/") &&
      !file.path.startsWith(SPEAKS_TO_GITHUB) &&
      file.path !== POLICY_SOURCE,
  );
}

export function choiceFieldProblems(files: readonly SourceFile[]): string[] {
  const problems: string[] = [];
  for (const file of files) {
    let code = file.text;
    for (const quoted of quotedStrings(file.text)) {
      if (CHOICE_FIELD.test(quoted.value)) {
        problems.push(
          `${file.path}:${lineOf(file.text, quoted.index)} names the field "${quoted.value}"`,
        );
      }
      code =
        code.slice(0, quoted.index) +
        " ".repeat(quoted.value.length + 2) +
        code.slice(quoted.index + quoted.value.length + 2);
    }
    for (const match of code.matchAll(CHOICE_WORD)) {
      problems.push(`${file.path}:${lineOf(code, match.index ?? 0)} reads "${match[0]}"`);
    }
  }
  return problems;
}

const CONTROL_ROLES = [
  "button",
  "link",
  "checkbox",
  "radio",
  "switch",
  "combobox",
  "listbox",
  "option",
  "textbox",
  "menuitem",
  "menuitemcheckbox",
  "menuitemradio",
  "tab",
  "slider",
  "spinbutton",
] as const;
const TOGGLE_ROLES: ReadonlySet<string> = new Set([
  "checkbox",
  "radio",
  "switch",
  "combobox",
  "listbox",
  "option",
  "menuitemcheckbox",
  "menuitemradio",
  "tab",
]);
const CHOICE_NAME = /visib|privat|licen[cs]|\bgpl\b|copyleft|proprietary/i;
const PUBLIC_NAME = /\bpublic\b/i;

export type ShellSurface = { what: string; route: string; scenario: string };

export const SHELL_SURFACES: readonly ShellSurface[] = [
  { what: "the Discovery chat at its finish", route: "discovery", scenario: "finish-open" },
  {
    what: "the confirmed Discovery document",
    route: "discovery-review",
    scenario: "confirmed-tier-1",
  },
  { what: "the posted intake card", route: "project-intake", scenario: "intake-posted" },
  { what: "the NGO home with its project cards", route: "org-home", scenario: "home-projects" },
  { what: "the project page for its NGO", route: "project-page", scenario: "ngo-looking" },
  { what: "the public project page", route: "project-page", scenario: "public-looking" },
  {
    what: "the project page in the requirements stage",
    route: "project-page",
    scenario: "ngo-prd",
  },
];

export async function choiceControls(
  page: ScreenPage,
  what: string,
): Promise<{ controls: number; problems: string[] }> {
  await eventually(
    `${what} renders its controls`,
    () => page.count([{ role: "button" }]),
    (count) => count > 0,
    20_000,
  );
  const problems: string[] = [];
  let controls = 0;
  for (const role of CONTROL_ROLES) {
    const total = await page.count([{ role }]);
    for (let position = 0; position < total; position += 1) {
      const line = (await page.aria([{ role, position }])).split("\n")[0] ?? "";
      controls += 1;
      if (CHOICE_NAME.test(line) || (TOGGLE_ROLES.has(role) && PUBLIC_NAME.test(line)))
        problems.push(`${what}: ${line.trim()}`);
    }
  }
  return { controls, problems };
}

function useShellScreens() {
  return useScreenDriver({
    viteConfig: "design/astra/vite.config.ts",
    enabled: TIER === "loop" || TIER === "integration",
  });
}
export const shellScreens = useShellScreens;
