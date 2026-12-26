import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { edgeFunctionCalls, parseGatewayLog, scanUploadScanning, scriptFiles } from '../suites/req-032/_scan-absence.ts';

const MIGRATION = { path: 'supabase/migrations/0001_files.sql', text: 'create table public.discovery_files (id uuid primary key);' };
const ROUTE = 'supabase/functions/discovery-file/index.ts';

const PLANTED: ReadonlyArray<[string, string]> = [
  ['ClamAV', "import { scan } from 'clamscan';\nawait fetch('tcp://clamd:3310');"],
  ['VirusTotal', "await fetch('https://www.virustotal.com/api/v3/files');"],
  ['ClamAV over the network', "await fetch('tcp://clamd:3310');"],
  ['VirusTotal package', "import vt from 'npm:virustotal-api@2';"],
  ['OpenAI moderation endpoint', "await fetch('https://api.openai.com/v1/moderations', { method: 'POST' });"],
  ['OpenAI moderation model', "const model = 'omni-moderation-latest';"],
  ['Presidio', "await fetch('http://presidio-analyzer/analyze');"],
  ['Google DLP', "import { DlpServiceClient } from '@google-cloud/dlp';"],
  ['AWS Comprehend', "import { DetectPiiEntitiesCommand } from '@aws-sdk/client-comprehend';"],
  ['AWS Rekognition', "import { RekognitionClient } from '@aws-sdk/client-rekognition';"],
  ['AWS Macie', "import { Macie2Client } from '@aws-sdk/client-macie2';"],
];

const COORDINATOR_JOB = `create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
create or replace function public.coord_queue(p_project uuid) returns boolean language sql as $$ select true $$;
create or replace function public.coord_sweep() returns void language plpgsql as $$
declare v_url text;
begin
  perform public.coord_queue(gen_random_uuid());
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'coordinator_turn_url';
  perform net.http_post(url := v_url, body := jsonb_build_object('projectId', 1));
end;
$$;
select cron.schedule('coordinator-sweep', '* * * * *', 'select public.coord_sweep()');
`;

