create table public.screen_flows (
  project_id uuid primary key references public.prd_records (project_id) on delete cascade,
  state text not null default 'drafting' check (state in ('drafting', 'credit', 'failed', 'ready')),
  attempt integer not null default 0 check (attempt >= 0),
  tries integer not null default 0 check (tries >= 0),
  lease_until timestamptz,
  work_id uuid references public.screen_work (id),
  requirements jsonb not null default '[]'::jsonb check (jsonb_typeof(requirements) = 'array'),
  data_source text,
  start_key text,
  uncovered jsonb not null default '[]'::jsonb check (jsonb_typeof(uncovered) = 'array'),
  no_screens_at timestamptz,
  no_screens_by uuid references public.accounts (id) on delete set null,
  commit_revision uuid,
  commit_token uuid,
  commit_lease_until timestamptz,
  created_at timestamptz not null default clock_timestamp()
);

create table public.screens (
  id uuid primary key,
  project_id uuid not null references public.screen_flows (project_id) on delete cascade,
  ordinal integer not null check (ordinal >= 1),
  key text not null check (key ~ '^[a-z][a-z0-9-]*$' and key not in ('kit', 'data', 'flow')),
  title text not null check (title = btrim(title) and length(title) between 1 and 80),
  requirement text not null,
  brief text not null,
  criteria text[] not null,
  opens text[] not null default '{}',
  origin text not null check (origin in ('plan', 'volunteer')),
  state text not null default 'drafting' check (state in ('drafting', 'credit', 'failed', 'ready')),
  attempt integer not null default 0 check (attempt >= 0),
  tries integer not null default 0 check (tries >= 0),
  lease_until timestamptz,
  work_id uuid references public.screen_work (id),
  removed_at timestamptz,
  created_at timestamptz not null default clock_timestamp(),
  unique (project_id, ordinal),
  unique (project_id, key)
);

create unique index screens_title_idx on public.screens (project_id, lower(title)) where removed_at is null;

create table public.screen_revisions (
  id uuid primary key default gen_random_uuid(),
  screen_id uuid not null references public.screens (id) on delete cascade,
  number integer not null check (number >= 1),
  source text not null check (length(btrim(source)) > 0),
  links text[] not null,
  maker text not null,
  work_id uuid references public.screen_work (id),
  written_sha text check (written_sha ~ '^[0-9a-f]{40}$'),
  commit_sha text check (commit_sha ~ '^[0-9a-f]{40}$'),
  created_at timestamptz not null default clock_timestamp(),
  unique (screen_id, number)
);

create trigger screen_revisions_immutable
  before update of id, screen_id, number, source, links, maker, work_id, created_at or delete on public.screen_revisions
  for each row execute function public.prd_row_immutable();

create table public.screen_criteria_skips (
  project_id uuid not null references public.screen_flows (project_id) on delete cascade,
  criterion text not null,
  actor_id uuid references public.accounts (id) on delete set null,
  created_at timestamptz not null default clock_timestamp(),
  primary key (project_id, criterion)
);

create view public.screen_units with (security_invoker = true) as
  select project_id, null::uuid as screen_id, 0 as ordinal, false as removed,
         state, attempt, tries, lease_until, work_id
    from public.screen_flows
  union all
  select project_id, id, ordinal, removed_at is not null,
         state, attempt, tries, lease_until, work_id
    from public.screens;

revoke all on table public.screen_flows, public.screens, public.screen_revisions,
  public.screen_criteria_skips, public.screen_units
  from public, anon, authenticated, service_role;

alter table public.screen_flows enable row level security;
alter table public.screens enable row level security;
alter table public.screen_revisions enable row level security;
alter table public.screen_criteria_skips enable row level security;

create function public.screen_prd(p_project uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object('key', s.stable_key, 'title', s.title, 'document', v.document) order by s.ordinal
  ), '[]'::jsonb)
    from public.prd_records r
    join public.prd_revisions rev on rev.project_id = r.project_id and rev.revision = r.closed_revision
    join public.prd_sections s on s.project_id = r.project_id
    join public.prd_section_versions v
      on v.id = (rev.manifest->>s.stable_key)::uuid
     and v.variant = 'readable'
   where r.project_id = p_project;
$$;

create function public.screen_scope(p_project uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(
    jsonb_build_object('id', 'S' || s.n, 'story', s.value->>'story', 'criteria', (
      select coalesce(jsonb_agg(
        jsonb_build_object('id', 'S' || s.n || '.' || c.n, 'text', c.value) order by c.n
      ), '[]'::jsonb)
        from jsonb_array_elements_text(s.value->'acceptanceCriteria') with ordinality c(value, n)
    )) order by s.n
  ), '[]'::jsonb)
    from jsonb_array_elements(public.screen_prd(p_project)) section
   cross join jsonb_array_elements(section->'document'->'technicalScope'->'userStories')
     with ordinality s(value, n)
   where section->>'key' = 'technical-scope';
