create type public.work_state as enum ('working', 'waiting', 'idle', 'done', 'cancelled');
create type public.work_party as enum ('ngo', 'volunteer', 'credit');

create table public.work_state_changes (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  item_key text not null check (length(btrim(item_key)) > 0),
  state public.work_state not null,
  waiting_on public.work_party,
  changed_at timestamptz not null default clock_timestamp(),
  constraint work_state_changes_waiting_party check ((state = 'waiting') = (waiting_on is not null))
);

create index work_state_changes_item_idx
  on public.work_state_changes (project_id, item_key, changed_at desc);

revoke all on table public.work_state_changes from public, anon, authenticated, service_role;
alter table public.work_state_changes enable row level security;

create function public.record_work_state(
  p_project uuid,
  p_item_key text,
  p_state public.work_state,
  p_waiting_on public.work_party,
  p_at timestamptz default clock_timestamp()
)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_state public.work_state;
  v_waiting_on public.work_party;
begin
  perform pg_advisory_xact_lock(hashtextextended(p_project::text || '|' || p_item_key, 0));
  select c.state, c.waiting_on into v_state, v_waiting_on
    from public.work_state_changes c
   where c.project_id = p_project and c.item_key = p_item_key
   order by c.changed_at desc, c.id desc
   limit 1;
  if found and v_state = p_state and v_waiting_on is not distinct from p_waiting_on then
    return false;
  end if;
  insert into public.work_state_changes (project_id, item_key, state, waiting_on, changed_at)
  values (p_project, p_item_key, p_state, p_waiting_on, p_at);
  return true;
end;
$$;

create function public.project_cadence(p_project uuid, p_now timestamptz, p_period interval)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  with changes as (
    select c.*
      from public.work_state_changes c
     where c.project_id = p_project and c.changed_at <= p_now
  ),
  current_states as (
    select distinct on (c.item_key) c.item_key, c.state, c.waiting_on, c.changed_at
      from changes c
     order by c.item_key, c.changed_at desc, c.id desc
  )
  select jsonb_build_object(
    'counts', (
      select jsonb_object_agg(s.state, (select count(*) from current_states cs where cs.state = s.state))
        from unnest(enum_range(null::public.work_state)) as s(state)
       where s.state <> 'cancelled'
    ),
    'changes', jsonb_build_object(
      'current', (select count(*) from changes c
                   where c.changed_at > p_now - p_period and c.changed_at <= p_now),
      'prior', (select count(*) from changes c
                 where c.changed_at > p_now - 2 * p_period and c.changed_at <= p_now - p_period)
    ),
    'lastChangeAt', (select max(c.changed_at) from changes c),
    'oldestWaiting', (
      select jsonb_build_object('itemKey', cs.item_key, 'since', cs.changed_at, 'waitingOn', cs.waiting_on)
        from current_states cs
       where cs.state = 'waiting'
       order by cs.changed_at, cs.item_key
       limit 1
    )
  );
$$;

create function public.prd_question_work_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_state public.work_state;
  v_waiting_on public.work_party;
begin
  select m.state, m.waiting_on into v_state, v_waiting_on
    from (values
      ('ngo', 'suggested', 'waiting'::public.work_state, 'volunteer'::public.work_party),
      ('ngo', 'posted', 'waiting', 'ngo'),
      ('ngo', 'answering', 'waiting', 'ngo'),
      ('ngo', 'complete', 'working', null),
      ('ngo', 'used', 'done', null),
      ('dev', 'asked', 'waiting', 'volunteer'),
      ('dev', 'answered', 'done', null)
    ) as m(audience, status, state, waiting_on)
   where m.audience = new.audience and m.status = new.status;
  if not found then
    raise exception 'no work state for a % question in status %', new.audience, new.status;
  end if;
  perform public.record_work_state(new.project_id, 'prd-question:' || new.id::text, v_state, v_waiting_on);
  return null;
end;
$$;

create trigger prd_questions_work_state
  after insert or update of status on public.prd_questions
  for each row execute function public.prd_question_work_state();

revoke execute on function public.prd_question_work_state() from public, anon, authenticated, service_role;

create function public.prd_close_work_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.record_work_state(q.project_id, 'prd-question:' || q.id::text, 'cancelled', null)
     from public.prd_questions q
    where q.project_id = new.project_id and q.status not in ('used', 'answered');
  return null;
end;
$$;

create trigger prd_records_close_work_state
  after update of state on public.prd_records
  for each row when (new.state = 'closed' and old.state is distinct from 'closed')
  execute function public.prd_close_work_state();

revoke execute on function public.prd_close_work_state() from public, anon, authenticated, service_role;

create function public.board_work_state(p_board_state text)
returns public.work_state
language sql
immutable
set search_path = ''
as $$
  select (case p_board_state
    when 'backlog' then 'idle'
    when 'todo' then 'idle'
    when 'in_progress' then 'working'
    when 'in_review' then 'working'
    when 'done' then 'done'
    when 'cancelled' then 'cancelled'
  end)::public.work_state;
$$;

create function public.board_item_work_state()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := 'board:' || new.id::text;
  v_first public.board_items := case when tg_op = 'INSERT' then new else old end;
  v_now timestamptz := clock_timestamp();
  v_last timestamptz;
begin
  select max(c.changed_at) into v_last from public.work_state_changes c
   where c.project_id = new.project_id and c.item_key = v_key;
  if v_last is null then
    v_last := least(v_first.linear_updated_at, v_now);
    perform public.record_work_state(new.project_id, v_key, public.board_work_state(v_first.state), null, v_last);
  end if;
  perform public.record_work_state(new.project_id, v_key, public.board_work_state(new.state), null,
    case when new.linear_updated_at is distinct from v_first.linear_updated_at
         then greatest(v_last, least(new.linear_updated_at, v_now))
         else v_now end);
  return null;
end;
$$;

create trigger board_items_work_state
  after insert or update of state on public.board_items
  for each row execute function public.board_item_work_state();

revoke execute on function public.board_work_state(text) from public, anon, authenticated, service_role;
revoke execute on function public.board_item_work_state() from public, anon, authenticated, service_role;

revoke execute on function public.record_work_state(uuid, text, public.work_state, public.work_party, timestamptz)
  from public, anon, authenticated, service_role;

revoke execute on function public.project_cadence(uuid, timestamptz, interval)
  from public, anon, authenticated, service_role;
grant execute on function public.project_cadence(uuid, timestamptz, interval) to service_role;

notify pgrst, 'reload schema';
