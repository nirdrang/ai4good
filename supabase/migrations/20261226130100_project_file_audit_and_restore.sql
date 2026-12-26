create or replace function public.discovery_file_commit(
  p_account_id uuid, p_organization_id uuid, p_project_id uuid, p_action text, p_file jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_role public.org_role; v_project public.projects; v_revision bigint; v_file public.discovery_files; v_document jsonb;
begin
  perform public.assert_account_active(p_account_id);
  if not exists (select 1 from public.accounts where id = p_account_id and account_type = 'ngo') then
    raise exception 'only NGO accounts may add or remove Discovery files' using errcode = '42501', detail = 'not-an-ngo-account';
  end if;
  perform 1 from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may add or remove files' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if exists (select 1 from public.organizations where id = p_organization_id and discovery_disabled_at is not null) then
    raise exception 'Discovery is switched off for this organisation' using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'verify your email before adding files' using errcode = '42501', detail = 'email-unverified';
  end if;
  select * into v_project from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  if not exists (select 1 from public.need_intakes where project_id = p_project_id and stage = 'discovery_in_progress') then
    raise exception 'the need is not in Discovery' using errcode = 'P0001', detail = 'need-not-in-discovery';
  end if;
  select max(revision) into v_revision from public.brief_revisions where project_id = p_project_id;
  if exists (select 1 from public.discovery_confirmations where project_id = p_project_id and revision = v_revision) then
    raise exception 'Discovery is finished. No files can be added or removed.' using errcode = 'P0001', detail = 'finished';
  end if;
  if p_action = 'remove' then
    update public.discovery_files set removed_at = clock_timestamp(), removed_by = p_account_id
      where id = (p_file->>'id')::uuid and project_id = p_project_id and removed_at is null returning * into v_file;
    if not found then
      raise exception 'the file is not in this project' using errcode = 'P0001', detail = 'no-such-file';
    end if;
    perform public.append_audit_event('project_file_removed', p_account_id, null, p_organization_id, 'project file removed',
      jsonb_build_object('projectId', p_project_id, 'fileId', v_file.id, 'name', v_file.name), v_file.removed_at);
    select revision, document into v_revision, v_document from public.brief_revisions
      where project_id = p_project_id order by revision desc limit 1 for update;
    if not exists (select 1 from public.prd_records where project_id = p_project_id)
      and jsonb_typeof(v_document->'fileFacts') = 'array' and exists (
      select 1 from jsonb_array_elements(v_document->'fileFacts') as fact where fact#>>'{source,fileId}' = v_file.id::text
    ) then
      insert into public.brief_revisions(project_id, revision, document, created_by)
        values (p_project_id, v_revision + 1, jsonb_set(v_document, '{fileFacts}', coalesce((
          select jsonb_agg(fact order by position) from jsonb_array_elements(v_document->'fileFacts') with ordinality as kept(fact, position)
            where fact#>>'{source,fileId}' is distinct from v_file.id::text
        ), '[]'::jsonb)), p_account_id);
    end if;
    return to_jsonb(v_file);
  elsif p_action is distinct from 'add' then
    raise exception 'a file action must be add or remove' using errcode = '22023', detail = 'invalid-request';
  end if;
  if v_project.funded_at is null and (select count(*) from public.discovery_files where project_id = p_project_id and removed_at is null) >= 3 then
    raise exception 'You can add up to three files during Discovery while this project is not funded. Remove a Discovery file to add another.'
      using errcode = 'P0001', detail = 'file-limit';
  end if;
  if (select coalesce(sum(size_bytes), 0) from public.discovery_files where project_id = p_project_id and removed_at is null)
      + (p_file->>'sizeBytes')::bigint > 104857600 then
    raise exception 'This project''s files can total 100 MB at most. Remove a file to add this one.'
      using errcode = 'P0001', detail = 'project-files-too-large';
  end if;
  if exists (select 1 from public.discovery_files where project_id = p_project_id and removed_at is null and content_hash = p_file->>'contentHash') then
    raise exception 'This file has already been added.' using errcode = 'P0001', detail = 'duplicate-file';
  end if;
  insert into public.discovery_files(id, project_id, name, media_type, size_bytes, content_hash, created_by)
    values ((p_file->>'id')::uuid, p_project_id, p_file->>'name', p_file->>'mediaType', (p_file->>'sizeBytes')::bigint, p_file->>'contentHash', p_account_id)
    returning * into v_file;
  perform public.append_audit_event('project_file_added', p_account_id, null, p_organization_id, 'project file added',
    jsonb_build_object('projectId', p_project_id, 'fileId', v_file.id, 'name', v_file.name), v_file.created_at);
  return to_jsonb(v_file);
end;
$$;
revoke execute on function public.discovery_file_commit(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_file_commit(uuid, uuid, uuid, text, jsonb) to service_role;

create function public.restore_project_file(p_admin_account_id uuid, p_file_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_project public.projects; v_file public.discovery_files; v_restored_at timestamptz;
begin
  perform public.assert_account_active(p_admin_account_id);
  perform 1 from public.accounts where id = p_admin_account_id and account_type = 'platform_admin';
  if not found then
    raise exception 'only a platform admin restores a project file' using errcode = '42501', detail = 'not-a-platform-admin';
  end if;
  select * into v_project from public.projects
    where id = (select project_id from public.discovery_files where id = p_file_id) for update;
  if not found then
    raise exception 'no such project file' using errcode = 'P0001', detail = 'no-such-file';
  end if;
  if v_project.deleted_at is not null then
    raise exception 'the project of this file is deleted' using errcode = 'P0001', detail = 'project-deleted';
  end if;
  select * into v_file from public.discovery_files where id = p_file_id for update;
  if v_file.removed_at is null then
    raise exception 'the file is not removed, so there is nothing to restore' using errcode = 'P0001', detail = 'not-removed';
  end if;
  if v_project.funded_at is null and (select count(*) from public.discovery_files where project_id = v_project.id and removed_at is null) >= 3 then
    raise exception 'the project already has three files and is not funded; remove a file before restoring this one'
      using errcode = 'P0001', detail = 'file-limit';
  end if;
  if (select coalesce(sum(size_bytes), 0) from public.discovery_files where project_id = v_project.id and removed_at is null)
      + v_file.size_bytes > 104857600 then
    raise exception 'restoring this file would take the project''s files past 100 MB'
      using errcode = 'P0001', detail = 'project-files-too-large';
  end if;
  if exists (select 1 from public.discovery_files where project_id = v_project.id and removed_at is null and content_hash = v_file.content_hash) then
    raise exception 'the project already holds a file with the same content' using errcode = 'P0001', detail = 'duplicate-file';
  end if;
  v_restored_at := clock_timestamp();
  update public.discovery_files set removed_at = null, removed_by = null where id = p_file_id returning * into v_file;
  perform public.append_audit_event('project_file_restored', p_admin_account_id, null, v_project.org_id, 'project file restored',
    jsonb_build_object('projectId', v_project.id, 'fileId', v_file.id, 'name', v_file.name), v_restored_at);
  return to_jsonb(v_file);
end;
$$;
revoke execute on function public.restore_project_file(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.restore_project_file(uuid, uuid) to service_role;

select public.append_audit_event('project_file_added', f.created_by, null, p.org_id, 'project file added',
    jsonb_build_object('projectId', f.project_id, 'fileId', f.id, 'name', f.name), f.created_at)
  from public.discovery_files f join public.projects p on p.id = f.project_id
  order by f.created_at, f.id;
select public.append_audit_event('project_file_removed', f.removed_by, null, p.org_id, 'project file removed',
    jsonb_build_object('projectId', f.project_id, 'fileId', f.id, 'name', f.name), f.removed_at)
  from public.discovery_files f join public.projects p on p.id = f.project_id
  where f.removed_at is not null
  order by f.removed_at, f.id;

notify pgrst, 'reload schema';
