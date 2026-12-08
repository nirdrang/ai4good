alter table public.projects add column deleted_at timestamptz;
alter table public.projects drop constraint projects_name_check;
alter table public.projects add constraint projects_name_check check (name = '' or length(btrim(name)) > 0);

alter policy projects_select_org_member on public.projects
  using (public.viewer_is_org_member(org_id) and deleted_at is null);
alter policy projects_select_assigned_volunteer on public.projects
  using (assigned_volunteer_id = (select auth.uid()) and (select public.viewer_is_volunteer()) and deleted_at is null);
alter policy projects_select_platform_admin on public.projects
  using ((select public.viewer_is_platform_admin()) and deleted_at is null);

create unique index need_intakes_one_draft_per_org on public.need_intakes (org_id) where stage = 'draft';

create function public.viewer_project_is_live(p_project_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.projects where id = p_project_id and deleted_at is null);
$$;
revoke execute on function public.viewer_project_is_live(uuid) from public, anon, authenticated, service_role;
grant execute on function public.viewer_project_is_live(uuid) to authenticated, service_role;

alter policy need_intakes_select_org_member on public.need_intakes
  using (public.viewer_is_org_member(org_id) and public.viewer_project_is_live(project_id));
alter policy need_intakes_select_platform_admin on public.need_intakes
  using (public.viewer_is_platform_admin() and public.viewer_project_is_live(project_id));
alter policy discovery_turns_select_org_member on public.discovery_turns
  using (public.viewer_is_org_member(org_id) and public.viewer_project_is_live(project_id));
alter policy discovery_turns_select_platform_admin on public.discovery_turns
  using (public.viewer_is_platform_admin() and public.viewer_project_is_live(project_id));
alter policy discovery_scopes_select_org_member on public.discovery_scopes
  using (public.viewer_is_org_member(org_id) and public.viewer_project_is_live(project_id));
alter policy discovery_scopes_select_platform_admin on public.discovery_scopes
  using (public.viewer_is_platform_admin() and public.viewer_project_is_live(project_id));
alter policy discovery_declines_select_org_member on public.discovery_declines
  using ((select public.viewer_is_org_member(org_id)) and public.viewer_project_is_live(project_id));
alter policy discovery_declines_select_platform_admin on public.discovery_declines
  using ((select public.viewer_is_platform_admin()) and public.viewer_project_is_live(project_id));
alter policy brief_revisions_select_platform_admin on public.brief_revisions
  using ((select public.viewer_is_platform_admin()) and public.viewer_project_is_live(project_id));
alter policy discovery_brief_messages_select_platform_admin on public.discovery_brief_messages
  using ((select public.viewer_is_platform_admin()) and public.viewer_project_is_live(project_id));
alter policy discovery_confirmations_select_platform_admin on public.discovery_confirmations
  using ((select public.viewer_is_platform_admin()) and public.viewer_project_is_live(project_id));

