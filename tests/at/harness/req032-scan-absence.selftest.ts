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

const PLANTED_SQL: ReadonlyArray<[string, string]> = [
  ['pg_cron', "create extension pg_cron;\nselect cron.schedule('scan', '* * * * *', 'select 1');"],
  ['pgmq', "select pgmq.send('file_scans', '{}');"],
  ['pg_net', "select net.http_post('https://scanner.example/scan', '{}'::jsonb);"],
];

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

  it.each(PLANTED_SQL)('flags %s in a migration', (_, text) => {
    const planted = { path: 'supabase/migrations/0002_jobs.sql', text };
    const problems = scanUploadScanning([MIGRATION, planted]);
    expect(problems.length).toBeGreaterThan(0);
    for (const problem of problems) expect(problem).toMatch(/^supabase\/migrations\/0002_jobs\.sql:\d+: /);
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

  it('keeps only the function calls the edge runtime made', () => {
    expect(parseGatewayLog(LOG)).toHaveLength(4);
    expect(edgeFunctionCalls(parseGatewayLog(LOG))).toEqual(['POST /functions/v1/discovery-file-read']);
  });

  it('sees a second background function call', () => {
    const planted = `${LOG}\n172.18.0.9 - - [26/Dec/2026:21:02:13 +0000] "POST /functions/v1/discovery-file-safety HTTP/1.1" 200 0 "-" "Deno/2.1.4 (variant; SupabaseEdgeRuntime/1.74.2)"`;
    expect(edgeFunctionCalls(parseGatewayLog(planted))).toEqual(['POST /functions/v1/discovery-file-read', 'POST /functions/v1/discovery-file-safety']);
  });
});
