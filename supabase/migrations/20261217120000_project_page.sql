alter table public.projects add column volunteer_assigned_at timestamptz;

update public.projects p
   set volunteer_assigned_at = coalesce(
         (select max(m.created_at) from public.volunteer_matches m
           where m.project_id = p.id and m.volunteer_id = p.assigned_volunteer_id),
         now())
 where p.assigned_volunteer_id is not null;

create function public.project_volunteer_assigned_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' or new.assigned_volunteer_id is distinct from old.assigned_volunteer_id then
    new.volunteer_assigned_at := case when new.assigned_volunteer_id is null then null else clock_timestamp() end;
  end if;
  return new;
end;
$$;

create trigger projects_volunteer_assigned_at
  before insert or update of assigned_volunteer_id on public.projects
  for each row execute function public.project_volunteer_assigned_at();

alter table public.prd_questions add column posted_at timestamptz;

update public.prd_questions q
   set posted_at = m.created_at
  from public.prd_messages m
 where m.id = q.intro_message
   and q.audience = 'ngo'
   and q.status in ('posted', 'answering', 'complete', 'used');

create function public.prd_question_posted_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'posted' and (tg_op = 'INSERT' or old.status is distinct from 'posted') then
    new.posted_at := coalesce(new.posted_at, clock_timestamp());
  end if;
  return new;
end;
$$;

create trigger prd_questions_posted_at
  before insert or update of status on public.prd_questions
  for each row execute function public.prd_question_posted_at();

create function public.person_display_name(p_account_id uuid)
returns text
language sql stable security definer
set search_path = ''
as $$
  select coalesce(
    (select nullif(btrim(a.signer_name), '') from public.acknowledgments a
      where a.account_id = u.id order by a.acknowledged_at desc limit 1),
    nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
    nullif(btrim(u.raw_user_meta_data->>'name'), ''),
    split_part(coalesce(u.email, ''), '@', 1)
  )
  from auth.users u where u.id = p_account_id;
$$;

revoke execute on function public.person_display_name(uuid) from public, anon, authenticated, service_role;

create function public.project_page(p_account_id uuid, p_project_id uuid)
returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'asOf', now(),
    'organizationId', p.org_id,
    'organization', jsonb_build_object(
      'name', o.name, 'country', coalesce(o.country, ''), 'vetted', coalesce(v.vetted, false)
    ),
    'need', jsonb_build_object(
      'description', coalesce(n.description, ''), 'urgency', coalesce(n.urgency::text, ''), 'postedAt', n.submitted_at
    ),
    'volunteerAssignedAt', p.volunteer_assigned_at,
    'adminName', (
      select public.person_display_name(m.account_id) from public.org_memberships m
       where m.org_id = p.org_id and m.role = 'admin' order by m.created_at, m.account_id limit 1
    ),
    'caller', (
      select jsonb_build_object(
        'name', public.person_display_name(u.id),
        'email', coalesce(u.email, ''),
        'accountType', case when a.lifecycle = 'active' then a.account_type end,
        'isOrgAdmin', coalesce(a.lifecycle = 'active', false) and exists (
          select 1 from public.org_memberships m
           where m.org_id = p.org_id and m.account_id = u.id and m.role = 'admin'
        ),
        'isAssignedVolunteer', coalesce(a.lifecycle = 'active', false)
          and p.assigned_volunteer_id = u.id and a.account_type = 'volunteer',
        'adminOf', (
          select co.name from public.org_memberships m join public.organizations co on co.id = m.org_id
           where m.account_id = u.id and m.role = 'admin' order by m.created_at, m.org_id limit 1
        )
      )
      from auth.users u left join public.accounts a on a.id = u.id
      where u.id = p_account_id
    ),
    'prd', (
      select jsonb_build_object(
        'state', r.state,
        'topicsTotal', (select count(*) from public.prd_sections s where s.project_id = p.id and s.required),
        'topicsAgreed', (select count(*) from public.prd_sections s
                          where s.project_id = p.id and s.required and s.state = 'confirmed'),
        'waitingCount', (select count(*) from public.prd_questions q
                          where q.project_id = p.id and q.audience = 'ngo' and q.status in ('posted', 'answering')),
        'oldestAskedAt', (select min(q.posted_at) from public.prd_questions q
                           where q.project_id = p.id and q.audience = 'ngo' and q.status in ('posted', 'answering')),
        'closedAt', (select coalesce(c.created_at, rv.created_at)
                       from public.prd_records rr
                       left join public.prd_closes c on c.project_id = rr.project_id
                       left join public.prd_revisions rv on rv.project_id = rr.project_id and rv.revision = rr.closed_revision
                      where rr.project_id = p.id and rr.state = 'closed')
      )
      from public.prd_records r where r.project_id = p.id
    ),
    'requirements', (
      select coalesce(jsonb_agg(jsonb_build_object('title', s.title, 'required', s.required) order by s.ordinal), '[]'::jsonb)
        from public.prd_sections s
       where s.project_id = p.id
         and exists (select 1 from public.prd_records r where r.project_id = p.id and r.state = 'closed')
    ),
    'files', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', f.id, 'name', f.name, 'mediaType', f.media_type, 'sizeBytes', f.size_bytes,
               'addedAt', f.created_at,
               'description', coalesce((
                 select string_agg(btrim(fact->>'text'), ' ')
                   from jsonb_array_elements(case when jsonb_typeof(f.digest->'facts') = 'array'
                                                  then f.digest->'facts' else '[]'::jsonb end) fact
               ), '')
             ) order by f.created_at, f.id), '[]'::jsonb)
        from public.discovery_files f
       where f.project_id = p.id and f.removed_at is null
    )
  )
  from public.projects p
  join public.organizations o on o.id = p.org_id
  left join public.need_intakes n on n.project_id = p.id
  left join public.org_vetting v on v.org_id = p.org_id
  where p.id = p_project_id and p.deleted_at is null;
$$;

revoke execute on function public.project_page(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.project_page(uuid, uuid) to service_role;