$$;

create function public.screen_criteria(p_project uuid)
returns table (ordinal bigint, story text, id text, body text)
language sql
stable
security definer
set search_path = ''
as $$
  select row_number() over (order by s.n, c.n), s.value->>'id', c.value->>'id', c.value->>'text'
    from jsonb_array_elements(public.screen_scope(p_project)) with ordinality s(value, n)
   cross join jsonb_array_elements(s.value->'criteria') with ordinality c(value, n);
$$;

create function public.screen_criteria_named(p_project uuid, p_ids text[])
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'text', body) order by ordinal), '[]'::jsonb)
    from public.screen_criteria(p_project)
   where id = any (p_ids);
$$;

create function public.screen_suggested_title(p_project uuid, p_criterion text)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select btrim(left(btrim(coalesce(
    (
      select btrim(u->>'title')
        from public.screen_flows f
       cross join jsonb_array_elements(f.uncovered) u
       where f.project_id = p_project and u->>'criterion' = p_criterion and u->>'title' ~ '[[:alnum:]]'
       limit 1
    ),
    (select body from public.screen_criteria(p_project) where id = p_criterion)
  )), 80));
$$;

create function public.screen_flow_locked(p_project uuid)
returns public.screen_flows
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_flow public.screen_flows%rowtype;
begin
  perform 1 from public.prd_records where project_id = p_project for update;
  select f.* into v_flow
    from public.screen_flows f
    join public.projects p on p.id = f.project_id
   where f.project_id = p_project
     and p.deleted_at is null
     for update of f;
  return v_flow;
end;
$$;

create function public.screen_changed(p_project uuid)
returns void
language sql
volatile
security definer
set search_path = ''
as $$
  update public.prd_records set snapshot_sequence = snapshot_sequence + 1 where project_id = p_project;
$$;

create function public.screen_unit_write(p_unit public.screen_units)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if p_unit.screen_id is null then
    update public.screen_flows
       set state = p_unit.state, attempt = p_unit.attempt, tries = p_unit.tries,
           lease_until = p_unit.lease_until, work_id = p_unit.work_id
     where project_id = p_unit.project_id;
  else
    update public.screens
       set state = p_unit.state, attempt = p_unit.attempt, tries = p_unit.tries,
           lease_until = p_unit.lease_until, work_id = p_unit.work_id
     where id = p_unit.screen_id;
  end if;
end;
$$;

