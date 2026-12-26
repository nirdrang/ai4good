import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

import { readLocalConfig } from '../../harness/local-stack.ts';
import { splitSqlStatements } from '../req-001/_policy-scan.ts';
import { lineOf, posix, productFiles, REPO_ROOT, type SourceFile } from '../req-002/_source-scan.ts';

const QUOTE = `['"\`]`;
const specifier = (names: string) => new RegExp(`${QUOTE}(?:npm:)?(?:${names})(?:@[^'"\`]*)?(?:/[^'"\`]*)?${QUOTE}`, 'gi');

const SCAN_HOOKS: ReadonlyArray<{ what: string; pattern: RegExp }> = [
  { what: 'an antivirus engine package (ClamAV)', pattern: specifier('clamscan|clamdjs|clamav\\.js|node-clam|clamd-client') },
  { what: 'an antivirus engine call (ClamAV)', pattern: /\/\/clam(?:av|d)\b|\bNodeClam\b|\bclamd\.\w+\(/gi },
  { what: 'an antivirus service (VirusTotal)', pattern: /\bvirustotal\.com\b/gi },
  { what: 'an antivirus service package (VirusTotal)', pattern: specifier('virustotal[\\w.-]*') },
  { what: 'a content moderation endpoint', pattern: /\/moderations\b|\bmoderations\.create\b/gi },
  { what: 'a content moderation model', pattern: /\bomni-moderation\b|\btext-moderation-/gi },
  { what: 'a PII scanner (Presidio)', pattern: /\bpresidio-(?:analyzer|anonymizer|image-redactor)\b/gi },
  { what: 'a DLP scanner (Google DLP)', pattern: /\bdlp\.googleapis\.com\b|@google-cloud\/dlp\b/gi },
  { what: 'a PII scanner (AWS Comprehend)', pattern: /\bclient-comprehend\b|\bcomprehend\.[a-z0-9-]+\.amazonaws\.com\b|\bDetectPiiEntities\b/gi },
  { what: 'an image scanner (AWS Rekognition)', pattern: /\bclient-rekognition\b|\brekognition\.[a-z0-9-]+\.amazonaws\.com\b|\bRekognitionClient\b|\bDetectModerationLabels\b/gi },
  { what: 'a DLP scanner (AWS Macie)', pattern: /\bclient-macie2?\b|\bmacie2?\.[a-z0-9-]+\.amazonaws\.com\b/gi },
];

const SCRIPT_ROOTS = ['supabase/functions', 'src'] as const;
const SCRIPT_EXTENSIONS = ['.js', '.mjs', '.cjs', '.jsx'];

export function scriptFiles(root: string = REPO_ROOT): SourceFile[] {
  const found: SourceFile[] = [];
  const walk = (dir: string, relative: string): void => {
    for (const name of readdirSync(dir)) {
      if (name === 'node_modules') continue;
      const full = join(dir, name);
      const rel = posix(`${relative}${name}`);
      if (statSync(full).isDirectory()) walk(full, `${rel}/`);
      else if (SCRIPT_EXTENSIONS.some((extension) => name.endsWith(extension))) found.push({ path: rel, text: readFileSync(full, 'utf8') });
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
  problems.push(...jobFileProblems(files.filter((file) => file.path.startsWith('supabase/migrations/'))));
  return problems.sort();
}

const JOB_HOOK = /\bcron\.schedule\b|\bpgmq\.|\bnet\.http_(?:post|get|delete)\b/i;
const UPLOADED_FILES = /\bdiscovery[-_]files\b|\bstorage\.objects\b/i;
const PUBLIC_CALL = /\bpublic\.(\w+)\s*\(/gi;
const FUNCTION_HEAD = /^create\s+(?:or\s+replace\s+)?function\s+public\.(\w+)\s*\(/i;

type Located = { sql: string; path: string; lineAt: (index: number) => number };

function commentEnd(text: string, at: number): number | null {
  if (text.startsWith('--', at)) {
    const end = text.indexOf('\n', at);
    return end === -1 ? text.length : end;
  }
  if (text.startsWith('/*', at)) {
    const end = text.indexOf('*/', at + 2);
    return end === -1 ? text.length : end + 2;
  }
  return null;
}

function locatedStatements(file: SourceFile): Located[] {
  const { text } = file;
  const located: Located[] = [];
  let at = 0;
  for (const sql of splitSqlStatements(text)) {
    const offsets: number[] = [];
    while (at < text.length && sql[0] !== text[at]) at = commentEnd(text, at) ?? at + 1;
    for (let k = 0; k < sql.length;) {
      if (text[at] === sql[k]) {
        offsets.push(at);
        at += 1;
        k += 1;
        continue;
      }
      const end = commentEnd(text, at);
      if (end === null) throw new Error(`${file.path}:${lineOf(text, at)}: cannot place a split statement back in its file`);
      offsets.push(at);
      at = end;
      k += 1;
    }
    located.push({ sql, path: file.path, lineAt: (index) => lineOf(text, offsets[index] ?? 0) });
  }
  return located;
}

export function uploadedFileReaches(
  sql: string,
  definitionOf: (name: string) => string | undefined,
  self?: string,
): Array<{ via: string | null; match: string }> {
  const reaches: Array<{ via: string | null; match: string }> = [];
  const direct = UPLOADED_FILES.exec(sql);
  if (direct) reaches.push({ via: null, match: direct[0] });
  const seen = new Set<string>(self === undefined ? [] : [self]);
  const queue = [...sql.matchAll(PUBLIC_CALL)].map((call) => call[1]!.toLowerCase());
  while (queue.length > 0) {
    const name = queue.shift()!;
    if (seen.has(name)) continue;
    seen.add(name);
    const body = definitionOf(name);
    if (body === undefined) continue;
    const found = UPLOADED_FILES.exec(body);
    if (found) reaches.push({ via: name, match: found[0] });
    queue.push(...[...body.matchAll(PUBLIC_CALL)].map((call) => call[1]!.toLowerCase()));
  }
  return reaches;
}

function jobFileProblems(migrations: readonly SourceFile[]): string[] {
  const statements = [...migrations].sort((a, b) => a.path.localeCompare(b.path)).flatMap(locatedStatements);
  const definitions = new Map<string, Located>();
  for (const statement of statements) {
    const head = FUNCTION_HEAD.exec(statement.sql);
    if (head) definitions.set(head[1]!.toLowerCase(), statement);
  }
  const problems: string[] = [];
  for (const statement of statements) {
    const hook = JOB_HOOK.exec(statement.sql);
    if (!hook) continue;
    const where = `${statement.path}:${statement.lineAt(hook.index)}`;
    for (const reach of uploadedFileReaches(statement.sql, (name) => definitions.get(name)?.sql, FUNCTION_HEAD.exec(statement.sql)?.[1]?.toLowerCase())) {
      if (reach.via === null) {
        problems.push(`${where}: a job hook ${JSON.stringify(hook[0])} references uploaded files ${JSON.stringify(reach.match)}`);
      } else {
        const definition = definitions.get(reach.via)!;
        const at = `${definition.path}:${definition.lineAt(UPLOADED_FILES.exec(definition.sql)!.index)}`;
        problems.push(`${where}: a job hook ${JSON.stringify(hook[0])} reaches public.${reach.via}, which references uploaded files ${JSON.stringify(reach.match)} at ${at}`);
      }
    }
  }
  return problems;
}

export function uploadScanProblems(): string[] {
  return scanUploadScanning([...productFiles('AT-032.07'), ...scriptFiles()]);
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

export function gatewayRequestsSince(since: Date): GatewayRequest[] {
  const container = `supabase_kong_${readLocalConfig().projectId}`;
  const read = spawnSync('docker', ['logs', '--since', since.toISOString(), container], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  if (read.status !== 0) throw new Error(`docker logs ${container} exited ${read.status}: ${read.error?.message ?? read.stderr}`);
  return parseGatewayLog(read.stdout);
}