describe('scanUploadScanning', () => {
  it('passes a clean upload route', () => {
    const route = "const stored = await discoveryFileWorker().upload(projectId, fileId, upload);\nEdgeRuntime.waitUntil(discoveryFileWorker().startRead(row));";
    expect(scanUploadScanning([MIGRATION, { path: ROUTE, text: route }])).toEqual([]);
  });

  it('passes the product disclosure that files are not scanned', () => {
    const copy = "<p>Files you attach are not scanned for viruses, malware or secrets.</p>\nconst note = 'No antivirus, ClamAV, VirusTotal, Presidio or Rekognition check runs on your files.';";
    expect(scanUploadScanning([MIGRATION, { path: 'src/components/files/FileNotice.tsx', text: copy }])).toEqual([]);
  });

  it.each(PLANTED)('flags %s in an edge function', (_, text) => {
    const problems = scanUploadScanning([MIGRATION, { path: ROUTE, text }]);
    expect(problems.length).toBeGreaterThan(0);
    for (const problem of problems) expect(problem).toMatch(new RegExp(`^${ROUTE}:\\d+: `));
  });

  it('passes a scheduled job and a database call that touch no uploaded file', () => {
    expect(scanUploadScanning([MIGRATION, { path: 'supabase/migrations/0002_jobs.sql', text: COORDINATOR_JOB }])).toEqual([]);
  });

  it('flags a scheduled job whose function reads uploaded files', () => {
    const jobs = `create function public.helper() returns void language sql as $$ select 1 $$;

create or replace function public.file_sweep() returns void language plpgsql as $body$
begin
  perform public.helper();
  perform id from public.discovery_files where status = 'read';
end;
$body$;
select cron.schedule('file-sweep', '*/5 * * * *', $$select public.file_sweep()$$);
`;
    expect(scanUploadScanning([MIGRATION, { path: 'supabase/migrations/0002_jobs.sql', text: jobs }])).toEqual([
      'supabase/migrations/0002_jobs.sql:9: a job hook "cron.schedule" reaches public.file_sweep, which references uploaded files "discovery_files" at supabase/migrations/0002_jobs.sql:6',
    ]);
  });

  it('flags a database call over the uploaded file bucket that a scheduled job reaches', () => {
    const later = { path: 'supabase/migrations/0003_scan.sql', text: `create or replace function public.post_objects() returns void language plpgsql as $$
declare r record;
begin
  for r in select name from storage.objects where bucket_id = 'discovery-files' loop
    perform net.http_post(url := 'https://scanner.example/scan', body := jsonb_build_object('name', r.name));
  end loop;
end;
$$;
` };
    const earlier = { path: 'supabase/migrations/0002_jobs.sql', text: `create function public.post_objects() returns void language sql as $$ select 1 $$;
create function public.nightly() returns void language sql as $$ select public.post_objects() $$;
select cron.schedule('nightly', '0 3 * * *', 'select public.nightly()');
` };
    expect(scanUploadScanning([MIGRATION, later, earlier])).toEqual([
      'supabase/migrations/0002_jobs.sql:3: a job hook "cron.schedule" reaches public.post_objects, which references uploaded files "storage.objects" at supabase/migrations/0003_scan.sql:4',
      'supabase/migrations/0003_scan.sql:5: a job hook "net.http_post" references uploaded files "storage.objects"',
    ]);
  });

  it('flags a job queue message about uploaded files', () => {
    expect(scanUploadScanning([MIGRATION, { path: 'supabase/migrations/0002_jobs.sql', text: "select pgmq.send('file_scans', (select to_jsonb(f) from public.discovery_files f limit 1));" }])).toEqual([
      'supabase/migrations/0002_jobs.sql:1: a job hook "pgmq." references uploaded files "discovery_files"',
    ]);
  });

  it('names the line of the hook', () => {
    expect(scanUploadScanning([MIGRATION, { path: ROUTE, text: 'const a = 1;\n\nawait clamd.scan(bytes);' }])).toEqual([
      `${ROUTE}:3: an antivirus engine call (ClamAV) "clamd.scan("`,
    ]);
  });

  it('flags a scanner imported from a JavaScript module', () => {
    const av = { path: 'supabase/functions/_shared/av.js', text: "import NodeClam from 'npm:clamscan';\nexport const check = (bytes) => new NodeClam().init();" };
    expect(scanUploadScanning([MIGRATION, { path: ROUTE, text: "import { check } from '../_shared/av.js';" }, av])).toEqual([
      'supabase/functions/_shared/av.js:1: an antivirus engine call (ClamAV) "NodeClam"',
      'supabase/functions/_shared/av.js:1: an antivirus engine package (ClamAV) "\'npm:clamscan\'"',
      'supabase/functions/_shared/av.js:2: an antivirus engine call (ClamAV) "NodeClam"',
    ]);
  });

  it('reads JavaScript modules under the functions and the app, and skips node_modules', () => {
    const root = mkdtempSync(join(tmpdir(), 'req032-scripts-'));
    try {
      for (const dir of ['supabase/functions/_shared', 'src/lib', 'src/node_modules/x']) mkdirSync(join(root, dir), { recursive: true });
      for (const file of ['supabase/functions/_shared/av.js', 'src/lib/a.mjs', 'src/lib/b.cjs', 'src/lib/c.jsx', 'src/lib/d.ts', 'src/node_modules/x/e.js']) {
        writeFileSync(join(root, file), 'export {};');
      }
      expect(scriptFiles(root).map((file) => file.path).sort()).toEqual(['src/lib/a.mjs', 'src/lib/b.cjs', 'src/lib/c.jsx', 'supabase/functions/_shared/av.js']);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('refuses to report an absence over no source', () => {
    expect(() => scanUploadScanning([])).toThrow(/no product source/);
    expect(() => scanUploadScanning([{ path: ROUTE, text: '' }])).toThrow(/no SQL migrations/);
  });
});

describe('edgeFunctionCalls', () => {
  const LOG = [
    '172.18.0.1 - - [26/Dec/2026:21:02:10 +0000] "POST /functions/v1/discovery-file HTTP/1.1" 200 812 "-" "Bun/1.4.5"',
    '172.18.0.9 - - [26/Dec/2026:21:02:10 +0000] "POST /rest/v1/rpc/discovery_file_commit HTTP/1.1" 200 90 "-" "Deno/2.1.4 (variant; SupabaseEdgeRuntime/1.74.2)"',
    '2026/12/26 21:02:11 [warn] 1156#0: *278 a client request body is buffered to a temporary file',
    '172.18.0.9 - - [26/Dec/2026:21:02:13 +0000] "POST /functions/v1/discovery-file-read HTTP/1.1" 202 0 "-" "Deno/2.1.4 (variant; SupabaseEdgeRuntime/1.74.2)"',
    '172.18.0.1 - - [26/Dec/2026:21:02:14 +0000] "POST /functions/v1/discovery-conversation HTTP/1.1" 200 1986 "-" "Bun/1.4.5"',
  ].join('\n');

  it('keeps every function call the test itself did not make', () => {
    expect(parseGatewayLog(LOG)).toHaveLength(4);
    expect(edgeFunctionCalls(parseGatewayLog(LOG))).toEqual(['POST /functions/v1/discovery-file-read']);
  });

  it('sees a second background function call', () => {
    const planted = `${LOG}\n172.18.0.9 - - [26/Dec/2026:21:02:13 +0000] "POST /functions/v1/discovery-file-safety HTTP/1.1" 200 0 "-" "Deno/2.1.4 (variant; SupabaseEdgeRuntime/1.74.2)"`;
    expect(edgeFunctionCalls(parseGatewayLog(planted))).toEqual(['POST /functions/v1/discovery-file-read', 'POST /functions/v1/discovery-file-safety']);
  });

  it('sees a function call the database made', () => {
    const planted = `${LOG}\n172.18.0.4 - - [26/Dec/2026:21:03:00 +0000] "POST /functions/v1/file-scan HTTP/1.1" 200 0 "-" "pg_net/0.14.0"`;
    expect(edgeFunctionCalls(parseGatewayLog(planted))).toEqual(['POST /functions/v1/discovery-file-read', 'POST /functions/v1/file-scan']);
  });
});
