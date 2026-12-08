alter table public.projects add column deleted_at timestamptz;

alter policy projects_select_org_member on public.projects
  using (public.viewer_is_org_member(org_id) and deleted_at is null);
alter policy projects_select_assigned_volunteer on public.projects
  using (assigned_volunteer_id = (select auth.uid()) and (select public.viewer_is_volunteer()) and deleted_at is null);
alter policy projects_select_platform_admin on public.projects
  using ((select public.viewer_is_platform_admin()) and deleted_at is null);

create unique index need_intakes_one_draft_per_org on public.need_intakes (org_id) where stage = 'draft';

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
    v_title := btrim(p_payload->>'title', E' \t\r\n\f' || chr(160));
    if jsonb_typeof(p_payload->'title') is distinct from 'string' or v_title is null or v_title = '' then
      raise exception 'project_need requires a non-empty title'
        using errcode = '22023', detail = 'invalid-name';
    end if;
    if (p_payload ? 'description' and jsonb_typeof(p_payload->'description') not in ('string', 'null'))
       or (p_payload ? 'urgency' and jsonb_typeof(p_payload->'urgency') not in ('string', 'null')) then
      raise exception 'project_need requires text intake fields'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    v_description := case when btrim(p_payload->>'description', E' \t\r\n\f' || chr(160)) <> '' then p_payload->>'description' else null end;
    v_urgency := p_payload->>'urgency';
    if v_urgency is not null and v_urgency not in ('urgent', 'soon', 'flexible') then
      raise exception 'project_need refuses an unknown urgency'
        using errcode = '22023', detail = 'invalid-request';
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
    case p_action
      when 'save' then v_changed := public.need_intake_save(v_need, p_payload);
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
