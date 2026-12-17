drop function public.read_public_project(uuid);
create function public.read_public_project(p_project_id uuid)
returns table (
  project_id uuid, project_name text, organization_name text, need_stage text,
  assigned_volunteer_id uuid, volunteer_github_handle text, volunteer_name text,
  prd_state text, repo_url text, complexity_tier text, cause_labels text[]
)
language sql stable security definer
set search_path = ''
as $$
  select p.id, p.name, o.name, n.stage::text,
         p.assigned_volunteer_id, vp.github_handle,
         (select coalesce(nullif(btrim(i.identity_data->>'full_name'), ''), nullif(btrim(i.identity_data->>'name'), ''))
            from auth.identities i
           where i.user_id = p.assigned_volunteer_id and i.provider = 'github'
           order by i.created_at limit 1),
         r.state, r.repo_url,
         s.contract->'complexity'->>'tier', s.cause_labels
    from public.projects p
    join public.organizations o on o.id = p.org_id
    left join public.need_intakes n on n.project_id = p.id
    left join public.volunteer_profiles vp on vp.account_id = p.assigned_volunteer_id
    left join public.prd_records r on r.project_id = p.id
    left join public.discovery_scopes s on s.project_id = p.id and s.status = 'current'
   where p.id = p_project_id and p.deleted_at is null;
$$;
revoke execute on function public.read_public_project(uuid) from public, anon, authenticated, service_role;
grant execute on function public.read_public_project(uuid) to service_role;
