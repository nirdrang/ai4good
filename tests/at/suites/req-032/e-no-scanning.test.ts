import { expect } from 'vitest';
import { atTest, AtPending } from './_bind.ts';
import { stackFromEnv } from '../../harness/live-stack.ts';
import { pdfFromText } from '../../harness/pdf.ts';
import { seedFileProject, uploadFile, waitForFile } from './_files.ts';
import {
  edgeFunctionCalls, gatewayRequestsSince, scanUploadScanning, shippedSource, storedFileRequests, uploadedFileReaders,
} from './_scan-absence.ts';

const LATE_WORK_MS = 5_000;

function expectNoScannerInSource() {
  const source = shippedSource();
  expect(scanUploadScanning(source)).toEqual([]);
  expect(uploadedFileReaders(source), 'only the Discovery read and the download link may open an uploaded file').toEqual([
    'supabase/functions/_shared/discovery-file-read.ts',
    'supabase/functions/_shared/edge.ts',
    'supabase/functions/project-file/index.ts',
  ]);
}

atTest('AT-032.07', 'uploads use no content scanning', { timeoutMs: { integration: 600_000 } }, {
  loop: async ({ open }) => {
    await open();
    expectNoScannerInSource();
  },
  integration: async ({ open }) => {
    const { w, sut } = await open();
    expectNoScannerInSource();
    const stack = stackFromEnv();
    const seed = await seedFileProject(stack, sut, w.email('no-scan'));
    try {
      const databaseCalls = async () => {
        const [row] = await seed.sql`select coalesce(max(last_value), 0)::int as n from pg_sequences where schemaname = 'net' and sequencename = 'http_request_queue_id_seq'` as { n: number }[];
        return row!.n;
      };
      const callsBefore = await databaseCalls();
      const sentinel = `scan sentinel ${crypto.randomUUID()}`;
      const uploadedAt = new Date();
      const added = await uploadFile(stack, seed.bearer, seed.ngo.organizationId, seed.projectId, 'sentinel.pdf', pdfFromText(sentinel));
      expect(added, JSON.stringify(added)).toMatchObject({ status: 200, body: { ok: true, file: { status: { kind: 'reading' } } } });
      const fileId = String((added.body.file as { id: string }).id);
      const [answered] = await seed.sql`select status from public.discovery_files where id = ${fileId}::uuid` as { status: string }[];
      expect(answered!.status, 'the upload answered before the file was read').toBe('reading');
      expect((await waitForFile(stack, seed.freshBearer, seed.projectId, fileId)).status).toBe('read');

      await seed.sql`do $$
        declare job record;
        begin
          if to_regclass('cron.job') is null then return; end if;
          for job in select command from cron.job where active loop execute job.command; end loop;
        end $$`;
      expect((await databaseCalls()) - callsBefore, 'the database sent a request').toBe(0);

      await new Promise((resolve) => setTimeout(resolve, LATE_WORK_MS));
      const gateway = gatewayRequestsSince(uploadedAt);
      const stored = `/storage/v1/object/discovery-files/${seed.projectId}/${fileId}`;
      expect(storedFileRequests(gateway, fileId), 'the file is stored once and opened once, by the Discovery read').toEqual([`POST ${stored}`, `GET ${stored}`]);
      expect(edgeFunctionCalls(gateway)).toEqual(['POST /functions/v1/discovery-file-read']);

      const objects = await seed.sql`select name from storage.objects where bucket_id = 'discovery-files' and name like ${`${seed.projectId}/%`}` as { name: string }[];
      expect(objects.map((row) => row.name)).toEqual([`${seed.projectId}/${fileId}`]);
    } finally { await seed.sql.close(); }
  },
  default: async () => { throw new AtPending('AT-032.07', 'sut-missing', 'The drill stack has not been configured.'); },
});
