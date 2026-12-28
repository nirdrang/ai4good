import { readdirSync } from "node:fs";
import { join } from "node:path";
import { expect } from "vitest";
import { authPost, functionPostRaw, stackFromEnv } from "../../harness/live-stack.ts";
import { REPO_ROOT } from "../req-002/_source-scan.ts";
import type { NeedPatch, NeedsSut, StartNeedRequest, World } from "../req-003/_contract.ts";
import { PASSWORD } from "../req-010/_page-seed.ts";
import { atTest } from "./_bind.ts";
import {
  createRepoUnder,
  expectPublicMitRepo,
  FORBIDDEN,
  publicAnswer,
  PUBLIC_MIT,
  submittedProject,
  type SubmittedProject,
} from "./_policy.ts";

const NOT_CALLED_BY_AN_ACCOUNT = new Set([
  "prd-github-hook",
  "coordinator-linear-hook",
  "discovery-file-read",
]);
const ECHOED_CHOICE = /GPL-3\.0|"visibility"\s*:\s*"private"/;

function expectRefusedOrIgnored(what: string, outcome: { ok: boolean }): void {
  if (outcome.ok)
    expect(JSON.stringify(outcome), `${what} kept the forbidden choice`).not.toMatch(ECHOED_CHOICE);
}

async function attemptThroughTheIntake(sut: NeedsSut, w: World): Promise<SubmittedProject> {
  const project = await submittedProject(sut, w, "policy");
  const { organizationId, projectId, session } = project;
  const before = await publicAnswer(sut, projectId);
  expect(before.repositoryPolicy).toEqual(PUBLIC_MIT);
  const needBefore = await sut.needRow(projectId);

  expectRefusedOrIgnored(
    "starting a need",
    await sut.startNeed(session, {
      organizationId,
      title: "A private project",
      ...FORBIDDEN,
    } as StartNeedRequest),
  );
  expectRefusedOrIgnored(
    "saving the choice as need fields",
    await sut.saveNeed(session, {
      organizationId,
      projectId,
      patch: { ...FORBIDDEN } as NeedPatch,
    }),
  );
  expectRefusedOrIgnored(
    "saving the choice as nested settings",
    await sut.saveNeed(session, {
      organizationId,
      projectId,
      patch: {
        title: project.title,
        settings: { ...FORBIDDEN },
        repository: { ...FORBIDDEN },
      } as NeedPatch,
    }),
  );
  expectRefusedOrIgnored(
    "saving the choice beside the patch",
    await sut.saveNeed(session, {
      organizationId,
      projectId,
      patch: {},
      ...FORBIDDEN,
    } as Parameters<NeedsSut["saveNeed"]>[1]),
  );
  expectRefusedOrIgnored(
    "submitting with the choice",
    await sut.submitNeed(session, {
      organizationId,
      projectId,
      ...FORBIDDEN,
    } as Parameters<NeedsSut["submitNeed"]>[1]),
  );

  expect(await sut.needRow(projectId)).toEqual(needBefore);
  expect(await publicAnswer(sut, projectId)).toEqual(before);

  expectPublicMitRepo(
    await createRepoUnder({
      PRD_GITHUB_REPO_VISIBILITY: "private",
      PRD_GITHUB_REPO_LICENSE: "gpl-3.0",
    }),
  );
  const takenByAPrivateRepo = await createRepoUnder({}, "private");
  expect(takenByAPrivateRepo.created).toMatchObject({ ok: false });
  expect((await createRepoUnder({}, "public", "GPL-3.0")).created).toMatchObject({ ok: false });
  expect((await createRepoUnder({}, "public")).created).toMatchObject({
    ok: true,
    result: "exists",
    visibility: "public",
  });
  return project;
}

async function attemptThroughEveryFunction(
  sut: NeedsSut,
  project: SubmittedProject,
): Promise<void> {
  const stack = stackFromEnv();
  const login = await authPost(stack, "/auth/v1/token?grant_type=password", {
    email: project.email,
    password: PASSWORD,
  });
  const token = login.json.access_token;
  if (typeof token !== "string") throw new Error(`signing the NGO in answered ${login.status}`);
  const functions = readdirSync(join(REPO_ROOT, "supabase", "functions"), { withFileTypes: true })
    .filter(
      (entry) =>
        entry.isDirectory() &&
        !entry.name.startsWith("_") &&
        !NOT_CALLED_BY_AN_ACCOUNT.has(entry.name),
    )
    .map((entry) => entry.name);
  expect(functions).toContain("project-need");

  const before = await publicAnswer(sut, project.projectId);
  const needBefore = await sut.needRow(project.projectId);
  const body = {
    organizationId: project.organizationId,
    projectId: project.projectId,
    ...FORBIDDEN,
    settings: { ...FORBIDDEN },
    repository: { ...FORBIDDEN },
    patch: { ...FORBIDDEN },
  };
  for (const name of functions) {
    const answer = await functionPostRaw(stack, name, body, token, "203.0.113.7");
    expect(answer.status, `${name} answered ${answer.text}`).toBeLessThan(500);
    expect(answer.text, `${name} kept the forbidden choice`).not.toMatch(ECHOED_CHOICE);
  }
  expect(await sut.needRow(project.projectId)).toEqual(needBefore);
  expect(await publicAnswer(sut, project.projectId)).toEqual(before);
}

atTest(
  "AT-005.05b",
  "a private or non-MIT mutation is rejected or ignored and the repository policy stays public MIT",
  { timeoutMs: { integration: 240_000 } },
  {
    loop: async ({ open }) => {
      const { sut: publishing, w } = await open();
      const sut = publishing.needs;
      await attemptThroughTheIntake(sut, w);
    },
    default: async ({ open }) => {
      const { sut: publishing, w } = await open();
      const sut = publishing.needs;
      await attemptThroughEveryFunction(sut, await attemptThroughTheIntake(sut, w));
    },
  },
);
