import { decideDiscoveryFile } from '../_shared/discovery-file-write.ts';
import { FILE_MAX_BYTES, screenFile, type FileRow } from '../_shared/discovery-files.ts';
import { discoveryFileWorker, readJsonBody, writeRoute } from '../_shared/edge.ts';
import { organizationIdField, refuseWrite } from '../_shared/write-routes.ts';

const uploads = new WeakMap<Record<string, unknown>, File>();

// The edge runtime truncates multipart filenames at semicolons and equals signs.
function uploadName(bytes: ArrayBuffer, contentType: string) {
  const boundary = contentType.match(/;\s*boundary=(?:"([^"]+)"|([^;\s]+))/i);
  if (!boundary) return;
  const body = new TextDecoder().decode(bytes);
  const delimiter = '--' + (boundary[1] ?? boundary[2]) + '\r\n';
  let start = body.indexOf(delimiter);
  while (start !== -1) {
    start += delimiter.length;
    const end = body.indexOf('\r\n\r\n', start);
    if (end === -1) return;
    const headers = body.slice(start, end);
    const name = headers.match(/^content-disposition:\s*form-data;\s*name="file";\s*filename="([^"]*)"/im)?.[1];
    if (name !== undefined) return name.replaceAll('%22', '"').replaceAll('%0D', '\r').replaceAll('%0A', '\n');
    start = body.indexOf('\r\n' + delimiter, end);
    if (start !== -1) start += 2;
  }
}

Deno.serve(writeRoute({
  name: 'discovery-file', target: organizationIdField,
  readBody: async (request) => {
    const contentType = request.headers.get('content-type');
    if (!contentType?.startsWith('multipart/form-data')) {
      const body = await readJsonBody(request);
      if (body.ok && body.value.fileId) body.value.file = { id: body.value.fileId };
      return body;
    }
    if (Number(request.headers.get('content-length')) > FILE_MAX_BYTES + 65536) {
      return { ok: false, kind: 'file-too-large', status: 413, reason: 'Choose a file of 10 MB or less.' };
    }
    const bytes = await request.arrayBuffer().catch(() => null);
    const form = bytes && await new Response(bytes, { headers: { 'content-type': contentType } }).formData().catch(() => null);
    if (bytes === null || form === null) return { ok: false, kind: 'invalid-request', status: 400, reason: 'Add a file as a multipart upload.' };
    const file = form.get('file');
    if (!(file instanceof File)) return { ok: false, reason: 'Choose a file to add.' };
    if (file.size > FILE_MAX_BYTES) return { ok: false, kind: 'file-too-large', status: 413, reason: 'Choose a file of 10 MB or less.' };
    const contentHash = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await file.arrayBuffer()))]
      .map((byte) => byte.toString(16).padStart(2, '0')).join('');
    const value = { action: form.get('action') ?? 'add', organizationId: form.get('organizationId'), projectId: form.get('projectId'),
      file: { id: crypto.randomUUID(), name: uploadName(bytes, contentType) ?? file.name, sizeBytes: file.size, mediaType: file.type.split(';')[0].trim().toLowerCase(), contentHash } };
    uploads.set(value.file, file);
    return { ok: true, value };
  },
  decide: decideDiscoveryFile,
  prepare: async (_caller, args, reads) => {
    const project = await reads.project(args.p_project_id);
    if (!project.ok) throw new Error(project.detail);
    if (!project.rows.some((row) => row.org_id === args.p_organization_id)) return refuseWrite('no-such-project', 409, 'No such project in this organisation.');
    if (args.p_action === 'remove') return { ok: true, args };
    const upload = uploads.get(args.p_file);
    if (upload === undefined) return refuseWrite('invalid-request', 400, 'Add a file as a multipart upload.');
    const stored = await discoveryFileWorker().upload(args.p_project_id, String(args.p_file.id), upload);
    if (!stored.ok) throw new Error('The file could not be stored.');
    return { ok: true, args };
  },
  commitRefused: async (args) => {
    if (args.p_action === 'add') await discoveryFileWorker().removeUpload(args.p_project_id, String(args.p_file.id));
  },
  render: (value) => {
    const row = value as FileRow;
    if (row.removed_at === null) EdgeRuntime.waitUntil(discoveryFileWorker().startRead(row));
    return { file: screenFile(row) };
  },
}));
