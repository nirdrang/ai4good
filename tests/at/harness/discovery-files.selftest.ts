import { expect, it } from 'vitest';
import { evolveBrief, snapshotOf } from '../../../supabase/functions/_shared/discovery-brief.ts';
import { testOpening } from './discovery-topic-plan.ts';
import { fileDigestContext, fileLimitReached, fileReport, parseFileDigest, screenFile, type FileRow } from '../../../supabase/functions/_shared/discovery-files.ts';
import { decideDiscoveryFile } from '../../../supabase/functions/_shared/discovery-file-write.ts';
import type { AccountWriteRouteInput } from '../../../supabase/functions/_shared/write-routes.ts';

it('counts only live Discovery files on unfunded projects', () => {
  const files = Array.from({ length: 3 }, () => ({}));
  expect(fileLimitReached(false, files)).toBe(true);
  expect(fileLimitReached(false, files.slice(0, 2))).toBe(false);
  expect(fileLimitReached(false, [...files.slice(0, 2), { removedAt: '2026-10-03' }])).toBe(false);
  expect(fileLimitReached(true, Array.from({ length: 100 }, () => ({})))).toBe(false);
});

it('accepts facts only for known sections and retains questions as digest data', () => {
  expect(parseFileDigest({ facts: [{ sectionId: 'unknown', text: 'fact' }], questions: [] }, ['usersToday'])).toBeNull();
  expect(parseFileDigest({ facts: [], questions: [42] }, ['usersToday'])).toBeNull();
  expect(parseFileDigest({ facts: [{ sectionId: 'usersToday', text: ' Volunteers ' }], questions: ['Who?'] }, ['usersToday']))
    .toEqual({ facts: [{ sectionId: 'usersToday', text: 'Volunteers' }], questions: ['Who?'] });
});

it('publishes file facts with provenance while every required topic remains open', () => {
  const version = testOpening('Coordinate kitchens');
  const result = evolveBrief(version, { kind: 'apply-file-facts', fileId: 'file', fileName: 'rota.pdf', facts: [
    { sectionId: 'usersToday', text: '45 volunteers across three kitchens' },
    { sectionId: 'measure', text: 'Two hours' },
  ] });
  expect(result.kind).toBe('changed');
  if (result.kind !== 'changed') throw new Error('the file fact was not published');
  expect(result.brief.revision).toBe(2);
  expect(result.brief.document.usersToday).toEqual({ text: '45 volunteers across three kitchens', source: { kind: 'file', fileId: 'file', fileName: 'rota.pdf' } });
  expect(Object.values(result.brief.document.topics).every((topic) => topic.state.kind === 'open')).toBe(true);
});

it('cites on each question the files whose facts share its topic', () => {
  let version = testOpening('Coordinate kitchens');
  const steps = [
    { kind: 'apply-file-facts', fileId: 'rules', fileName: 'volunteer-rules.pdf', facts: [
      { sectionId: 'priority', text: 'At most three shifts a week' },
      { sectionId: 'priority', text: 'Tell a coordinator a day before' },
    ] },
    { kind: 'apply-file-facts', fileId: 'notice', fileName: 'notice.png', facts: [{ sectionId: 'priority', text: 'Closed on Wednesdays' }] },
    { kind: 'ask-topic', topicId: 'priority', round: 1 },
    { kind: 'ask-topic', topicId: 'measure', round: 1 },
  ] as const;
  for (const command of steps) {
    const result = evolveBrief(version, command);
    if (result.kind !== 'changed') throw new Error(`${command.kind} did not change the brief`);
    version = result.brief;
  }
  const files = Object.fromEntries(snapshotOf(version).questions.map((question) => [question.topicId, question.files]));
  expect(files).toEqual({
    priority: [{ fileId: 'rules', fileName: 'volunteer-rules.pdf' }, { fileId: 'notice', fileName: 'notice.png' }],
    measure: [],
  });
});

it('projects progress, completion and failure to the screen contract', () => {
  const row = { id: 'file', name: 'rota.pdf', size_bytes: 20, status: 'reading', total_parts: 4, completed_parts: 2, digest: null } as FileRow;
  expect(screenFile(row).status).toEqual({ kind: 'reading', percent: 50 });
  expect(screenFile({ ...row, status: 'read', facts_count: 3 }).status).toEqual({ kind: 'ready', facts: 3 });
  expect(screenFile({ ...row, status: 'failed', failure_reason: 'Unreadable' }).status).toEqual({ kind: 'failed', reason: 'Unreadable' });
});

it('passes only completed live digests to later turns and composes the report', () => {
  const row = { id: 'file', name: 'rota.pdf', status: 'read', removed_at: null,
    digest: { facts: [{ sectionId: 'usersToday', text: '45 volunteers' }], questions: ['Which days?'] } } as FileRow;
  const context = fileDigestContext([row, { ...row, id: 'removed', removed_at: '2026-10-03' }, { ...row, id: 'reading', status: 'reading' }]);
  expect(context).toHaveLength(1);
  expect(context[0]!.content).toContain('45 volunteers');
  expect(context[0]!.content).toContain('Which days?');
  expect(fileReport(row)).toBe('I finished reading rota.pdf: 45 volunteers.');
  const two = { ...row, digest: { facts: [{ sectionId: 'usersToday', text: 'Three kitchens.' }, { sectionId: 'measure', text: 'Two hours' }], questions: [] } } as FileRow;
  expect(fileReport(two)).toBe('I finished reading rota.pdf: Three kitchens (1 more fact in Your files).');
});

it('refuses unsupported, oversized and non-admin uploads before storage', () => {
  const input = { caller: { id: 'ngo', emailVerified: true, githubHandle: null, githubUserId: null }, target: 'org', subject: null, ip: null,
    standing: { kind: 'account', accountType: 'ngo', lifecycle: 'active', orgExists: true, orgRole: 'admin', orgSeatAccountId: 'ngo', subject: null },
    body: { projectId: '00000000-0000-4000-8000-000000000001', action: 'add', file: {
      id: '00000000-0000-4000-8000-000000000002', name: 'rota.pdf', sizeBytes: 42, mediaType: 'application/pdf', contentHash: 'a'.repeat(64),
    } },
  } as AccountWriteRouteInput;
  expect(decideDiscoveryFile(input).ok).toBe(true);
  for (const mediaType of ['image/png', 'image/jpeg', 'image/gif', 'image/webp']) {
    expect(decideDiscoveryFile({ ...input, body: { ...input.body, file: { ...(input.body.file as object), mediaType } } }).ok, mediaType).toBe(true);
  }
  expect(decideDiscoveryFile({ ...input, body: { ...input.body, file: { ...(input.body.file as object), mediaType: 'text/csv' } } }))
    .toMatchObject({ ok: false, kind: 'unsupported-file-type', reason: 'Add a PDF or a picture (PNG, JPEG, GIF or WebP).' });
  expect(decideDiscoveryFile({ ...input, body: { ...input.body, file: { ...(input.body.file as object), sizeBytes: 10485761 } } })).toMatchObject({ ok: false, kind: 'file-too-large' });
  expect(decideDiscoveryFile({ ...input, body: { ...input.body, file: { ...(input.body.file as object), mediaType: 'application/zip' } } })).toMatchObject({ ok: false, kind: 'unsupported-file-type' });
  expect(decideDiscoveryFile({ ...input, standing: { ...input.standing, orgRole: 'member' } })).toMatchObject({ ok: false, kind: 'not-an-admin' });
});