create or replace function public.viewer_may_read_project_files(p_project_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.viewer_project_is_live(p_project_id) and (public.viewer_is_platform_admin() or exists (
    select 1 from public.projects p
     where p.id = p_project_id
       and (public.viewer_is_org_member(p.org_id)
            or (p.assigned_volunteer_id = (select auth.uid()) and public.viewer_is_volunteer()))
  ));
$$;
revoke execute on function public.viewer_may_read_project_files(uuid) from public, anon, authenticated, service_role;
grant execute on function public.viewer_may_read_project_files(uuid) to authenticated;

create or replace function public.viewer_discovery_brief(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_org uuid;
begin
  if p_project_id is null then
    return jsonb_build_object('revision', null, 'document', null, 'confirmation', null, 'lines', '[]'::jsonb);
  end if;
  select org_id into v_org from public.projects where id = p_project_id and deleted_at is null;
  if v_org is null
     or not (public.viewer_is_platform_admin() or public.viewer_is_org_member(v_org)) then
    return jsonb_build_object('revision', null, 'document', null, 'confirmation', null, 'lines', '[]'::jsonb);
  end if;
  return public.discovery_brief_payload(p_project_id);
end;
$$;
revoke execute on function public.viewer_discovery_brief(uuid) from public, anon, authenticated, service_role;
grant execute on function public.viewer_discovery_brief(uuid) to authenticated;

create or replace function public.prd_role(p_project uuid, p_account uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select case
    when exists (
      select 1
        from public.projects p
        join public.accounts a on a.id = p.assigned_volunteer_id
       where p.id = p_project
         and p.deleted_at is null
         and p.assigned_volunteer_id = p_account
         and a.account_type = 'volunteer'
         and a.lifecycle = 'active'
    ) then 'dev'
    when exists (
      select 1
        from public.projects p
        join public.org_memberships m on m.org_id = p.org_id and m.account_id = p_account
        join public.accounts a on a.id = m.account_id
       where p.id = p_project
         and p.deleted_at is null
         and a.account_type = 'ngo'
         and a.lifecycle = 'active'
    ) then 'ngo'
    else null
  end;
$$;
revoke execute on function public.prd_role(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.prd_role(uuid, uuid) to service_role;

create or replace function public.discovery_brief_commit(
  p_account_id uuid,
  p_organization_id uuid,
  p_project_id uuid,
  p_base_revision bigint,
  p_action text,
  p_document jsonb,
  p_person_line jsonb,
  p_confirmation jsonb,
  p_turn_deadline_seconds integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role public.org_role;
  v_need public.need_intakes;
  v_open public.discovery_turns;
  v_revision bigint;
  v_document jsonb;
  v_confirmed boolean;
  v_next bigint;
  v_email text;
  v_gaps jsonb;
  v_at timestamptz;
  v_hint text;
begin
  perform public.assert_account_active(p_account_id);
  if p_action is null or p_action not in ('edit', 'accept', 'ask', 'remove-label', 'finish')
     or p_turn_deadline_seconds is null or p_turn_deadline_seconds < 1
     or p_base_revision is null or p_base_revision < 1 then
    raise exception 'invalid Discovery brief request' using errcode = '22023', detail = 'invalid-request';
  end if;
  perform 1 from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships
    where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership in this organisation' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may change the Discovery brief' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if exists (
    select 1 from public.organizations
     where id = p_organization_id and discovery_disabled_at is not null
  ) then
    raise exception 'a platform admin switched Discovery off for this organisation'
      using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'a Discovery brief change needs a verified email address — this account is email-unverified. Use the verification link sent to the account address, then try again'
      using errcode = '42501', detail = 'email-unverified';
  end if;
  perform 1 from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  select * into v_need from public.need_intakes where project_id = p_project_id for share;
  if not found or v_need.stage <> 'discovery_in_progress' then
    raise exception 'the need is not in Discovery' using errcode = 'P0001', detail = 'need-not-in-discovery';
  end if;
  select revision, document into v_revision, v_document
    from public.brief_revisions
   where project_id = p_project_id
   order by revision desc
   limit 1
   for update;
  v_confirmed := v_revision is not null and exists (
    select 1 from public.discovery_confirmations
     where project_id = p_project_id and revision = v_revision
  );
  if v_confirmed and p_action in ('accept', 'ask', 'remove-label') then
    raise exception 'Discovery is finished. No further reply is charged.'
      using errcode = 'P0001', detail = 'finished';
  end if;
  if v_revision is null then
    raise exception 'Discovery has no brief yet.' using errcode = 'P0001', detail = 'invalid-request';
  end if;
  if p_base_revision is distinct from v_revision then
    v_hint := jsonb_build_object('revision', v_revision, 'document', v_document)::text;
    raise exception 'The brief changed. Review the latest revision.'
      using errcode = 'P0001', detail = 'stale-revision', hint = v_hint;
  end if;
  select * into v_open from public.discovery_turns
   where project_id = p_project_id and status = 'open' for update;
  if found and v_open.opened_at > clock_timestamp() - make_interval(secs => p_turn_deadline_seconds) then
    raise exception 'a Discovery turn is in flight' using errcode = 'P0001', detail = 'turn-in-flight';
  end if;
  if p_action = 'finish' and v_confirmed then
    return public.discovery_brief_payload(p_project_id);
  end if;
  if p_action = 'finish' then
    if p_document is not null or p_person_line is not null
       or p_confirmation is null or jsonb_typeof(p_confirmation) is distinct from 'object' then
      raise exception 'invalid Discovery finish' using errcode = '22023', detail = 'invalid-request';
    end if;
    if jsonb_typeof(p_confirmation->'acceptedGaps') = 'array' then
      v_gaps := p_confirmation->'acceptedGaps';
    elsif jsonb_typeof(p_confirmation->'accepted_gaps') = 'array' then
      v_gaps := p_confirmation->'accepted_gaps';
    else
      raise exception 'a Discovery finish must name the accepted gaps' using errcode = '22023', detail = 'invalid-request';
    end if;
    if p_confirmation->>'at' is null
       or (p_confirmation->>'revision') !~ '^[0-9]+$'
       or (p_confirmation->>'revision')::bigint is distinct from v_revision then
      raise exception 'a Discovery finish confirms the current revision' using errcode = '22023', detail = 'invalid-request';
    end if;
    begin
      v_at := (p_confirmation->>'at')::timestamptz;
    exception
      when invalid_datetime_format or datetime_field_overflow then
        raise exception 'a Discovery finish must name when it was confirmed'
          using errcode = '22023', detail = 'invalid-request';
    end;
    if v_at is null then
      raise exception 'a Discovery finish must name when it was confirmed'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    select email into v_email from auth.users where id = p_account_id;
    if v_email is null or btrim(v_email) = '' then
      raise exception 'the account has no email address to record as the approver'
        using errcode = 'P0001', detail = 'invalid-request';
    end if;
    insert into public.discovery_confirmations (project_id, revision, actor_id, actor_name, confirmed_at, accepted_gaps)
    values (p_project_id, v_revision, p_account_id, v_email, v_at, v_gaps);
    return public.discovery_brief_payload(p_project_id);
  end if;
  if p_confirmation is not null then
    raise exception 'only finish records a confirmation' using errcode = '22023', detail = 'invalid-request';
  end if;
  if p_document is null then
    if p_person_line is not null then
      raise exception 'a person line belongs to a new revision' using errcode = '22023', detail = 'invalid-request';
    end if;
    return public.discovery_brief_payload(p_project_id);
  end if;
  if jsonb_typeof(p_document) is distinct from 'object' or (p_document->>'schemaVersion') is distinct from '1' then
    raise exception 'invalid Discovery brief document' using errcode = '22023', detail = 'invalid-request';
  end if;
  v_next := v_revision + 1;
  if p_person_line is not null and (
    jsonb_typeof(p_person_line) is distinct from 'object'
    or p_person_line->>'role' is distinct from 'user'
    or p_person_line->>'id' is distinct from 'you-' || v_next::text
  ) then
    raise exception 'invalid Discovery brief person line' using errcode = '22023', detail = 'invalid-request';
  end if;
  insert into public.brief_revisions (project_id, revision, document, created_by)
  values (p_project_id, v_next, p_document, p_account_id);
  if p_person_line is not null then
    insert into public.discovery_brief_messages (project_id, revision, message_id, message)
    values (p_project_id, v_next, p_person_line->>'id', p_person_line);
  end if;
  return public.discovery_brief_payload(p_project_id);
end;
$$;
revoke execute on function public.discovery_brief_commit(uuid, uuid, uuid, bigint, text, jsonb, jsonb, jsonb, integer) from public, anon, authenticated, service_role;
grant execute on function public.discovery_brief_commit(uuid, uuid, uuid, bigint, text, jsonb, jsonb, jsonb, integer) to service_role;

create or replace function public.discovery_file_commit(
  p_account_id uuid, p_organization_id uuid, p_project_id uuid, p_action text, p_file jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_role public.org_role; v_project public.projects; v_revision bigint; v_file public.discovery_files;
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
  return to_jsonb(v_file);
end;
$$;
revoke execute on function public.discovery_file_commit(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_file_commit(uuid, uuid, uuid, text, jsonb) to service_role;

create or replace function public.discovery_scope_begin(
  p_account_id uuid, p_organization_id uuid, p_project_id uuid,
  p_action text, p_reason text, p_label text, p_settings jsonb, p_notice jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role public.org_role;
  v_project public.projects;
  v_need public.need_intakes;
  v_scope public.discovery_scopes;
  v_brief jsonb;
  v_confirmation jsonb;
  v_revision bigint;
  v_mission text;
  v_disabled_at timestamptz;
  v_disabled_reason text;
begin
  perform public.assert_account_active(p_account_id);
  select discovery_disabled_at, discovery_disabled_reason, mission
    into v_disabled_at, v_disabled_reason, v_mission
    from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships
    where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership in this organisation' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may write a Discovery scope' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if v_disabled_at is not null then
    raise exception 'a platform admin switched Discovery off for this organisation — %', v_disabled_reason
      using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'a Discovery scope write needs a verified email address — this account is email-unverified. Use the verification link sent to the account address, then try again'
      using errcode = '42501', detail = 'email-unverified';
  end if;
  if p_action is distinct from 'generate' or p_reason is not null or p_label is not null then
    raise exception 'PRD scope accepts generate only' using errcode = '22023', detail = 'invalid-request';
  end if;
  select * into v_project from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  select * into v_need from public.need_intakes where project_id = p_project_id;
  select revision, document into v_revision, v_brief from public.brief_revisions
    where project_id = p_project_id order by revision desc limit 1;
  select jsonb_build_object('revision', revision, 'approver', actor_name, 'at', confirmed_at, 'acceptedGaps', accepted_gaps)
    into v_confirmation from public.discovery_confirmations where project_id = p_project_id and revision = v_revision;
  if v_confirmation is null then
    raise exception 'PRD scope needs the current confirmed Discovery revision' using errcode = 'P0001', detail = 'elicitation-incomplete';
  end if;
  select * into v_scope from public.discovery_scopes where project_id = p_project_id and status = 'generating' for update;
  if found then
    if v_scope.opened_at > clock_timestamp() - make_interval(secs => (p_settings->>'turn_deadline_seconds')::integer) then
      raise exception 'a scope generation is in flight' using errcode = 'P0001', detail = 'generation-in-flight';
    end if;
    update public.discovery_scopes set status = 'failed', settled_at = clock_timestamp() where id = v_scope.id;
  end if;
  if exists (select 1 from public.discovery_scopes where project_id = p_project_id and status in ('current', 'superseded')) then
    raise exception 'a scope has already been generated' using errcode = 'P0001', detail = 'scope-already-generated';
  end if;
  select * into v_scope from public.discovery_scopes where project_id = p_project_id and status = 'failed' order by version desc limit 1 for update;
  if found then
    update public.discovery_scopes set id = gen_random_uuid(), status = 'generating', settled_at = null,
      elicitation = v_brief, requested_by = p_account_id, opened_at = clock_timestamp() where id = v_scope.id returning * into v_scope;
  else
    insert into public.discovery_scopes(project_id, org_id, version, status, requested_by, elicitation)
      values (p_project_id, p_organization_id, 1, 'generating', p_account_id, v_brief) returning * into v_scope;
  end if;
  return jsonb_build_object('done', false, 'scope', to_jsonb(v_scope),
    'confirmed', jsonb_build_object('brief', jsonb_build_object('revision', v_revision, 'document', v_brief), 'confirmation', v_confirmation),
    'need', to_jsonb(v_need) || jsonb_build_object('title', v_project.name));
end;
$$;
revoke execute on function public.discovery_scope_begin(uuid, uuid, uuid, text, text, text, jsonb, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_scope_begin(uuid, uuid, uuid, text, text, text, jsonb, jsonb) to service_role;

create or replace function public.discovery_turn_reserve(
  p_account_id uuid, p_organization_id uuid, p_project_id uuid, p_message text,
  p_settings jsonb
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_role public.org_role;
  v_project public.projects;
  v_need public.need_intakes;
  v_turn public.discovery_turns;
  v_existing public.discovery_turns;
  v_open public.discovery_turns;
  v_key text;
  v_read jsonb;
  v_debit jsonb;
  v_usage jsonb;
  v_max_output integer;
  v_reserved_micros bigint;
  v_reserved_credits integer;
  v_seq integer;
  v_billing public.discovery_billing;
  v_utc_day date;
  v_disabled_at timestamptz;
  v_disabled_reason text;
  v_revision bigint;
  v_document jsonb;
  v_topic_id text;
  v_topic jsonb;
  v_required integer := 0;
  v_ready boolean := true;
  v_next text;
begin
  perform public.assert_account_active(p_account_id);
  select discovery_disabled_at, discovery_disabled_reason into v_disabled_at, v_disabled_reason
    from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships
    where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'the caller holds no membership in this organisation' using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'only the organisation admin may send a Discovery message' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if v_disabled_at is not null then
    raise exception 'a platform admin switched Discovery off for this organisation — %', v_disabled_reason
      using errcode = 'P0001', detail = 'discovery-disabled';
  end if;
  if not exists (select 1 from auth.users where id = p_account_id and email_confirmed_at is not null) then
    raise exception 'a Discovery message needs a verified email address — this account is email-unverified. Use the verification link sent to the account address, then send the message again'
      using errcode = '42501', detail = 'email-unverified';
  end if;
  if jsonb_typeof(p_settings) is distinct from 'object'
    or p_settings->>'mode' is null or p_settings->>'mode' not in ('answer', 'opening')
    or p_settings->>'user_message_id' is null
    or length(p_settings->>'user_message_id') < 1 or length(p_settings->>'user_message_id') > 200
    or p_settings->>'assistant_message_id' is null
    or p_settings->>'assistant_message_id' !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    or jsonb_typeof(p_settings->'answers') is distinct from 'array'
    or jsonb_typeof(p_settings->'model') is distinct from 'string' or btrim(p_settings->>'model') = ''
    or jsonb_typeof(p_settings->'effort') is distinct from 'string' or btrim(p_settings->>'effort') = '' then
    raise exception 'invalid Discovery settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  if p_settings->>'mode' = 'answer' and (p_settings->>'expected_charge' is null or p_settings->>'expected_charge' not in ('free', 'paid')) then
    raise exception 'invalid Discovery settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  foreach v_key in array array['max_output_tokens', 'message_max_chars', 'turn_deadline_seconds'] loop
    if jsonb_typeof(p_settings->v_key) is distinct from 'number'
      or (p_settings->>v_key) !~ '^[0-9]+$' then
      raise exception 'invalid Discovery numeric setting %', v_key using errcode = '22023', detail = 'invalid-request';
    end if;
    if (p_settings->>v_key)::numeric > 2147483583
      or (p_settings->>v_key)::numeric = 0 then
      raise exception 'invalid Discovery numeric setting %', v_key using errcode = '22023', detail = 'invalid-request';
    end if;
  end loop;
  if p_message is not null and length(p_message) > (p_settings->>'message_max_chars')::integer then
    raise exception 'invalid Discovery message or settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  if p_settings->>'mode' = 'answer'
    and coalesce(btrim(p_message), '') = ''
    and jsonb_array_length(p_settings->'answers') = 0 then
    raise exception 'invalid Discovery message or settings' using errcode = '22023', detail = 'invalid-request';
  end if;
  select * into v_project from public.projects where id = p_project_id and org_id = p_organization_id and deleted_at is null for update;
  if not found then
    raise exception 'no such project in this organisation' using errcode = '23503', detail = 'no-such-project';
  end if;
  select * into v_need from public.need_intakes where project_id = p_project_id;
  if not found or v_need.stage <> 'discovery_in_progress' then
    raise exception 'the need is not in Discovery' using errcode = 'P0001', detail = 'need-not-in-discovery';
  end if;
  select * into v_existing from public.discovery_turns
    where project_id = p_project_id and user_message_id = p_settings->>'user_message_id'
      and (p_settings->>'mode' <> 'opening' or status in ('open', 'settled'))
    for update;
  if found then
    v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
    return public.discovery_reply_payload(
      v_existing, v_project, v_need,
      case when v_existing.status = 'open' then 'retry' else 'stored' end,
      v_usage
    );
  end if;
  if p_settings->>'mode' = 'opening' then
    select * into v_existing from public.discovery_turns
      where project_id = p_project_id and billing = 'opening' and status in ('open', 'settled')
      order by seq limit 1 for update;
    if found then
      v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
      return public.discovery_reply_payload(v_existing, v_project, v_need, 'stored', v_usage);
    end if;
  end if;
  select * into v_open from public.discovery_turns where project_id = p_project_id and status = 'open' for update;
  if found then
    if v_open.opened_at > clock_timestamp() - make_interval(secs => (p_settings->>'turn_deadline_seconds')::integer) then
      raise exception 'a Discovery turn is in flight' using errcode = 'P0001', detail = 'turn-in-flight';
    end if;
      update public.discovery_turns set status = 'abandoned', charged_credits = 0, settled_at = clock_timestamp()
        where id = v_open.id;
      if v_open.reserved_credits > 0 then
        perform public.discovery_spend_release(v_open.org_id, v_open.utc_day, v_open.reserved_credits);
      end if;

  end if;
  select revision, document into v_revision, v_document
    from public.brief_revisions
   where project_id = p_project_id
   order by revision desc
   limit 1
   for update;
  if p_settings->>'mode' = 'opening' then
    if v_revision is not null then
      raise exception 'Discovery already has a brief.' using errcode = 'P0001', detail = 'invalid-request';
    end if;
    v_billing := 'opening';
    v_reserved_credits := 0;
    v_read := public.discovery_allowance(p_account_id, p_organization_id, 'read', null);
    v_utc_day := (v_read->>'utc_day')::date;
  else
    if v_revision is not null and exists (
      select 1 from public.discovery_confirmations
       where project_id = p_project_id and revision = v_revision
    ) then
      raise exception 'Discovery is finished. No further reply is charged.'
        using errcode = 'P0001', detail = 'finished';
    end if;
    if v_revision is not null then
      for v_topic_id in select jsonb_array_elements_text(coalesce(v_document->'topicOrder', '[]'::jsonb))
      loop
        v_topic := v_document->'topics'->v_topic_id;
        if coalesce(v_topic->>'required', 'false') = 'true' then
          v_required := v_required + 1;
          if v_topic->'state'->>'kind' is distinct from 'agreed'
             or coalesce(v_topic->>'needsReview', 'false') = 'true' then
            v_ready := false;
          end if;
        end if;
      end loop;
      if v_required > 0 and v_ready then
        raise exception 'Discovery is ready for review. The AI has stopped asking questions.'
          using errcode = 'P0001', detail = 'discovery-ready';
      end if;
    end if;
    v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
    v_next := v_usage->>'next_reply';
    if v_next in ('free', 'paid') and v_next is distinct from p_settings->>'expected_charge' then
      raise exception 'The reply cost changed. Review the usage card, then send again.'
        using errcode = 'P0001', detail = 'mode-changed';
    end if;
    if v_next is distinct from 'free' and v_next is distinct from 'paid' then
      raise exception 'discovery_allowance refuses: organisation % has no Discovery credits left today — fund project fuel to continue now, or wait for the next UTC day', p_organization_id
        using errcode = 'P0001', detail = 'daily-limit';
    end if;
    if v_next = 'free' then
      v_billing := 'free';
      v_reserved_credits := 1;
      v_debit := public.discovery_allowance(p_account_id, p_organization_id, 'debit', 1);
      v_utc_day := (v_debit->>'utc_day')::date;
    else
      v_billing := 'fuel';
      v_reserved_credits := 0;
      v_read := public.discovery_allowance(p_account_id, p_organization_id, 'read', null);
      v_utc_day := (v_read->>'utc_day')::date;
    end if;
  end if;
  v_max_output := (p_settings->>'max_output_tokens')::integer;
  v_reserved_micros := 0;
  select coalesce(max(seq), 0) + 1 into v_seq from public.discovery_turns where project_id = p_project_id;
  insert into public.discovery_turns (
    project_id, org_id, seq, billing, utc_day, user_message, request_settings,
    max_output_tokens, reserved_micros, reserved_credits, opened_at,
    user_message_id, answers, base_revision
  ) values (
    p_project_id, p_organization_id, v_seq, v_billing, v_utc_day, coalesce(btrim(p_message), ''),
    jsonb_build_object(
      'model', p_settings->>'model', 'max_tokens', v_max_output, 'effort', p_settings->>'effort',
      'assistant_message_id', p_settings->>'assistant_message_id'
    ),
    v_max_output, v_reserved_micros, v_reserved_credits, clock_timestamp(),
    p_settings->>'user_message_id', p_settings->'answers', v_revision::integer
  ) returning * into v_turn;
  v_usage := public.discovery_usage(p_account_id, p_organization_id, p_project_id);
  return public.discovery_reply_payload(v_turn, v_project, v_need, null, v_usage);
end;
$$;
revoke execute on function public.discovery_turn_reserve(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.discovery_turn_reserve(uuid, uuid, uuid, text, jsonb) to service_role;


create or replace function public.read_public_project(p_project_id uuid)
returns table (project_id uuid, project_name text, organization_name text, need_stage text)
language sql stable security definer
set search_path = ''
as $$
  select p.id, p.name, o.name, n.stage::text
    from public.projects p
    join public.organizations o on o.id = p.org_id
    left join public.need_intakes n on n.project_id = p.id
   where p.id = p_project_id and p.deleted_at is null;
$$;
revoke execute on function public.read_public_project(uuid) from public, anon, authenticated, service_role;
grant execute on function public.read_public_project(uuid) to service_role;

create or replace function public.need_intake_submit(v_need public.need_intakes, p_account_id uuid)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_submitted_at timestamptz;
begin
  if v_need.stage = 'discovery_in_progress' then return false; end if;
  if (select name from public.projects where id = v_need.project_id) = '' then
    raise exception 'project_need refuses submission of %: the title is missing', v_need.project_id
      using errcode = '22023', detail = 'invalid-name';
  end if;
  if btrim(coalesce(v_need.description, ''), E' \t\r\n\f' || chr(160)) = '' then
    raise exception 'project_need refuses submission of %: the problem description is missing', v_need.project_id
      using errcode = 'P0001', detail = 'missing-description';
  end if;
  v_submitted_at := clock_timestamp();
  update public.need_intakes set stage = 'discovery_in_progress', submitted_at = v_submitted_at, updated_at = v_submitted_at
   where project_id = v_need.project_id;
  perform public.append_audit_event(
    'need_intake_submitted', p_account_id, null, v_need.org_id, 'need intake submitted',
    jsonb_build_object(
      'project_id', v_need.project_id, 'org_id', v_need.org_id,
      'title', (select name from public.projects where id = v_need.project_id),
      'description', v_need.description, 'urgency', v_need.urgency,
      'submitted_at', v_submitted_at
    ), v_submitted_at
  );
  return true;
end;
$$;
revoke execute on function public.need_intake_submit(public.need_intakes, uuid) from public, anon, authenticated, service_role;

create or replace function public.project_need(
  p_account_id uuid,
  p_organization_id uuid,
  p_action text,
  p_project_id uuid,
  p_payload jsonb
)
returns jsonb
language plpgsql security definer
set search_path = ''
as $$
declare
  v_need public.need_intakes;
  v_changed boolean;
  v_role public.org_role;
  v_project_id uuid;
  v_title text;
  v_description text;
  v_urgency text;
begin
  perform public.assert_account_active(p_account_id);

  perform 1 from public.organizations where id = p_organization_id for share;
  if not found then
    raise exception 'project_need refuses %: no such organisation', p_organization_id
      using errcode = '23503', detail = 'no-such-organisation';
  end if;
  select role into v_role from public.org_memberships
   where org_id = p_organization_id and account_id = p_account_id for share;
  if v_role is null then
    raise exception 'project_need refuses %: the caller holds no membership in organisation %', p_account_id, p_organization_id
      using errcode = '42501', detail = 'not-a-member';
  end if;
  if v_role <> 'admin' then
    raise exception 'project_need refuses %: only the admin of organisation % may write a need', p_account_id, p_organization_id
      using errcode = '42501', detail = 'not-an-admin';
  end if;

  if p_action = 'start' then
    if not public.has_platform_acknowledgment(p_account_id) then
      raise exception 'project_need refuses %: the account has not accepted the platform terms', p_account_id
        using errcode = '42501', detail = 'platform-acknowledgment-missing';
    end if;
    if exists (select 1 from public.need_intakes where org_id = p_organization_id and stage = 'draft') then
      raise exception 'project_need refuses %: organisation % already holds a draft', p_account_id, p_organization_id
        using errcode = 'P0001', detail = 'draft-exists';
    end if;
    if p_project_id is not null or jsonb_typeof(p_payload) is distinct from 'object' then
      raise exception 'project_need requires a start payload and no existing project id'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    if exists (select 1 from jsonb_object_keys(p_payload) as k(key) where key not in ('title', 'description', 'urgency')) then
      raise exception 'project_need refuses an unknown intake field'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    if jsonb_typeof(p_payload->'title') is distinct from 'string' then
      raise exception 'project_need requires a text title'
        using errcode = '22023', detail = 'invalid-name';
    end if;
    if (p_payload ? 'description' and jsonb_typeof(p_payload->'description') not in ('string', 'null'))
       or (p_payload ? 'urgency' and jsonb_typeof(p_payload->'urgency') not in ('string', 'null')) then
      raise exception 'project_need requires text intake fields'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    v_title := btrim(p_payload->>'title', E' \t\r\n\f' || chr(160));
    v_description := case when btrim(p_payload->>'description', E' \t\r\n\f' || chr(160)) <> '' then p_payload->>'description' else null end;
    v_urgency := p_payload->>'urgency';
    if v_urgency is not null and v_urgency not in ('urgent', 'soon', 'flexible') then
      raise exception 'project_need refuses an unknown urgency'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    if v_title = '' and v_description is null and v_urgency is null then
      raise exception 'project_need requires a title, a description or an urgency'
        using errcode = '22023', detail = 'invalid-name';
    end if;

    insert into public.projects (org_id, name) values (p_organization_id, v_title) returning id into v_project_id;
    insert into public.need_intakes (project_id, org_id, description, urgency)
      values (v_project_id, p_organization_id, v_description, v_urgency::public.need_urgency) returning * into v_need;
    v_changed := true;
  else
    select n.* into v_need from public.need_intakes n join public.projects p on p.id = n.project_id
     where n.project_id = p_project_id and p.org_id = p_organization_id and p.deleted_at is null for update of n;
    if not found then
      raise exception 'project_need refuses %: no such need in organisation %', p_project_id, p_organization_id
        using errcode = '42501', detail = 'no-such-need';
    end if;
    if (p_payload ? 'expectedUpdatedAt' and v_need.updated_at is distinct from (p_payload->>'expectedUpdatedAt')::timestamptz)
       or (p_action = 'save' and not p_payload ? 'expectedUpdatedAt' and v_need.stage <> 'draft') then
      raise exception 'project_need refuses %: the need changed after it was checked', p_project_id
        using errcode = 'P0001', detail = 'need-changed';
    end if;
    case p_action
      when 'save' then v_changed := public.need_intake_save(v_need, p_payload - 'expectedUpdatedAt');
      when 'submit' then v_changed := public.need_intake_submit(v_need, p_account_id);
      when 'discard' then
        if v_need.stage <> 'draft' then
          raise exception 'project_need refuses to discard %: only a draft can be discarded', p_project_id
            using errcode = '22023', detail = 'invalid-request';
        end if;
        delete from public.projects where id = p_project_id;
        return jsonb_build_object('need', null, 'changed', true);
      when 'delete' then
        if v_need.stage = 'draft' then
          raise exception 'project_need refuses to delete %: a draft is discarded, not deleted', p_project_id
            using errcode = '22023', detail = 'invalid-request';
        end if;
        update public.projects set deleted_at = clock_timestamp() where id = p_project_id;
        return jsonb_build_object('need', null, 'changed', true);
      else raise exception 'project_need refuses an unsupported action'
        using errcode = '22023', detail = 'invalid-request';
    end case;
  end if;
  return jsonb_build_object('need', public.need_intake_view(coalesce(p_project_id, v_need.project_id)), 'changed', v_changed);
end;
$$;
revoke execute on function public.project_need(uuid, uuid, text, uuid, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.project_need(uuid, uuid, text, uuid, jsonb) to service_role;

create function public.public_project_cards(p_account_id uuid)
returns table (
  project_id uuid, title text, description text, urgency text, organization_name text,
  state text, posted_at timestamptz, mine boolean
)
language sql stable security definer
set search_path = ''
as $$
  select p.id, p.name, coalesce(n.description, ''), n.urgency::text, o.name,
         case when n.project_id is null then 'open' else 'intake' end,
         coalesce(n.submitted_at, p.created_at),
         p_account_id is not null and exists (
           select 1 from public.org_memberships m where m.org_id = p.org_id and m.account_id = p_account_id
         )
    from public.projects p
    join public.organizations o on o.id = p.org_id
    left join public.need_intakes n on n.project_id = p.id
   where p.deleted_at is null and (n.project_id is null or n.stage <> 'draft')
   order by coalesce(n.submitted_at, p.created_at) desc, p.id;
$$;
revoke execute on function public.public_project_cards(uuid) from public, anon, authenticated, service_role;
grant execute on function public.public_project_cards(uuid) to service_role;

create function public.intake_home(p_account_id uuid, p_organization_id uuid)
returns jsonb
language plpgsql stable security definer
set search_path = ''
as $$
declare
  v_org_name text;
  v_email text;
  v_meta jsonb;
  v_name text;
begin
  select o.name into v_org_name
    from public.organizations o
    join public.org_memberships m on m.org_id = o.id and m.account_id = p_account_id
   where o.id = p_organization_id;
  if v_org_name is null then return null; end if;
  select email, raw_user_meta_data into v_email, v_meta from auth.users where id = p_account_id;
  select signer_name into v_name from public.acknowledgments
   where account_id = p_account_id order by acknowledged_at desc limit 1;
  v_name := coalesce(
    nullif(btrim(v_name), ''), nullif(btrim(v_meta->>'full_name'), ''), nullif(btrim(v_meta->>'name'), ''),
    split_part(coalesce(v_email, ''), '@', 1)
  );
  return jsonb_build_object(
    'viewer', jsonb_build_object('name', v_name, 'email', coalesce(v_email, ''), 'orgName', v_org_name),
    'draft', (
      select jsonb_build_object('projectId', p.id, 'title', p.name, 'description', coalesce(n.description, ''), 'urgency', n.urgency)
        from public.need_intakes n join public.projects p on p.id = n.project_id
       where n.org_id = p_organization_id and n.stage = 'draft' and p.deleted_at is null
    ),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object('id', p.id, 'title', p.name, 'description', coalesce(n.description, ''), 'urgency', n.urgency)
                       order by n.submitted_at, p.id)
        from public.need_intakes n join public.projects p on p.id = n.project_id
       where n.org_id = p_organization_id and n.stage <> 'draft' and p.deleted_at is null
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.intake_home(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.intake_home(uuid, uuid) to service_role;

notify pgrst, 'reload schema';
