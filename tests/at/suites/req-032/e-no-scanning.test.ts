import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { seedFileProject, uploadFile, waitForFile } from './_files.ts';
import { edgeFunctionCalls, gatewayRequestsSince, uploadScanProblems } from './_scan-absence.ts';

atTest('AT-032.07', 'uploads use no content scanning', { timeoutMs: { integration: 600_000 } }, {
  loop: async ({ open }) => {
    await open();
    expect(uploadScanProblems()).toEqual([]);
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    expect(uploadScanProblems()).toEqual([]);
    const stack = stackFromEnv();
    const seed = await seedFileProject(stack, sut, w.email('no-scan'));
    try {
      const sentinel = `scan sentinel ${crypto.randomUUID()}`;
      const uploadedAt = new Date();
      const added = await uploadFile(stack, seed.bearer, seed.ngo.organizationId, seed.projectId, 'sentinel.pdf', pdfFromText(sentinel));
      expect(added, JSON.stringify(added)).toMatchObject({ status: 200, body: { ok: true, file: { status: { kind: 'reading' } } } });
      const fileId = String((added.body.file as { id: string }).id);
      expect((await waitForFile(stack, seed.freshBearer, seed.projectId, fileId)).status).toBe('read');

      const gateway = gatewayRequestsSince(uploadedAt);
      expect(gateway.filter((request) => request.method === 'POST' && request.path === '/functions/v1/discovery-file' && request.agent.startsWith('Bun/')),
        'the gateway log shows the upload itself').toHaveLength(1);
      expect(edgeFunctionCalls(gateway)).toEqual(['POST /functions/v1/discovery-file-read']);

      const extensions = await seed.sql`select extname from pg_extension where extname in ('pg_cron', 'pgmq', 'pg_net')` as { extname: string }[];
      expect(extensions.map((row) => row.extname).filter((name) => name !== 'pg_net')).toEqual([]);
      if (extensions.some((row) => row.extname === 'pg_net')) {
        const [calls] = await seed.sql`select (select count(*) from net.http_request_queue) + (select count(*) from net._http_response) as n` as { n: number | bigint | string }[];
        expect(Number(calls!.n), 'pg_net carried a request').toBe(0);
      }
      const objects = await seed.sql`select name from storage.objects where bucket_id = 'discovery-files' and name like ${`${seed.projectId}/%`}` as { name: string }[];
      expect(objects.map((row) => row.name)).toEqual([`${seed.projectId}/${fileId}`]);
    } finally { await seed.sql.close(); }
  },
  default: async () => { throw new AtPending('AT-032.07', 'sut-missing', 'The drill stack has not been configured.'); },
});
