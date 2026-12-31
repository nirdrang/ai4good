create type public.build_stage as enum ('building', 'ngo_trial', 'online', 'complete');
create type public.stage_actor as enum ('volunteer', 'ngo', 'admin', 'system');

create table public.build_stage_rules (
  from_stage public.build_stage,
  to_stage public.build_stage not null,
  actor public.stage_actor not null,
  needs_note boolean not null,
  unique nulls not distinct (from_stage, to_stage, actor)
);

insert into public.build_stage_rules (from_stage, to_stage, actor, needs_note) values
  (null, 'building', 'system', false),
  ('building', 'ngo_trial', 'volunteer', false),
  ('building', 'ngo_trial', 'admin', false),
  ('ngo_trial', 'building', 'ngo', true),
  ('ngo_trial', 'building', 'volunteer', true),
  ('ngo_trial', 'building', 'admin', true),
  ('ngo_trial', 'online', 'volunteer', false),
  ('ngo_trial', 'online', 'ngo', false),
  ('ngo_trial', 'online', 'admin', false),
  ('online', 'complete', 'system', false);

create table public.build_stage_moves (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  from_stage public.build_stage,
  to_stage public.build_stage not null,
  actor public.stage_actor not null,
  actor_id uuid references public.accounts (id),
  note text,
  moved_at timestamptz not null default clock_timestamp(),
  check ((actor = 'system') = (actor_id is null))
);

create index build_stage_moves_by_project_idx on public.build_stage_moves (project_id, id);

create table public.requirement_done (
  project_id uuid not null,
  section_id uuid not null,
  done_at timestamptz not null default clock_timestamp(),
  primary key (project_id, section_id),
  foreign key (project_id, section_id) references public.prd_sections (project_id, id) on delete cascade
);

revoke all on table public.build_stage_rules, public.build_stage_moves, public.requirement_done
  from public, anon, authenticated, service_role;
revoke all on sequence public.build_stage_moves_id_seq from public, anon, authenticated;
alter table public.build_stage_rules enable row level security;
alter table public.build_stage_moves enable row level security;
alter table public.requirement_done enable row level security;

create function public.has_visible_text(p_text text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_text, '') ~ '[^[:space:][:cntrl:]\u00ad\u034f\u061c\u115f\u1160\u17b4\u17b5\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u206f\u2800\u3164\ufe00-\ufe0f\ufeff\uffa0]';
$$;
revoke execute on function public.has_visible_text(text) from public, anon, authenticated, service_role;

create function public.build_stage_of(p_project uuid)
returns public.build_stage
language sql
stable
security definer
set search_path = ''
as $$
  select m.to_stage from public.build_stage_moves m
   where m.project_id = p_project
   order by m.id desc
   limit 1;
$$;
revoke execute on function public.build_stage_of(uuid) from public, anon, authenticated, service_role;
grant execute on function public.build_stage_of(uuid) to service_role;

