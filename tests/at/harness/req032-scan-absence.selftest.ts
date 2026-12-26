import { describe, expect, it } from 'vitest';

import { scanUploadScanning } from '../suites/req-032/_scan-absence.ts';

const MIGRATION = { path: 'supabase/migrations/0001_files.sql', text: 'create table public.discovery_files (id uuid primary key);' };
const ROUTE = 'supabase/functions/discovery-file/index.ts';

const PLANTED: ReadonlyArray<[string, string]> = [
  ['ClamAV', "import { scan } from 'clamscan';\nawait fetch('tcp://clamd:3310');"],
  ['VirusTotal', "await fetch('https://www.virustotal.com/api/v3/files');"],
  ['malware wording', "const verdict = await check(bytes, 'malware');\nconst antivirus = true;"],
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
      `${ROUTE}:3: an antivirus engine (ClamAV) "clamd"`,
    ]);
  });

  it('refuses to report an absence over no source', () => {
    expect(() => scanUploadScanning([])).toThrow(/no product source/);
    expect(() => scanUploadScanning([{ path: ROUTE, text: '' }])).toThrow(/no SQL migrations/);
  });
});
