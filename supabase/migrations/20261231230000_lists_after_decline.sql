create or replace function public.public_project_cards(p_account_id uuid)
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
     and not exists (select 1 from public.discovery_declines d where d.project_id = p.id)
   order by coalesce(n.submitted_at, p.created_at) desc, p.id;
$$;
revoke execute on function public.public_project_cards(uuid) from public, anon, authenticated, service_role;
grant execute on function public.public_project_cards(uuid) to service_role;

create or replace function public.intake_home(p_account_id uuid, p_organization_id uuid)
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
      select jsonb_agg(jsonb_build_object('id', p.id, 'title', p.name, 'description', coalesce(n.description, ''), 'urgency', n.urgency,
                         'decline', case when d.project_id is not null then
                           jsonb_build_object('declinedAt', d.declined_at, 'reason', d.reason, 'nextStep', d.reshaping)
                         end)
                       order by n.submitted_at, p.id)
        from public.need_intakes n join public.projects p on p.id = n.project_id
        left join public.discovery_declines d on d.project_id = p.id
       where n.org_id = p_organization_id and n.stage <> 'draft' and p.deleted_at is null
    ), '[]'::jsonb)
  );
end;
$$;
revoke execute on function public.intake_home(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.intake_home(uuid, uuid) to service_role;

notify pgrst, 'reload schema';