create function public.build_completion_ready(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((
    select coalesce(r.repo_url, '') ~ '^https://[A-Za-z0-9.-]+\.[A-Za-z]{2,}(/[^[:space:]]*)?$'
       and not exists (
         select 1 from public.prd_sections s
          where s.project_id = p_project and s.required
            and not exists (select 1 from public.requirement_done d
                             where d.project_id = s.project_id and d.section_id = s.id))
      from public.prd_records r where r.project_id = p_project
  ), false);
$$;
revoke execute on function public.build_completion_ready(uuid) from public, anon, authenticated, service_role;
grant execute on function public.build_completion_ready(uuid) to service_role;

create function public.move_build_stage(p_project uuid, p_to public.build_stage, p_account_id uuid, p_note text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_project public.projects%rowtype;
  v_from public.build_stage;
  v_kinds public.stage_actor[];
  v_rule public.build_stage_rules%rowtype;
  v_move public.build_stage_moves%rowtype;
begin
  select * into v_project from public.projects where id = p_project for update;
  if not found or v_project.deleted_at is not null then
    if p_account_id is not null then
      raise exception 'this caller may not move this project' using errcode = '42501', detail = 'not-your-move';
    end if;
    raise exception 'project % does not exist', p_project using errcode = 'P0002', detail = 'no-project';
  end if;
  v_from := public.build_stage_of(p_project);

  if p_account_id is null then
    v_kinds := array['system']::public.stage_actor[];
  else
    perform public.assert_account_active(p_account_id);
    select array_remove(array[
      case when v_project.assigned_volunteer_id = p_account_id and a.account_type = 'volunteer'
           then 'volunteer'::public.stage_actor end,
      case when exists (select 1 from public.org_memberships m
                         where m.org_id = v_project.org_id and m.account_id = p_account_id and m.role = 'admin')
           then 'ngo'::public.stage_actor end,
      case when a.account_type = 'platform_admin' then 'admin'::public.stage_actor end
    ], null)
      into v_kinds
      from public.accounts a
     where a.id = p_account_id and a.lifecycle = 'active';
    v_kinds := coalesce(v_kinds, array[]::public.stage_actor[]);
    if cardinality(v_kinds) = 0 then
      raise exception 'this caller may not move this project' using errcode = '42501', detail = 'not-your-move';
    end if;
  end if;

  if not exists (select 1 from public.build_stage_rules r
                  where r.from_stage is not distinct from v_from and r.to_stage = p_to) then
    raise exception 'a project cannot move from % to %', coalesce(v_from::text, 'no stage'), p_to
      using errcode = '55000', detail = 'not-a-move';
  end if;

  select r.* into v_rule from public.build_stage_rules r
   where r.from_stage is not distinct from v_from and r.to_stage = p_to and r.actor = any (v_kinds)
   order by array_position(array['volunteer', 'ngo', 'admin', 'system']::public.stage_actor[], r.actor)
   limit 1;
  if not found then
    raise exception 'this caller may not move the project from % to %', coalesce(v_from::text, 'no stage'), p_to
      using errcode = '42501', detail = 'not-your-move';
  end if;

  if v_rule.needs_note and not public.has_visible_text(p_note) then
    raise exception 'this move needs a note that says what the problem is' using errcode = '22023', detail = 'note-required';
  end if;

  if v_from is null and not exists (select 1 from public.prd_records r where r.project_id = p_project and r.state = 'closed') then
    raise exception 'building starts only when the PRD is closed' using errcode = '55000', detail = 'prd-not-closed';
  end if;
  if p_to = 'complete' and not public.build_completion_ready(p_project) then
    raise exception 'the project completes only when every required requirement is done and the repository is recorded'
      using errcode = '55000', detail = 'completion-gate';
  end if;

  insert into public.build_stage_moves (project_id, from_stage, to_stage, actor, actor_id, note)
  values (p_project, v_from, p_to, v_rule.actor, p_account_id, case when public.has_visible_text(p_note) then btrim(p_note, E' \t\r\n') end)
  returning * into v_move;

  perform public.settle_build_completion(p_project);

  return jsonb_build_object(
    'stage', public.build_stage_of(p_project),
    'from', v_move.from_stage,
    'actor', v_move.actor,
    'movedAt', v_move.moved_at
  );
end;
$$;
revoke execute on function public.move_build_stage(uuid, public.build_stage, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.move_build_stage(uuid, public.build_stage, uuid, text) to service_role;

create function public.settle_build_completion(p_project uuid)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform 1 from public.projects where id = p_project and deleted_at is null for update;
  if not found then
    return false;
  end if;
  if public.build_stage_of(p_project) is distinct from 'online' or not public.build_completion_ready(p_project) then
    return false;
  end if;
  perform public.move_build_stage(p_project, 'complete', null, null);
  return true;
end;
$$;
revoke execute on function public.settle_build_completion(uuid) from public, anon, authenticated, service_role;
grant execute on function public.settle_build_completion(uuid) to service_role;

create function public.mark_requirement_done(p_project uuid, p_section_key text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_section uuid;
begin
  select s.id into v_section from public.prd_sections s
   where s.project_id = p_project and s.stable_key = p_section_key;
  if v_section is null then
    raise exception 'project % has no PRD section %', p_project, p_section_key using errcode = '22023', detail = 'unknown-section';
  end if;
  insert into public.requirement_done (project_id, section_id) values (p_project, v_section)
  on conflict do nothing;
  return public.settle_build_completion(p_project);
end;
$$;
revoke execute on function public.mark_requirement_done(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.mark_requirement_done(uuid, text) to service_role;

create function public.build_stage_on_prd_close()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.projects p where p.id = new.project_id and p.deleted_at is null) then
    return null;
  end if;
  if new.state = 'closed' and old.state is distinct from 'closed'
     and not exists (select 1 from public.build_stage_moves m where m.project_id = new.project_id) then
    perform public.move_build_stage(new.project_id, 'building', null, null);
  end if;
  if new.repo_url is distinct from old.repo_url then
    perform public.settle_build_completion(new.project_id);
  end if;
  return null;
end;
$$;
revoke execute on function public.build_stage_on_prd_close() from public, anon, authenticated, service_role;

create trigger prd_records_build_stage
after update of state, repo_url on public.prd_records
for each row execute function public.build_stage_on_prd_close();

insert into public.build_stage_moves (project_id, from_stage, to_stage, actor, actor_id, moved_at)
select c.project_id, null, 'building', 'system', null, c.created_at
  from public.prd_closes c
  join public.projects p on p.id = c.project_id
 where not exists (select 1 from public.build_stage_moves m where m.project_id = c.project_id);

create or replace function public.coord_turn_context(p_project_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'volunteer_id', (select assigned_volunteer_id from public.projects where id = p_project_id),
    'push', (select jsonb_build_object('state', p.state) from public.coord_pushes p
              where p.project_id = p_project_id and p.state <> 'ended'),
    'messages', (select coalesce(jsonb_agg(jsonb_build_object('author', m.author, 'body', m.body) order by m.created_at, m.id), '[]'::jsonb)
                   from (select * from public.coord_messages where project_id = p_project_id
                          order by created_at desc, id desc limit 20) m),
    'asks', public.coord_asks_of(p_project_id),
    'answered', (select coalesce(jsonb_agg(jsonb_build_object('id', a.id, 'question', a.question, 'answer', a.answer)), '[]'::jsonb)
                   from public.open_asks a
                  where a.project_id = p_project_id and a.status = 'answered'
                    and a.answered_at > clock_timestamp() - interval '1 day'),
    'buildStage', public.build_stage_of(p_project_id)
  );
$$;
revoke execute on function public.coord_turn_context(uuid) from public;
grant execute on function public.coord_turn_context(uuid) to service_role;

create or replace function public.project_page(p_account_id uuid, p_project_id uuid)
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
    'briefPublished', exists (select 1 from public.discovery_publications b where b.project_id = p.id),
    'briefConfirmed', exists (
      select 1 from public.discovery_confirmations c
       where c.project_id = p.id
         and c.revision = (select max(r.revision) from public.brief_revisions r where r.project_id = p.id)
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
                      where rr.project_id = p.id and rr.state = 'closed'),
        'lastMoveAt', greatest(
          (select max(m.created_at) from public.prd_messages m where m.project_id = p.id),
          (select max(sv.created_at) from public.prd_section_versions sv where sv.project_id = p.id),
          (select max(pa.created_at) from public.prd_actions pa where pa.project_id = p.id)
        )
      )
      from public.prd_records r where r.project_id = p.id
    ),
    'buildLastMoveAt', (
      select max(c.changed_at) from public.work_state_changes c
       where c.project_id = p.id and c.item_key like 'board:%' and c.state in ('working', 'done')
         and exists (select 1 from public.work_state_changes f
                      where f.project_id = c.project_id and f.item_key = c.item_key and f.id < c.id)
    ),
    'buildStage', public.build_stage_of(p.id),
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

notify pgrst, 'reload schema';
