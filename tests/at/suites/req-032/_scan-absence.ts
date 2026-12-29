import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { readLocalConfig } from '../../harness/local-stack.ts';
import { lineOf, posix, productFiles, REPO_ROOT, type SourceFile } from '../req-002/_source-scan.ts';

const QUOTE = `['"\`]`;
const specifier = (names: string) => new RegExp(`${QUOTE}(?:npm:|[^'"\`\\s]*/)?(?:${names})(?:@[^'"\`]*)?(?:/[^'"\`]*)?${QUOTE}`, 'gi');

const PART = '(?:\\$\\{[^}]*\\}|[\\w.-])+';
const host = (name: string) => `(?:${QUOTE}|//)(?:[\\w-]+\\.)*${name}\\b`;

const awsHost = (service: string) => host(`${service}(?:-fips)?\\.${PART}\\.amazonaws\\.com`);

const SCAN_HOOKS: ReadonlyArray<{ what: string; pattern: RegExp }> = [
  { what: 'an antivirus engine package (ClamAV)', pattern: specifier('clamscan|clamdjs|clamav\\.js|node-clam|clamd-client|clamdscan') },
  { what: 'an antivirus engine call (ClamAV)', pattern: /\/\/clam(?:av|d)\b|['"`]clam(?:av|d)(?::\d+)?['"`]|\bNodeClam\b|\bclamd\.\w+\(/gi },
  { what: 'an antivirus service (VirusTotal)', pattern: new RegExp(host('virustotal\\.com'), 'gi') },
  { what: 'an antivirus service package (VirusTotal)', pattern: specifier('virustotal[\\w.-]*') },
  { what: 'a content moderation endpoint', pattern: /\/moderations\b|\bmoderations\.create\b/gi },
  { what: 'a content moderation model', pattern: /\bomni-moderation\b|\btext-moderation-/gi },
  { what: 'a PII scanner (Presidio)', pattern: /\bpresidio-(?:analyzer|anonymizer|image-redactor)\b/gi },
  { what: 'a DLP scanner (Google DLP)', pattern: new RegExp(`${host(`(?:${PART}-)?dlp\\.(?:${PART}\\.rep\\.)?googleapis\\.com`)}|@google-cloud/dlp\\b`, 'gi') },
  { what: 'a PII scanner (AWS Comprehend)', pattern: new RegExp(`\\bclient-comprehend\\b|${awsHost('comprehend')}|\\bDetectPiiEntities`, 'gi') },
  { what: 'an image scanner (AWS Rekognition)', pattern: new RegExp(`\\bclient-rekognition\\b|${awsHost('rekognition')}|\\bRekognitionClient\\b|\\bDetectModerationLabels`, 'gi') },
  { what: 'a DLP scanner (AWS Macie)', pattern: new RegExp(`\\bclient-macie2?\\b|${awsHost('macie2?')}`, 'gi') },
];

const SCRIPT_ROOTS = ['supabase/functions', 'src'] as const;
const SCRIPT_FILE = /\.(?:[mc]?js|jsx|[mc]ts)$|^(?:deno\.jsonc?|import_map\.json)$/;

export function scriptFiles(root: string = REPO_ROOT): SourceFile[] {
  const found: SourceFile[] = [];
  const walk = (dir: string, relative: string): void => {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules') continue;
      const full = join(dir, name);
      const rel = posix(`${relative}${name}`);
      if (statSync(full).isDirectory()) walk(full, `${rel}/`);
      else if (SCRIPT_FILE.test(name)) found.push({ path: rel, text: readFileSync(full, 'utf8') });
    }
  };
  for (const scriptRoot of SCRIPT_ROOTS) walk(join(root, scriptRoot), `${scriptRoot}/`);
  return found;
}

export function scanUploadScanning(files: readonly SourceFile[]): string[] {
  if (files.length === 0) throw new Error('scanUploadScanning found no product source. Refusing to report an absence.');
  if (!files.some((file) => file.path.startsWith('supabase/migrations/'))) {
    throw new Error('scanUploadScanning found no SQL migrations under supabase/migrations/. Refusing to report an absence.');
  }
  const problems: string[] = [];
  for (const file of files) {
    for (const hook of SCAN_HOOKS) {
      for (const match of file.text.matchAll(hook.pattern)) {
        problems.push(`${file.path}:${lineOf(file.text, match.index ?? 0)}: ${hook.what} ${JSON.stringify(match[0])}`);
      }
    }
  }
  return problems.sort();
}

const FILE_WORKER = /\bdiscoveryFileWorker\b/;
const OPENS_FILE = /\.(?:download|sign)\b|\{[^{}]*\b(?:download|sign)\b[^{}]*\}\s*=/;
const FILE_BUCKET = /\/discovery-files\/|['"`]discovery-files['"`]/;

export function uploadedFileReaders(files: readonly SourceFile[]): string[] {
  return files.filter((file) => !file.path.endsWith('.sql')
    && (FILE_BUCKET.test(file.text) || (FILE_WORKER.test(file.text) && OPENS_FILE.test(file.text)))).map((file) => file.path).sort();
}

export function shippedSource(): SourceFile[] {
  return [...productFiles('AT-032.07'), ...scriptFiles()];
}

export type GatewayRequest = { method: string; path: string; status: number; agent: string };

const ACCESS_LINE = /^\S+ \S+ \S+ \[[^\]]+\] "(\S+) (\S+) [^"]*" (\d{3}) \S+ "[^"]*" "([^"]*)"/;

export function parseGatewayLog(text: string): GatewayRequest[] {
  const requests: GatewayRequest[] = [];
  for (const line of text.split('\n')) {
    const match = ACCESS_LINE.exec(line);
    if (match) requests.push({ method: match[1]!, path: match[2]!, status: Number(match[3]), agent: match[4]! });
  }
  return requests;
}

export function edgeFunctionCalls(requests: readonly GatewayRequest[]): string[] {
  return requests
    .filter((request) => !request.agent.startsWith('Bun/') && request.path.startsWith('/functions/v1/'))
    .map((request) => `${request.method} ${request.path}`);
}

export function storedFileRequests(requests: readonly GatewayRequest[], fileId: string): string[] {
  return requests
    .filter((request) => request.path.startsWith('/storage/v1/') && request.path.includes(fileId))
    .map((request) => `${request.method} ${request.path}`);
}

export function gatewayRequestsSince(since: Date): GatewayRequest[] {
  const container = `supabase_kong_${readLocalConfig().projectId}`;
  const read = spawnSync('docker', ['logs', '--since', since.toISOString(), container], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (read.status !== 0) throw new Error(`docker logs ${container} exited ${read.status}: ${read.error?.message ?? read.stderr}`);
  return parseGatewayLog(read.stdout);
}
