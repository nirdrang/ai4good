import { randomBytes } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { stackFromLocalStatus } from '../../../../tests/at/harness/local-stack.ts';
import { authPost, followLink, functionPost, mailIdentification, redactValue, verifyLinksFor } from '../../../../tests/at/harness/live-stack.ts';
import { ACKNOWLEDGMENT_IDENTITY_COPY } from '../../../../supabase/functions/_shared/acknowledgment-copy.ts';
import { repoRoot } from './prepare-chat-page.ts';

export async function prepareIntake(outDir: string) {
  const stack = stackFromLocalStatus(repoRoot);
  const health = await fetch(`${stack.apiUrl}/auth/v1/health`);
  if (!health.ok) throw new Error(`Auth health answered ${health.status}`);
  await mailIdentification(stack);
  const email = `verify-intake-${Date.now()}-${randomBytes(3).toString('hex')}@example.com`;
  const password = `Intake-${randomBytes(18).toString('base64url')}-Aa1!`;
  const signup = await authPost(stack, '/auth/v1/signup', { email, password });
  if (signup.status !== 200) throw new Error(`Signup answered ${signup.status}`);
  const link = (await verifyLinksFor(stack, email, 'signup'))[0];
  if (!link) throw new Error('No confirmation mail.');
  const confirmed = await followLink(link);
  if (confirmed.status < 300 || confirmed.status >= 400) throw new Error('Confirmation did not redirect.');
  const signedIn = await authPost(stack, '/auth/v1/token?grant_type=password', { email, password });
  const bearer = String(signedIn.json.access_token ?? '');
  if (!bearer) throw new Error('Sign-in returned no session.');
  const request = { accountType: 'ngo', organizationName: `Intake drive ${Date.now()}`,
    acknowledgmentTextVersion: 'tos-platform-promise-v1', signerName: 'Intake verifier', signerTitle: 'Coordinator',
    authorityAttestation: ACKNOWLEDGMENT_IDENTITY_COPY.authorityStatement };
  const ngo = await functionPost(stack, 'complete-signup', request, bearer);
  if (ngo.status !== 200) throw new Error(`complete-signup answered ${ngo.status}: ${String(ngo.json.reason)}`);
  const organizationId = String(ngo.json.organizationId);
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, 'setup.json'), JSON.stringify(redactValue({ email, organizationId,
    transcript: [{ name: 'complete-signup', request, status: ngo.status, response: ngo.json }] }), null, 2));
  return { stack, email, password, organizationId, pageUrl: `http://localhost:8080/projects/${organizationId}` };
}

if (import.meta.main) {
  const outDir = resolve(repoRoot, process.argv[2] ?? `loop/verify-evidence/intake-${Date.now()}`);
  const prepared = await prepareIntake(outDir);
  console.log(JSON.stringify({ email: prepared.email, password: prepared.password, organizationId: prepared.organizationId,
    apiUrl: prepared.stack.apiUrl, pageUrl: prepared.pageUrl }));
}
