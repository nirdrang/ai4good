create or replace function public.viewer_may_read_project_files(p_project_id uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  select public.viewer_project_is_live(p_project_id) and (public.viewer_is_platform_admin() or exists (
    select 1 from public.projects p
     where p.id = p_project_id
       and (public.viewer_is_org_member(p.org_id)
            or (p.assigned_volunteer_id = (select auth.uid()) and public.viewer_is_volunteer()))
  )) and exists (
    select 1 from public.accounts a
     where a.id = (select auth.uid()) and a.lifecycle = 'active'
  );
$$;
revoke execute on function public.viewer_may_read_project_files(uuid) from public, anon, authenticated, service_role;
grant execute on function public.viewer_may_read_project_files(uuid) to authenticated;
