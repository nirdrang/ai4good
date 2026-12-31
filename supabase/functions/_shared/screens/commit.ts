import { checkMainProtection, onMain, type GitDeps } from "../prd/git.ts";
import { KIT_SOURCE } from "./runtime.gen.ts";

const ROUNDS = 3;

type CommitClaim = {
  token: string;
  revisionId: string;
  number: number;
  repo: string;
  key: string;
  source: string;
  dataSource: string;
  writtenSha: string | null;
  flow: { start: string; screens: { id: string; title: string; covers: string[] }[] };
};

async function called(
  { rpc: database }: GitDeps,
  name: string,
  args: Record<string, unknown>,
): Promise<unknown> {
  const result = await database(name, args);
  if (!result.ok) throw new Error(`${name}: ${result.message}`);
  return result.value;
}

/** Puts one revision on main and gives its sha, or null when another worker has the commit. */
async function commitRevision(
  deps: GitDeps,
  project: string,
  claim: CommitClaim,
): Promise<string | null> {
  const { github } = deps;
  if (claim.writtenSha !== null) {
    const seen = await onMain(github, claim.repo, claim.writtenSha);
    if (!seen.ok) throw new Error(seen.reason);
    if (seen.on) return claim.writtenSha;
  }
  const protection = await checkMainProtection(project, claim.repo, deps);
  if (!protection.ok) throw new Error(protection.reason);
  const files = [
    { path: "screens/kit.tsx", content: KIT_SOURCE },
    { path: "screens/data.ts", content: claim.dataSource },
    { path: "screens/flow.json", content: `${JSON.stringify(claim.flow, null, 2)}\n` },
    { path: `screens/${claim.key}.tsx`, content: claim.source },
  ];
  for (let round = 0; round < ROUNDS; round += 1) {
    const head = await github.head(claim.repo);
    if (!head.ok) throw new Error(head.reason);
    if ("missing" in head) throw new Error("main is not a branch");
    const written = await github.writeCommit(
      claim.repo,
      head.sha,
      files,
      `Draw the screen ${claim.key}, revision ${claim.number}`,
    );
    if (!written.ok) throw new Error(written.reason);
    const recorded = await called(deps, "screen_commit_written", {
      p_revision: claim.revisionId,
      p_token: claim.token,
      p_sha: written.sha,
    });
    if (recorded !== true) return null;
    const moved = await github.advance(claim.repo, written.sha);
    if (!moved.ok) throw new Error(moved.reason);
    if (moved.result === "advanced") return written.sha;
  }
  throw new Error("main moved during each try");
}

/** Commits the finished drawings one at a time. A failure stops it, and the lease is the pause. */
export async function commitScreens(deps: GitDeps, project: string): Promise<void> {
  try {
    while (true) {
      const claim = (await called(deps, "screen_commit_claim", {
        p_project: project,
      })) as CommitClaim | null;
      if (claim === null) return;
      const sha = await commitRevision(deps, project, claim);
      if (sha === null) return;
      await called(deps, "screen_commit_landed", {
        p_revision: claim.revisionId,
        p_token: claim.token,
        p_sha: sha,
      });
    }
  } catch (error) {
    console.error(
      `screen commits of ${project}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
}
