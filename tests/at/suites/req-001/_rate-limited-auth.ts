import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { REPO_ROOT } from '../../harness/check.ts';
import { childEnv, readLocalConfig } from '../../harness/local-stack.ts';

const HEALTH_TIMEOUT_MS = 30_000;
const CONTAINER_LIFETIME_SECONDS = 300;

type SignInAnswer = { status: number; errorCode: string | null; signedIn: boolean };

type RateLimitedAuth = {
  signIn(address: string, email: string, password: string): Promise<SignInAnswer>;
  stop(): void;
};

type AuthContainer = {
  Config: { Image: string; Env: string[] };
  NetworkSettings: { Networks: Record<string, unknown> };
};

function docker(args: string[], settings: Record<string, string> = {}): string {
  const run = spawnSync('docker', args, { encoding: 'utf8', env: childEnv(settings) });
  if (run.status !== 0) {
    throw new Error(`docker ${args[0]} exited ${run.status}: ${run.error?.message ?? run.stderr}`);
  }
  return run.stdout;
}

export function configuredSignInLimit(): number {
  const config = readFileSync(join(REPO_ROOT, 'supabase', 'config.toml'), 'utf8');
  const limit = /^\[auth\.rate_limit\].*\n(?:(?!\[).*\n)*?token_refresh\s*=\s*(\d+)/m.exec(config)?.[1];
  if (!limit) throw new Error('supabase/config.toml is missing [auth.rate_limit] token_refresh');
  return Number(limit);
}

async function waitUntilHealthy(url: string): Promise<void> {
  const deadline = Date.now() + HEALTH_TIMEOUT_MS;
  while (Date.now() < deadline) {
    const answer = await fetch(`${url}/health`, { signal: AbortSignal.timeout(2_000) }).catch(() => null);
    if (answer?.status === 200) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`the rate-limited Auth service did not answer /health with 200 in ${HEALTH_TIMEOUT_MS / 1000} seconds`);
}

export async function startRateLimitedAuth(): Promise<RateLimitedAuth> {
  const { projectId } = readLocalConfig();
  const source = `supabase_auth_${projectId}`;
  const name = `at_rate_limited_auth_${projectId}`;

  const [container] = JSON.parse(docker(['inspect', source])) as [AuthContainer];
  const settings = Object.fromEntries(
    container.Config.Env.filter((entry) => /^(?:GOTRUE|API)_/.test(entry)).map((entry) => {
      const split = entry.indexOf('=');
      return [entry.slice(0, split), entry.slice(split + 1)];
    }),
  );
  const limit = configuredSignInLimit();
  if (Number(settings.GOTRUE_RATE_LIMIT_TOKEN_REFRESH) !== limit) {
    throw new Error(
      `${source} runs with a sign-in limit of ${settings.GOTRUE_RATE_LIMIT_TOKEN_REFRESH}, but supabase/config.toml sets ${limit}. ` +
        'Run `bun run db:stop` and then `bun run db:start`.',
    );
  }
  // Auth limits by address only when this names the address header, and the Supabase CLI has no key for it.
  settings.GOTRUE_RATE_LIMIT_HEADER = 'X-Forwarded-For';

  const removeLeftover = () => spawnSync('docker', ['rm', '-f', name], { env: childEnv() });
  removeLeftover();
  try {
    docker(
      [
        'run', '-d', '--rm', '--name', name,
        '--network', Object.keys(container.NetworkSettings.Networks)[0]!,
        '-p', '127.0.0.1::9999',
        ...Object.keys(settings).flatMap((key) => ['-e', key]),
        container.Config.Image, 'timeout', String(CONTAINER_LIFETIME_SECONDS), 'auth',
      ],
      settings,
    );
    const url = `http://${docker(['port', name, '9999/tcp']).trim()}`;
    await waitUntilHealthy(url);
    return {
      signIn: async (address, email, password) => {
        const response = await fetch(`${url}/token?grant_type=password`, {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'x-forwarded-for': address },
          body: JSON.stringify({ email, password }),
        });
        const body = (await response.json()) as { error_code?: string; access_token?: string };
        return { status: response.status, errorCode: body.error_code ?? null, signedIn: Boolean(body.access_token) };
      },
      stop: () => {
        docker(['rm', '-f', name]);
      },
    };
  } catch (error) {
    removeLeftover();
    throw error;
  }
}
