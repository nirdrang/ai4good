import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { prepareIntake } from './prepare-intake-page.ts';
import { repoRoot } from './prepare-chat-page.ts';
import { redactValue } from '../../../../tests/at/harness/live-stack.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';

const outDir = resolve(repoRoot, process.argv[2] ?? `loop/verify-evidence/org-home-screen-${Date.now()}`);
mkdirSync(outDir, { recursive: true });
const evidence: unknown[] = [];
let app: ReturnType<typeof spawn> | null = null;
try {
  const setup = await prepareIntake(join(outDir, 'setup'));
  app = spawn('node', [join(repoRoot, 'node_modules/vite/bin/vite.js'), '--host', '127.0.0.1', '--port', '0'], {
    cwd: repoRoot, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
    env: { ...process.env, VITE_SUPABASE_URL: setup.stack.apiUrl, VITE_SUPABASE_PUBLISHABLE_KEY: setup.stack.anonKey },
  });
  const baseUrl = await new Promise<string>((resolveStarted, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error('The app did not start within 60 seconds.')), 60_000);
    app!.on('error', (error) => { clearTimeout(timer); reject(error); });
    app!.on('exit', (code) => { clearTimeout(timer); reject(new Error(`App exited ${code}.`)); });
    const read = (chunk: Buffer) => {
      output += chunk.toString().replace(/\x1b\[[0-9;]*m/g, '');
      const url = /http:\/\/127\.0\.0\.1:\d+/.exec(output)?.[0];
      if (url) { clearTimeout(timer); resolveStarted(url); }
    };
    app!.stdout!.on('data', read);
    app!.stderr!.on('data', read);
  });
  const run = spawnSync('node', [fileURLToPath(new URL('./drive-org-home-screen.mjs', import.meta.url))], {
    cwd: repoRoot, windowsHide: true, encoding: 'utf8', timeout: 900_000,
    input: JSON.stringify({ stack: setup.stack, email: setup.email, password: setup.password, organizationId: setup.organizationId,
      authorityStatement: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement, baseUrl, outDir }),
  });
  const stdout = run.stdout.replaceAll(setup.password, '[REDACTED]').replaceAll(setup.email, '[REDACTED]');
  const stderr = run.stderr.replaceAll(setup.password, '[REDACTED]').replaceAll(setup.email, '[REDACTED]');
  evidence.push({ exitCode: run.status, stdout, stderr });
  console.log(stdout);
  if (run.status !== 0) throw new Error(`The organisation home drive failed: ${stderr}`);
} catch (error) {
  evidence.push({ error: error instanceof Error ? error.message : String(error) });
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
} finally {
  app?.kill();
  writeFileSync(join(outDir, 'transcript.json'), JSON.stringify(redactValue(evidence), null, 2));
}