create function public.screen_reap(p_project uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_unit public.screen_units%rowtype;
  v_failed boolean := false;
begin
  perform public.screen_flow_locked(p_project);
  for v_unit in
    select * from public.screen_units where project_id = p_project and lease_until <= clock_timestamp()
  loop
    perform public.screen_work_end(v_unit.work_id);
    v_unit.lease_until := null;
    v_unit.tries := v_unit.tries + 1;
    if v_unit.tries >= 3 then
      v_unit.state := 'failed';
      v_failed := true;
    end if;
    perform public.screen_unit_write(v_unit);
  end loop;
  if v_failed then
    perform public.screen_changed(p_project);
  end if;
end;
$$;

create function public.screen_unit_finish(p_project uuid, p_screen uuid, p_attempt integer, p_state text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_unit public.screen_units%rowtype;
begin
  perform public.screen_flow_locked(p_project);
  select * into v_unit
    from public.screen_units
   where project_id = p_project
     and screen_id is not distinct from p_screen
     and state = 'drafting'
     and attempt = p_attempt
     and work_id is not null
     and (lease_until is not null or p_state = 'ready');
  if not found then
    return false;
  end if;
  perform public.screen_work_end(v_unit.work_id);
  v_unit.state := p_state;
  v_unit.lease_until := null;
  perform public.screen_unit_write(v_unit);
  perform public.screen_changed(p_project);
  return true;
end;
$$;

create function public.screen_funded(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.project_fuel_available_micros(p_project) - public.project_credit_held_micros(p_project)
    >= public.prd_micros(public.prd_money_value('turn-reservation-usd'));
$$;

create function public.screen_has_work(p_project uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.screen_units
     where project_id = p_project
       and not removed
       and (lease_until is null or lease_until <= clock_timestamp())
       and (state = 'drafting' or (state = 'credit' and public.screen_funded(p_project)))
  ) or exists (
    select 1
      from public.screen_flows f
      join public.screens s on s.project_id = f.project_id and s.removed_at is null
      join public.screen_revisions r on r.screen_id = s.id and r.commit_sha is null
     where f.project_id = p_project
       and (f.commit_lease_until is null or f.commit_lease_until <= clock_timestamp())
  );
$$;

create function public.screen_kick(p_project uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_url text;
  v_key text;
begin
  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'screen_draft_url';
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'coordinator_service_key';
  if v_url is null or v_key is null then return; end if;
  perform net.http_post(
    url := v_url,
    body := jsonb_build_object('projectId', p_project),
    headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || v_key, 'apikey', v_key)
  );
end;
$$;

create function public.screen_sweep()
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_project uuid;
begin
  for v_project in
    select distinct project_id from public.screen_units where lease_until <= clock_timestamp() order by project_id
  loop
    perform public.screen_reap(v_project);
  end loop;
  perform public.screen_kick(f.project_id)
     from public.screen_flows f
     join public.projects p on p.id = f.project_id and p.deleted_at is null
    where public.screen_has_work(f.project_id);
end;
$$;

create function public.screen_flow_start()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.screen_flows (project_id) values (new.project_id) on conflict do nothing;
  begin
    perform public.screen_kick(new.project_id);
  exception when others then
    raise warning 'screen_kick of %: %', new.project_id, sqlerrm;
  end;
  return null;
end;
$$;

create trigger prd_records_start_screens
  after update on public.prd_records
  for each row
  when (old.closed_revision is null and new.closed_revision is not null)
  execute function public.screen_flow_start();

insert into public.screen_flows (project_id)
select r.project_id
  from public.prd_records r
  join public.projects p on p.id = r.project_id
 where r.closed_revision is not null
   and p.deleted_at is null;

create function public.screen_claim(p_project uuid, p_model text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_flow public.screen_flows%rowtype;
  v_unit public.screen_units%rowtype;
  v_waited boolean;
  v_claim jsonb;
begin
  perform public.screen_reap(p_project);
  v_flow := public.screen_flow_locked(p_project);
  if v_flow.project_id is null
    or (select count(*) from public.screen_units where project_id = p_project and lease_until is not null) >= 3 then
    return null;
  end if;
  select * into v_unit
    from public.screen_units
   where project_id = p_project and not removed and state in ('drafting', 'credit') and lease_until is null
   order by ordinal
   limit 1;
  if not found then
    return null;
  end if;
  if not public.screen_funded(p_project) then
    if not exists (select 1 from public.screen_units where project_id = p_project and lease_until is not null) then
      for v_unit in
        select * from public.screen_units where project_id = p_project and not removed and state = 'drafting'
      loop
        v_unit.state := 'credit';
        perform public.screen_unit_write(v_unit);
      end loop;
      if found then
        perform public.screen_changed(p_project);
      end if;
    end if;
    return null;
  end if;

  v_waited := v_unit.state = 'credit';
  v_unit.state := 'drafting';
  v_unit.attempt := v_unit.attempt + 1;
  v_unit.lease_until := clock_timestamp() + interval '180 seconds';
  v_unit.work_id := public.screen_work_start(
    p_project,
    'first-draft',
    case when v_unit.screen_id is null then 'plan:' else 'draw:' || v_unit.screen_id || ':' end || v_unit.attempt,
    p_model
  )->>'workId';
  perform public.screen_unit_write(v_unit);
  if v_waited then
    perform public.screen_changed(p_project);
  end if;

  v_claim := jsonb_build_object(
    'attempt', v_unit.attempt, 'workId', v_unit.work_id, 'scope', public.screen_scope(p_project)
  );
  if v_unit.screen_id is null then
    return v_claim || jsonb_build_object('unit', 'plan', 'prd', public.screen_prd(p_project));
  end if;
  return v_claim || jsonb_build_object(
    'unit', 'draw',
    'screen', (
      select jsonb_build_object(
        'id', id, 'key', key, 'title', title, 'requirement', requirement, 'brief', brief, 'criteria', criteria,
        'opens', array(
          select o.key from public.screens o
           where o.project_id = p_project and o.removed_at is null and o.key = any (s.opens)
           order by o.ordinal
        )
      )
        from public.screens s
       where id = v_unit.screen_id
    ),
    'screens', (
      select jsonb_agg(jsonb_build_object('key', key, 'title', title, 'brief', brief) order by ordinal)
        from public.screens
       where project_id = p_project and removed_at is null
    ),
    'requirements', v_flow.requirements,
    'dataSource', v_flow.data_source
  );
end;
$$;

create function public.screen_key_free(p_project uuid, p_key text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(p_key ~ '^[a-z][a-z0-9-]*$', false)
    and p_key not in ('kit', 'data', 'flow')
    and not exists (select 1 from public.screens where project_id = p_project and key = p_key);
$$;

create function public.screen_key_for(p_project uuid, p_title text)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_base text := btrim(lower(regexp_replace(p_title, '[^a-zA-Z0-9]+', '-', 'g')), '-');
  v_key text;
  v_suffix integer := 1;
begin
  if v_base !~ '^[a-z]' then
    v_base := btrim('screen-' || v_base, '-');
  end if;
  v_key := v_base;
  while not public.screen_key_free(p_project, v_key) loop
    v_suffix := v_suffix + 1;
    v_key := v_base || '-' || v_suffix;
  end loop;
  return v_key;
end;
$$;

create function public.screen_refuse_taken(p_project uuid, p_title text)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if exists (
    select 1 from public.screens
     where project_id = p_project and removed_at is null and lower(title) = lower(p_title)
  ) then
    raise exception 'a screen in the list has that name' using errcode = '22023', detail = 'name-taken';
  end if;
end;
$$;

create function public.screen_add(
  p_project uuid,
  p_id uuid,
  p_key text,
  p_title text,
  p_requirement text,
  p_brief text,
  p_criteria text[],
  p_origin text
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_title text := btrim(coalesce(p_title, ''));
begin
  if v_title !~ '[[:alnum:]]' then
    raise exception 'a screen name has a letter or a digit' using errcode = '22023', detail = 'name-missing';
  end if;
  if length(v_title) > 80 then
    raise exception 'a screen name has at most 80 characters' using errcode = '22023', detail = 'name-long';
  end if;
  perform public.screen_refuse_taken(p_project, v_title);
  if not exists (
    select 1
      from public.screen_flows f
     cross join jsonb_array_elements(f.requirements) r
     where f.project_id = p_project and r->>'name' = p_requirement
  ) then
    raise exception 'the plan does not list that requirement' using errcode = '22023', detail = 'requirement-unknown';
  end if;
  insert into public.screens (id, project_id, ordinal, key, title, requirement, brief, criteria, origin)
  select p_id, p_project, coalesce(max(ordinal), 0) + 1, coalesce(p_key, public.screen_key_for(p_project, v_title)),
         v_title, p_requirement, p_brief, p_criteria, p_origin
    from public.screens
   where project_id = p_project;
end;
$$;

create function public.screen_plan_save(p_project uuid, p_attempt integer, p_plan jsonb)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_screen jsonb;
begin
  if not public.screen_unit_finish(p_project, null, p_attempt, 'ready') then
    return false;
  end if;
  if jsonb_typeof(p_plan->'requirements') is distinct from 'array'
    or jsonb_typeof(p_plan->'screens') is distinct from 'array'
    or jsonb_typeof(p_plan->'uncovered') is distinct from 'array'
    or p_plan->>'dataSource' is null then
    raise exception 'a plan names its requirements, screens, uncovered criteria and sample data'
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if jsonb_array_length(p_plan->'requirements') = 0 then
    raise exception 'a plan lists at least one requirement, also when there are no stories'
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if exists (
    select 1 from jsonb_array_elements(p_plan->'requirements') r
     group by btrim(coalesce(r->>'name', ''))
    having count(*) > 1 or btrim(coalesce(r->>'name', '')) = ''
  ) then
    raise exception 'a plan lists requirements with different names'
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if exists (
    select 1
      from jsonb_array_elements(public.screen_scope(p_project)) story
     where not exists (
       select 1 from jsonb_array_elements(p_plan->'requirements') r where r->'stories' ? (story->>'id')
     )
  ) then
    raise exception 'each story belongs to a requirement of the plan'
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if exists (
    select jsonb_array_elements_text(s->'criteria') from jsonb_array_elements(p_plan->'screens') s
    union
    select u->>'criterion' from jsonb_array_elements(p_plan->'uncovered') u
    except
    select id from public.screen_criteria(p_project)
  ) then
    raise exception 'a plan names a criterion that the scope does not have'
      using errcode = '22023', detail = 'criterion-unknown';
  end if;
  update public.screen_flows
     set requirements = p_plan->'requirements',
         data_source = p_plan->>'dataSource',
         start_key = p_plan->>'startKey',
         uncovered = p_plan->'uncovered'
   where project_id = p_project;
  for v_screen in select value from jsonb_array_elements(p_plan->'screens') loop
    if not public.screen_key_free(p_project, v_screen->>'key') then
      raise exception 'a screen of the plan has a key that is wrong or taken'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    perform public.screen_add(
      p_project, gen_random_uuid(), v_screen->>'key', v_screen->>'title', v_screen->>'requirement',
      coalesce(v_screen->>'brief', ''), array(select jsonb_array_elements_text(v_screen->'criteria')), 'plan'
    );
    update public.screens
       set opens = array(select jsonb_array_elements_text(v_screen->'opens'))
     where project_id = p_project and key = v_screen->>'key';
  end loop;
  return true;
end;
$$;

create function public.screen_draw_save(p_screen uuid, p_attempt integer, p_source text, p_links text[])
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if not public.screen_unit_finish(
    (select project_id from public.screens where id = p_screen), p_screen, p_attempt, 'ready'
  ) then
    return false;
  end if;
  insert into public.screen_revisions (screen_id, number, source, links, maker, work_id)
  select id, 1, p_source, p_links, 'ai', work_id from public.screens where id = p_screen;
  return true;
end;
$$;

create function public.screen_unit_fail(p_project uuid, p_screen uuid, p_attempt integer)
returns boolean
language sql
volatile
security definer
set search_path = ''
as $$
  select public.screen_unit_finish(p_project, p_screen, p_attempt, 'failed');
$$;

create function public.screen_unit_call(p_project uuid, p_screen uuid, p_attempt integer, p_event_id text)
returns text
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_flow public.screen_flows%rowtype;
  v_unit public.screen_units%rowtype;
begin
  v_flow := public.screen_flow_locked(p_project);
  select * into v_unit
    from public.screen_units
   where project_id = p_project
     and screen_id is not distinct from p_screen
     and attempt = p_attempt
     and lease_until is not null;
  if not found then
    return 'stop';
  end if;
  if v_unit.removed or v_flow.project_id is null then
    perform public.screen_unit_finish(p_project, p_screen, p_attempt, 'drafting');
    return 'stop';
  end if;
  if public.screen_work_call(v_unit.work_id, p_event_id) then
    return 'go';
  end if;
  if public.project_fuel_available_micros(p_project) <= 0 then
    perform public.screen_unit_finish(p_project, p_screen, p_attempt, 'credit');
    return 'credit';
  end if;
  return 'spent';
end;
$$;

create function public.screen_commit_claim(p_project uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_flow public.screen_flows%rowtype;
  v_revision public.screen_revisions%rowtype;
  v_token uuid := gen_random_uuid();
begin
  v_flow := public.screen_flow_locked(p_project);
  if v_flow.project_id is null or v_flow.commit_lease_until > clock_timestamp() then
    return null;
  end if;
  select r.* into v_revision
    from public.screen_revisions r
    join public.screens s on s.id = r.screen_id
   where s.project_id = p_project and s.removed_at is null and r.commit_sha is null
   order by r.created_at, r.id
   limit 1;
  if not found then
    return null;
  end if;
  update public.screen_flows
     set commit_revision = v_revision.id,
         commit_token = v_token,
         commit_lease_until = clock_timestamp() + interval '600 seconds'
   where project_id = p_project;
  return (
    with listed as (
      select s.*
        from public.screens s
       where s.project_id = p_project
         and s.removed_at is null
         and exists (
           select 1 from public.screen_revisions r
            where r.screen_id = s.id and (r.commit_sha is not null or r.id = v_revision.id)
         )
    )
    select jsonb_build_object(
      'token', v_token,
      'revisionId', v_revision.id,
      'number', v_revision.number,
      'repo', (select repo_name from public.prd_records where project_id = p_project),
      'key', s.key,
      'title', s.title,
      'source', v_revision.source,
      'dataSource', v_flow.data_source,
      'writtenSha', v_revision.written_sha,
      'flow', jsonb_build_object(
        'start', (select key from listed order by key is distinct from v_flow.start_key, ordinal limit 1),
        'screens', (
          select jsonb_agg(jsonb_build_object('id', key, 'title', title, 'covers', criteria) order by ordinal)
            from listed
        )
      )
    )
      from public.screens s
     where s.id = v_revision.screen_id
  );
end;
$$;

create function public.screen_commit_locked(p_revision uuid, p_token uuid)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_project uuid;
begin
  select s.project_id into v_project
    from public.screen_revisions r
    join public.screens s on s.id = r.screen_id
   where r.id = p_revision;
  perform public.screen_flow_locked(v_project);
  return (
    select project_id from public.screen_flows
     where project_id = v_project and commit_revision = p_revision and commit_token = p_token
  );
end;
$$;

create function public.screen_commit_written(p_revision uuid, p_token uuid, p_sha text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  if public.screen_commit_locked(p_revision, p_token) is null then
    return false;
  end if;
  update public.screen_revisions set written_sha = p_sha where id = p_revision and commit_sha is null;
  return found;
end;
$$;

create function public.screen_commit_landed(p_revision uuid, p_token uuid, p_sha text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_project uuid := public.screen_commit_locked(p_revision, p_token);
begin
  if v_project is null then
    return false;
  end if;
  update public.screen_revisions set commit_sha = p_sha where id = p_revision and commit_sha is null;
  if found then
    update public.screen_flows set commit_lease_until = null where project_id = v_project;
    perform public.screen_changed(v_project);
  end if;
  return exists (select 1 from public.screen_revisions where id = p_revision and commit_sha = p_sha);
end;
$$;

create function public.screen_reader(p_actor uuid, p_project uuid)
returns text
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_role text;
begin
  v_role := public.prd_role(p_project, p_actor);
  if v_role is null then
    raise exception 'this account has no role on the PRD' using errcode = '42501', detail = 'forbidden';
  end if;
  return v_role;
end;
$$;

create function public.screen_coverage(p_project uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with listed as (
    select id, ordinal, criteria from public.screens where project_id = p_project and removed_at is null
  ), missing as (
    select c.*, k.criterion is not null as skipped
      from public.screen_criteria(p_project) c
      left join public.screen_criteria_skips k on k.project_id = p_project and k.criterion = c.id
     where not exists (select 1 from listed where c.id = any (criteria))
  )
  select jsonb_build_object(
    'criteria', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', m.id,
        'text', m.body,
        'removedScreenId', (
          select s.id from public.screens s
           where s.project_id = p_project and s.removed_at is not null and m.id = any (s.criteria)
           order by s.removed_at desc
           limit 1
        ),
        'suggestedTitle', public.screen_suggested_title(p_project, m.id)
      ) order by m.ordinal), '[]'::jsonb)
        from missing m
       where not m.skipped
    ),
    'skipped', (
      select coalesce(jsonb_agg(jsonb_build_object('id', id, 'text', body) order by ordinal), '[]'::jsonb)
        from missing
       where skipped
    ),
    'screensWithoutCriterion', (
      select coalesce(jsonb_agg(id order by ordinal), '[]'::jsonb) from listed where criteria = '{}'
    )
  )
   where not exists (
     select 1 from public.screen_units where project_id = p_project and not removed and state <> 'ready'
   );
$$;

create function public.screens_read(p_actor uuid, p_project uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_dev boolean;
  v_sequence bigint;
  v_flow public.screen_flows%rowtype;
  v_read jsonb;
begin
  perform public.assert_account_active(p_actor);
  v_dev := public.screen_reader(p_actor, p_project) = 'dev';
  select snapshot_sequence into v_sequence from public.prd_records where project_id = p_project;
  select * into v_flow from public.screen_flows where project_id = p_project;
  v_read := jsonb_build_object(
    'role', case when v_dev then 'dev' else 'ngo' end,
    'sequence', v_sequence,
    'plan', case when v_flow.project_id is not null then jsonb_build_object('state', v_flow.state) end,
    'screens', (
      select coalesce(jsonb_agg(
        jsonb_build_object(
          'id', s.id, 'key', s.key, 'title', s.title, 'state', s.state,
          'revisions', (
            select coalesce(jsonb_agg(
              jsonb_build_object('number', r.number, 'createdAt', r.created_at)
              || case when v_dev then jsonb_build_object('maker', r.maker, 'commitSha', r.commit_sha) else '{}' end
              order by r.number
            ), '[]'::jsonb)
              from public.screen_revisions r
             where r.screen_id = s.id
          )
        )
        || case when v_dev then jsonb_build_object(
          'requirement', s.requirement,
          'criteria', public.screen_criteria_named(p_project, s.criteria),
          'origin', s.origin
        ) else '{}' end
        order by s.ordinal
      ), '[]'::jsonb)
        from public.screens s
       where s.project_id = p_project and s.removed_at is null
    ),
    'noScreensConfirmed', v_flow.no_screens_at is not null
  );
  if not v_dev then
    return v_read;
  end if;
  return v_read || jsonb_build_object(
    'requirements', coalesce(v_flow.requirements, '[]'::jsonb),
    'removed', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', s.id, 'title', s.title, 'criteria', public.screen_criteria_named(p_project, s.criteria),
        'linkedFrom', (
          select coalesce(jsonb_agg(l.id order by l.ordinal), '[]'::jsonb)
            from public.screens l
           cross join lateral (
             select links from public.screen_revisions where screen_id = l.id order by number desc limit 1
           ) latest
           where l.project_id = p_project and l.removed_at is null and s.key = any (latest.links)
        )
      ) order by s.ordinal), '[]'::jsonb)
        from public.screens s
       where s.project_id = p_project and s.removed_at is not null
    ),
    'coverage', case when v_flow.project_id is not null then public.screen_coverage(p_project) end
  );
end;
$$;

create function public.screen_preview(p_actor uuid, p_project uuid, p_screen uuid, p_number integer)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_preview jsonb;
begin
  perform public.assert_account_active(p_actor);
  perform public.screen_reader(p_actor, p_project);
  with shown as (
    select s.id, s.ordinal, s.key, s.title, s.removed_at, r.source
      from public.screens s
      left join lateral (
        select source from public.screen_revisions
         where screen_id = s.id
           and s.removed_at is null
           and (s.id <> p_screen or p_number is null or number = p_number)
         order by number desc
         limit 1
      ) r on true
     where s.project_id = p_project
  )
  select jsonb_build_object(
    'start', asked.key,
    'screens', (
      select jsonb_agg(jsonb_build_object('key', key, 'title', title, 'source', source) order by ordinal)
        from shown
       where source is not null
    ),
    'missing', (
      select coalesce(
        jsonb_object_agg(key, case when removed_at is null then 'drafting' else 'removed' end), '{}'::jsonb
      )
        from shown
       where source is null
    ),
    'dataSource', (select data_source from public.screen_flows where project_id = p_project)
  )
    into v_preview
    from shown asked
   where asked.id = p_screen and asked.source is not null;
  if v_preview is null then
    raise exception 'that screen has no drawing to show' using errcode = '22023', detail = 'not-ready';
  end if;
  return v_preview;
end;
$$;

create function public.screens_act(p_actor uuid, p_project uuid, p_action jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_kind text := p_action->>'kind';
  v_criterion text := p_action->>'criterion';
  v_flow public.screen_flows%rowtype;
  v_screen public.screens%rowtype;
  v_unit public.screen_units%rowtype;
  v_title text;
  v_changed boolean := false;
begin
  perform public.assert_account_active(p_actor);
  if public.prd_role(p_project, p_actor) is distinct from 'dev' then
    raise exception 'only the assigned volunteer changes the screens' using errcode = '42501', detail = 'forbidden';
  end if;
  v_flow := public.screen_flow_locked(p_project);
  if v_flow.project_id is null then
    raise exception 'the project has no closed PRD' using errcode = '22023', detail = 'invalid-request';
  end if;
  if (v_kind in ('add', 'cover') and v_flow.state <> 'ready')
    or (v_kind = 'confirm-none' and v_flow.state not in ('ready', 'failed')) then
    raise exception 'the screens are not planned yet' using errcode = '22023', detail = 'not-ready';
  end if;
  if v_kind in ('cover', 'skip', 'unskip')
    and not exists (select 1 from public.screen_criteria(p_project) where id = v_criterion) then
    raise exception 'the scope does not have that criterion' using errcode = '22023', detail = 'criterion-unknown';
  end if;
  select * into v_screen
    from public.screens
   where id = (p_action->>case when v_kind in ('add', 'cover') then 'id' else 'screen' end)::uuid;
  if v_screen.project_id <> p_project
    or (v_kind in ('add', 'cover') and p_action->>'id' is null)
    or (v_kind in ('remove', 'restore') and v_screen.id is null) then
    raise exception 'that screen is not in the project' using errcode = '22023', detail = 'invalid-request';
  end if;

  case v_kind
    when 'add' then
      if v_screen.id is null then
        perform public.screen_add(
          p_project, (p_action->>'id')::uuid, null, p_action->>'title', p_action->>'requirement', '', '{}', 'volunteer'
        );
        v_changed := true;
      end if;
    when 'cover' then
      if v_screen.id is null and not exists (
        select 1 from public.screens
         where project_id = p_project and removed_at is null and v_criterion = any (criteria)
      ) then
        v_title := public.screen_suggested_title(p_project, v_criterion);
        update public.screens
           set criteria = criteria || v_criterion
         where project_id = p_project and removed_at is null and lower(title) = lower(v_title);
        if not found then
          perform public.screen_add(
            p_project, (p_action->>'id')::uuid, null, v_title,
            (
              select r->>'name'
                from jsonb_array_elements(v_flow.requirements) r
                join public.screen_criteria(p_project) c on r->'stories' ? c.story
               where c.id = v_criterion
               limit 1
            ),
            '', array[v_criterion], 'volunteer'
          );
        end if;
        delete from public.screen_criteria_skips where project_id = p_project and criterion = v_criterion;
        v_changed := true;
      end if;
    when 'remove' then
      if v_screen.removed_at is null then
        update public.screens set removed_at = clock_timestamp() where id = v_screen.id;
        delete from public.screen_criteria_skips
         where project_id = p_project and criterion = any (v_screen.criteria);
        v_changed := true;
      end if;
    when 'restore' then
      if v_screen.removed_at is not null then
        perform public.screen_refuse_taken(p_project, v_screen.title);
        update public.screens set removed_at = null where id = v_screen.id;
        v_changed := true;
      end if;
    when 'retry' then
      select * into v_unit
        from public.screen_units
       where project_id = p_project
         and screen_id is not distinct from (p_action->>'screen')::uuid;
      if not found then
        raise exception 'that screen is not in the project' using errcode = '22023', detail = 'invalid-request';
      end if;
      if v_unit.state = 'failed' then
        v_unit.state := 'drafting';
        v_unit.tries := 0;
        perform public.screen_unit_write(v_unit);
        if v_unit.screen_id is null then
          update public.screen_flows set no_screens_at = null, no_screens_by = null where project_id = p_project;
        end if;
        v_changed := true;
      end if;
    when 'skip' then
      insert into public.screen_criteria_skips (project_id, criterion, actor_id)
      values (p_project, v_criterion, p_actor)
      on conflict do nothing;
      v_changed := found;
    when 'unskip' then
      delete from public.screen_criteria_skips where project_id = p_project and criterion = v_criterion;
      v_changed := found;
    when 'confirm-none' then
      if exists (select 1 from public.screens where project_id = p_project and removed_at is null) then
        raise exception 'the list has a screen' using errcode = '22023', detail = 'has-screens';
      end if;
      update public.screen_flows
         set no_screens_at = clock_timestamp(), no_screens_by = p_actor
       where project_id = p_project and no_screens_at is null;
      v_changed := found;
    else
      raise exception 'that is not a change of the screens' using errcode = '22023', detail = 'invalid-request';
  end case;

  if v_changed then
    update public.screen_flows
       set no_screens_at = null, no_screens_by = null
     where project_id = p_project
       and no_screens_at is not null
       and exists (select 1 from public.screens where project_id = p_project and removed_at is null);
    perform public.screen_changed(p_project);
    if public.screen_has_work(p_project) then
      perform public.screen_kick(p_project);
    end if;
  end if;
  return jsonb_build_object(
    'sequence', (select snapshot_sequence from public.prd_records where project_id = p_project)
  );
end;
$$;

revoke execute on function public.screen_prd(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_scope(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_criteria(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_criteria_named(uuid, text[]) from public, anon, authenticated, service_role;
revoke execute on function public.screen_suggested_title(uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_flow_locked(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_changed(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_unit_write(public.screen_units) from public, anon, authenticated, service_role;
revoke execute on function public.screen_reap(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_unit_finish(uuid, uuid, integer, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_funded(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_has_work(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_kick(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_sweep() from public, anon, authenticated, service_role;
revoke execute on function public.screen_flow_start() from public, anon, authenticated, service_role;
revoke execute on function public.screen_claim(uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_key_free(uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_key_for(uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_refuse_taken(uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_add(uuid, uuid, text, text, text, text, text[], text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_plan_save(uuid, integer, jsonb) from public, anon, authenticated, service_role;
revoke execute on function public.screen_draw_save(uuid, integer, text, text[]) from public, anon, authenticated, service_role;
revoke execute on function public.screen_unit_call(uuid, uuid, integer, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_unit_fail(uuid, uuid, integer) from public, anon, authenticated, service_role;
revoke execute on function public.screen_commit_claim(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_commit_locked(uuid, uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_commit_written(uuid, uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_commit_landed(uuid, uuid, text) from public, anon, authenticated, service_role;
revoke execute on function public.screen_reader(uuid, uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_coverage(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screens_read(uuid, uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_preview(uuid, uuid, uuid, integer) from public, anon, authenticated, service_role;
revoke execute on function public.screens_act(uuid, uuid, jsonb) from public, anon, authenticated, service_role;

grant execute on function public.screen_scope(uuid) to service_role;
grant execute on function public.screen_kick(uuid) to service_role;
grant execute on function public.screen_claim(uuid, text) to service_role;
grant execute on function public.screen_plan_save(uuid, integer, jsonb) to service_role;
grant execute on function public.screen_draw_save(uuid, integer, text, text[]) to service_role;
grant execute on function public.screen_unit_call(uuid, uuid, integer, text) to service_role;
grant execute on function public.screen_unit_fail(uuid, uuid, integer) to service_role;
grant execute on function public.screen_commit_claim(uuid) to service_role;
grant execute on function public.screen_commit_written(uuid, uuid, text) to service_role;
grant execute on function public.screen_commit_landed(uuid, uuid, text) to service_role;
grant execute on function public.screens_read(uuid, uuid) to service_role;
grant execute on function public.screen_preview(uuid, uuid, uuid, integer) to service_role;
grant execute on function public.screens_act(uuid, uuid, jsonb) to service_role;

select cron.schedule('screen-sweep', '* * * * *', 'select public.screen_sweep()');

notify pgrst, 'reload schema';
