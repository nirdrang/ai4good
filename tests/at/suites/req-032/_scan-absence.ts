import { lineOf, productFiles, type SourceFile } from '../req-002/_source-scan.ts';

export const SCAN_HOOKS: ReadonlyArray<{ what: string; pattern: RegExp }> = [
  { what: 'an antivirus engine (ClamAV)', pattern: /\bclam(?:av|d|scan)\b/gi },
  { what: 'an antivirus service (VirusTotal)', pattern: /\bvirus-?total\b/gi },
  { what: 'a malware or antivirus check', pattern: /\bmalware\b|\banti-?virus\b/gi },
  { what: 'a content moderation endpoint', pattern: /\/moderations\b|\bmoderations\.create\b/gi },
  { what: 'a content moderation model', pattern: /\bomni-moderation\b|\btext-moderation-/gi },
  { what: 'a PII scanner (Presidio)', pattern: /\bpresidio\b/gi },
  { what: 'a DLP scanner (Google DLP)', pattern: /\bdlp\.googleapis\.com\b|@google-cloud\/dlp\b/gi },
  { what: 'a PII scanner (AWS Comprehend)', pattern: /\bclient-comprehend\b|\bcomprehend\.[a-z0-9-]+\.amazonaws\.com\b|\bDetectPiiEntities\b/gi },
  { what: 'an image scanner (AWS Rekognition)', pattern: /\brekognition\b/gi },
  { what: 'a DLP scanner (AWS Macie)', pattern: /\bclient-macie2?\b|\bmacie2?\.[a-z0-9-]+\.amazonaws\.com\b/gi },
  { what: 'a scheduled job (pg_cron)', pattern: /\bpg_cron\b|\bcron\.schedule\b/gi },
  { what: 'a job queue (pgmq)', pattern: /\bpgmq\b/gi },
  { what: 'an asynchronous database call (pg_net)', pattern: /\bpg_net\b|\bnet\.http_(?:post|get|delete)\b/gi },
];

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

export function uploadScanProblems(): string[] {
  return scanUploadScanning(productFiles('AT-032.07'));
}
