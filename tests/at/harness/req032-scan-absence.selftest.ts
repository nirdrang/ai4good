import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { edgeFunctionCalls, parseGatewayLog, scanUploadScanning, scriptFiles, storedFileRequests, uploadedFileReaders } from '../suites/req-032/_scan-absence.ts';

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
  ['a scanner host in a constant', "const host = 'www.virustotal.com';"],
  ['a scanner address', "await fetch('https://comprehend.eu-west-1.amazonaws.com/');"],
  ['AWS Rekognition', "import { RekognitionClient } from '@aws-sdk/client-rekognition';"],
  ['AWS Macie', "import { Macie2Client } from '@aws-sdk/client-macie2';"],
  ['ClamAV over TCP', "await Deno.connect({ hostname: 'clamd', port: 3310 });"],
  ['the ClamAV command', "new Deno.Command('/usr/bin/clamdscan', { args: ['-'] });"],
  ['a ClamAV package from a CDN', "import av from 'https://esm.sh/clamdjs@0.4.3';"],
  ['a VirusTotal package from a CDN', "import vt from 'https://esm.sh/virustotal-api@2';"],
  ['an AWS address with a region variable', 'await fetch(`https://comprehend.${region}.amazonaws.com/`);'],
  ['an AWS FIPS address', "await fetch('https://rekognition-fips.us-east-1.amazonaws.com/');"],
  ['an AWS Macie address with a region call', "await fetch(`https://macie2.${Deno.env.get('AWS_REGION')}.amazonaws.com/findings`);"],
  ['a regional Google DLP address', "await fetch('https://eu-dlp.googleapis.com/v2/projects/p/content:inspect');"],
  ['a Google DLP regional endpoint', "await fetch('https://dlp.europe-west1.rep.googleapis.com/v2/projects/p/content:inspect');"],
  ['a scanner alias in an import map', '{ "imports": { "av-engine": "npm:clamscan@2.1.2" } }'],
];

describe('scanUploadScanning', () => {
  it('passes a clean upload route', () => {
    const route = "const stored = await discoveryFileWorker().upload(projectId, fileId, upload);\nEdgeRuntime.waitUntil(discoveryFileWorker().startRead(row));";
    expect(scanUploadScanning([MIGRATION, { path: ROUTE, text: route }])).toEqual([]);
  });

  it('passes the product disclosure that files are not scanned', () => {
    const copy = "<p>Files you attach are not scanned for viruses, malware or secrets.</p>\nconst note = 'No antivirus, ClamAV, VirusTotal, Presidio or Rekognition check runs on your files.';\n// No file is sent to virustotal.com or dlp.googleapis.com.";
    expect(scanUploadScanning([MIGRATION, { path: 'src/components/files/FileNotice.tsx', text: copy }])).toEqual([]);
  });

  it.each(PLANTED)('flags %s in an edge function', (_, text) => {
    const problems = scanUploadScanning([MIGRATION, { path: ROUTE, text }]);
    expect(problems.length).toBeGreaterThan(0);
    for (const problem of problems) expect(problem).toMatch(new RegExp(`^${ROUTE}:\\d+: `));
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

  it('reads other script modules and import maps under the functions and the app, and skips node_modules', () => {
    const root = mkdtempSync(join(tmpdir(), 'req032-scripts-'));
    try {
      for (const dir of ['supabase/functions/_shared', 'src/lib', 'src/node_modules/x']) mkdirSync(join(root, dir), { recursive: true });
      for (const file of ['supabase/functions/_shared/av.js', 'src/lib/a.mjs', 'src/lib/b.cjs', 'src/lib/c.jsx', 'src/lib/d.ts', 'src/lib/e.mts', 'src/lib/f.cts', 'supabase/functions/deno.json', 'src/node_modules/x/e.js']) {
        writeFileSync(join(root, file), 'export {};');
      }
      expect(scriptFiles(root).map((file) => file.path).sort()).toEqual(['src/lib/a.mjs', 'src/lib/b.cjs', 'src/lib/c.jsx', 'src/lib/e.mts', 'src/lib/f.cts', 'supabase/functions/_shared/av.js', 'supabase/functions/deno.json']);
    } finally { rmSync(root, { recursive: true, force: true }); }
  });

  it('refuses to report an absence over no source', () => {
    expect(() => scanUploadScanning([])).toThrow(/no product source/);
    expect(() => scanUploadScanning([{ path: ROUTE, text: '' }])).toThrow(/no SQL migrations/);
  });
});

describe('uploadedFileReaders', () => {
  const at = (text: string) => uploadedFileReaders([{ path: 'supabase/functions/file-check/index.ts', text }]);

  it.each([
    ['the storage address', 'await fetch(`${url}/storage/v1/object/discovery-files/${projectId}/${fileId}`);'],
    ['the storage client', "await client.storage.from('discovery-files').download(path);"],
    ['the file worker', 'await discoveryFileWorker().download(projectId, fileId);'],
    ['a renamed file worker', 'const files = discoveryFileWorker();\nawait files.download(projectId, fileId);'],
    ['a destructured file worker', 'const { download } = discoveryFileWorker();\nawait download(projectId, fileId);'],
    ['a signed link', 'await discoveryFileWorker().sign(projectId, fileId, 60);'],
  ])('names a function that opens a file through %s', (_, text) => {
    expect(at(text)).toEqual(['supabase/functions/file-check/index.ts']);
  });

  it('passes a file that only talks about downloads and sign-in', () => {
    expect(at("await discoveryFileWorker().startRead(row);\n// Volunteers download files after sign-in.\nconst note = 'Please sign in to download.';")).toEqual([]);
  });

  it('passes code that only imports the file types or uses another bucket', () => {
    expect(at("import type { FileRow } from '../_shared/discovery-files.ts';\nawait client.storage.from('exports').download(path);")).toEqual([]);
  });
});

describe('storedFileRequests', () => {
  const line = (method: string, path: string) => `172.18.0.11 - - [26/Dec/2026:22:35:12 +0000] "${method} ${path} HTTP/1.1" 200 638 "-" "Deno/2.1.4 (variant; SupabaseEdgeRuntime/1.74.2)"`;

  it('keeps every request for the file, a second read included, and no other file', () => {
    const log = [
      line('POST', '/storage/v1/object/discovery-files/p1/f1'),
      line('GET', '/storage/v1/object/discovery-files/p1/f1'),
      line('GET', '/storage/v1/object/discovery-files/p1/f2'),
      line('GET', '/storage/v1/object/discovery-files/p1/f1'),
    ].join('\n');
    expect(storedFileRequests(parseGatewayLog(log), 'f1')).toEqual([
      'POST /storage/v1/object/discovery-files/p1/f1',
      'GET /storage/v1/object/discovery-files/p1/f1',
      'GET /storage/v1/object/discovery-files/p1/f1',
    ]);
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
