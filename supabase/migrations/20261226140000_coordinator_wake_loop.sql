create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

create table public.board_items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  external_id text not null check (length(btrim(external_id)) > 0),
  identifier text not null check (length(btrim(identifier)) > 0),
  tree text not null check (tree in ('pm', 'dev')),
  title text not null check (length(btrim(title)) > 0),
  state text not null check (state in ('backlog', 'todo', 'in_progress', 'in_review', 'done', 'cancelled')),
  parent_external_id text,
  linear_updated_at timestamptz not null,
  review_entries integer not null default 0 check (review_entries >= 0),
  coord_thread_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  constraint board_items_external unique (project_id, external_id),
  constraint board_items_tree_key unique (project_id, id, tree)
);

create table public.board_item_blockers (
  project_id uuid not null references public.projects (id) on delete cascade,
  blocked_external_id text not null,
  blocker_external_id text not null,
  removed boolean not null,
  linear_updated_at timestamptz not null,
  primary key (project_id, blocked_external_id, blocker_external_id),
  check (blocked_external_id <> blocker_external_id)
);

create table public.coord_pushes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  volunteer_id uuid not null references public.accounts (id),
  state text not null check (state in ('on', 'paused', 'ended')),
  ended_reason text check (ended_reason in ('volunteer_left')),
  created_at timestamptz not null default clock_timestamp(),
  updated_at timestamptz not null default clock_timestamp(),
  ended_at timestamptz,
  check ((state = 'ended') = (ended_at is not null)),
  check ((state = 'ended') = (ended_reason is not null))
);

create unique index coord_pushes_one_live_per_project on public.coord_pushes (project_id) where state <> 'ended';

create table public.coord_threads (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  requirement_id uuid not null,
  requirement_tree text not null default 'pm' check (requirement_tree = 'pm'),
  push_id uuid not null references public.coord_pushes (id) on delete cascade,
  brief text not null check (length(btrim(brief)) > 0),
  created_at timestamptz not null default clock_timestamp(),
  constraint coord_threads_project_key unique (project_id, id),
  foreign key (project_id, requirement_id, requirement_tree) references public.board_items (project_id, id, tree) on delete cascade
);

alter table public.board_items
  add foreign key (project_id, coord_thread_id) references public.coord_threads (project_id, id) on delete set null (coord_thread_id);

create table public.pm_pulls (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  requirement_id uuid not null,
  requirement_tree text not null default 'pm' check (requirement_tree = 'pm'),
  volunteer_id uuid not null references public.accounts (id),
  authority text not null check (authority in ('volunteer', 'push')),
  push_id uuid references public.coord_pushes (id) on delete cascade,
  coord_thread_id uuid,
  created_at timestamptz not null default clock_timestamp(),
  voided_at timestamptz,
  check ((authority = 'push') = (push_id is not null)),
  check ((authority = 'push') = (coord_thread_id is not null)),
  foreign key (project_id, requirement_id, requirement_tree) references public.board_items (project_id, id, tree) on delete cascade,
  foreign key (project_id, coord_thread_id) references public.coord_threads (project_id, id) on delete cascade
);

create unique index pm_pulls_one_active_per_requirement on public.pm_pulls (requirement_id) where voided_at is null;

create table public.coord_dev_starts (
  item_id uuid not null references public.board_items (id) on delete cascade,
  pull_id uuid not null references public.pm_pulls (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  primary key (item_id, pull_id)
);

create table public.coord_turns (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  state text not null check (state in ('running', 'done', 'failed', 'abandoned')),
  lease_expires_at timestamptz not null,
  model_requests integer not null default 0 check (model_requests >= 0),
  actions jsonb not null default '[]'::jsonb check (jsonb_typeof(actions) = 'array'),
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  check ((state = 'running') = (finished_at is null))
);

create unique index coord_turns_one_running_per_project on public.coord_turns (project_id) where state = 'running';

create table public.coord_events (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  source text not null check (source in ('person', 'linear', 'ask', 'clock')),
  kind text not null check (kind in ('push.changed', 'message.posted', 'ask.answered', 'board.changed', 'board.read', 'ask.remind')),
  dedupe_key text not null check (length(btrim(dedupe_key)) > 0),
  payload jsonb not null default '{}'::jsonb check (jsonb_typeof(payload) = 'object'),
  status text not null default 'pending' check (status in ('pending', 'claimed', 'done', 'dead')),
  turn_id uuid references public.coord_turns (id) on delete set null,
  attempts integer not null default 0 check (attempts >= 0),
  available_at timestamptz not null default clock_timestamp(),
  received_at timestamptz not null default clock_timestamp(),
  constraint coord_events_dedupe unique (source, dedupe_key),
  check (status <> 'claimed' or turn_id is not null),
  check (status <> 'pending' or turn_id is null)
);

create index coord_events_pending on public.coord_events (project_id, available_at) where status = 'pending';

create table public.open_asks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  waiting_on uuid not null references public.accounts (id),
  kind text not null check (kind in ('merge', 'sign_in', 'product_decision', 'deploy', 'spend', 'delete', 'conflict', 'outside_message')),
  question text not null check (length(btrim(question)) > 0 and char_length(question) <= 2000),
  options jsonb not null check (
    jsonb_typeof(options) = 'array'
    and jsonb_array_length(options) between 2 and 6
    and not jsonb_path_exists(options, '$[*] ? (@.type() != "string")')
  ),
  recommended_option text not null,
  blocks jsonb not null default '[]'::jsonb check (jsonb_typeof(blocks) = 'array'),
  dedupe_key text not null check (length(btrim(dedupe_key)) > 0),
  since timestamptz not null default clock_timestamp(),
  remind_at timestamptz not null,
  reminders_sent integer not null default 0 check (reminders_sent >= 0),
  status text not null default 'open' check (status in ('open', 'answered', 'withdrawn')),
  answer text,
  answered_at timestamptz,
  check (options @> jsonb_build_array(recommended_option)),
  check ((status = 'answered') = (answer is not null)),
  check ((answer is null) = (answered_at is null)),
  check (answer is null or options @> jsonb_build_array(answer))
);

create unique index open_asks_one_open_per_key on public.open_asks (project_id, dedupe_key) where status = 'open';

create table public.coord_messages (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  author text not null check (author in ('volunteer', 'coordinator')),
  author_id uuid references public.accounts (id),
  body text not null check (length(btrim(body)) > 0 and char_length(body) <= 8000),
  actions jsonb not null default '[]'::jsonb check (jsonb_typeof(actions) = 'array'),
  created_at timestamptz not null default clock_timestamp(),
  check ((author = 'volunteer') = (author_id is not null)),
  check (author = 'coordinator' or actions = '[]'::jsonb)
);

create index coord_messages_by_project on public.coord_messages (project_id, created_at);

create table public.coord_actions (
  id bigint generated always as identity primary key,
  project_id uuid not null references public.projects (id) on delete cascade,
  action jsonb not null check (jsonb_typeof(action) = 'object'),
  line text not null check (length(btrim(line)) > 0),
  created_at timestamptz not null default clock_timestamp(),
  reported_at timestamptz,
  message_id uuid references public.coord_messages (id) on delete set null
);

create index coord_actions_unreported on public.coord_actions (project_id, id) where reported_at is null;

revoke all on table public.board_items from public, anon, authenticated, service_role;
revoke all on table public.board_item_blockers from public, anon, authenticated, service_role;
revoke all on table public.coord_pushes from public, anon, authenticated, service_role;
revoke all on table public.coord_threads from public, anon, authenticated, service_role;
revoke all on table public.pm_pulls from public, anon, authenticated, service_role;
revoke all on table public.coord_turns from public, anon, authenticated, service_role;
revoke all on table public.coord_events from public, anon, authenticated, service_role;
revoke all on table public.open_asks from public, anon, authenticated, service_role;
revoke all on table public.coord_messages from public, anon, authenticated, service_role;
revoke all on table public.coord_dev_starts from public, anon, authenticated, service_role;
revoke all on table public.coord_actions from public, anon, authenticated, service_role;

alter table public.board_items enable row level security;
alter table public.board_item_blockers enable row level security;
alter table public.coord_pushes enable row level security;
alter table public.coord_threads enable row level security;
alter table public.pm_pulls enable row level security;
alter table public.coord_turns enable row level security;
alter table public.coord_events enable row level security;
alter table public.open_asks enable row level security;
alter table public.coord_messages enable row level security;
alter table public.coord_dev_starts enable row level security;
alter table public.coord_actions enable row level security;

create function public.coord_record(p_project_id uuid, p_action jsonb, p_line text)
returns jsonb
language plpgsql
set search_path = ''
as $$
begin
  insert into public.coord_actions (project_id, action, line) values (p_project_id, p_action, p_line);
  return p_action;
end;
$$;
revoke execute on function public.coord_record(uuid, jsonb, text) from public;

create function public.coord_dev_requirements(p_project_id uuid)
returns table (item_id uuid, requirement_id uuid)
language sql
stable
set search_path = ''
as $$
  with recursive walk (item_id, at_external_id, depth) as (
    select d.id, d.parent_external_id, 0 from public.board_items d
     where d.project_id = p_project_id and d.tree = 'dev' and d.parent_external_id is not null
    union all
    select w.item_id, p.parent_external_id, w.depth + 1
      from walk w join public.board_items p on p.project_id = p_project_id and p.external_id = w.at_external_id
     where p.tree = 'dev' and p.parent_external_id is not null and w.depth < 16
  )
  select w.item_id, r.id from walk w
    join public.board_items r on r.project_id = p_project_id and r.external_id = w.at_external_id and r.tree = 'pm';
$$;
revoke execute on function public.coord_dev_requirements(uuid) from public;

create function public.coord_unblocked(p_item public.board_items)
returns boolean
language sql
stable
set search_path = ''
as $$
  select not exists (
    select 1 from public.board_item_blockers b
      left join public.board_items x on x.project_id = b.project_id and x.external_id = b.blocker_external_id
     where b.project_id = p_item.project_id and b.blocked_external_id = p_item.external_id and not b.removed
       and (x.id is null or (x.tree = p_item.tree and x.state <> 'done')));
$$;
revoke execute on function public.coord_unblocked(public.board_items) from public;

create function public.coord_release(p_project_id uuid, p_volunteer_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_pulls uuid[];
  v_requirements uuid[];
  v_threads uuid[];
  v_item record;
begin
  update public.open_asks set status = 'withdrawn'
   where project_id = p_project_id and status = 'open' and waiting_on = p_volunteer_id;

  with voided as (
    update public.pm_pulls set voided_at = clock_timestamp()
     where project_id = p_project_id and volunteer_id = p_volunteer_id and voided_at is null
    returning id, requirement_id, coord_thread_id
  )
  select coalesce(array_agg(id), '{}'), coalesce(array_agg(requirement_id), '{}'),
         coalesce(array_agg(coord_thread_id) filter (where coord_thread_id is not null), '{}')
    into v_pulls, v_requirements, v_threads from voided;

  for v_item in
    select i.id, i.identifier, i.title, i.state from public.board_items i
     where i.project_id = p_project_id
       and (i.id = any (v_requirements)
            or i.coord_thread_id = any (v_threads)
            or i.id in (select s.item_id from public.coord_dev_starts s where s.pull_id = any (v_pulls)))
     order by i.tree desc, i.created_at, i.external_id
     for update of i
  loop
    if v_item.state in ('done', 'cancelled') then
      update public.board_items set coord_thread_id = null, updated_at = clock_timestamp() where id = v_item.id;
      continue;
    end if;
    update public.board_items set state = 'backlog', coord_thread_id = null, updated_at = clock_timestamp() where id = v_item.id;
    perform public.coord_record(p_project_id,
      jsonb_build_object('action', 'returned', 'item', v_item.identifier, 'title', v_item.title),
      'Returned ' || v_item.identifier || ' (' || v_item.title || ') to the backlog because its volunteer left the project.');
  end loop;
end;
$$;
revoke execute on function public.coord_release(uuid, uuid) from public;

create function public.coord_end_push(p_push_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
declare
  v_push public.coord_pushes%rowtype;
begin
  update public.coord_pushes
     set state = 'ended', ended_reason = 'volunteer_left', ended_at = clock_timestamp(), updated_at = clock_timestamp()
   where id = p_push_id and state <> 'ended'
  returning * into v_push;
  if not found then return; end if;

  perform public.coord_release(v_push.project_id, v_push.volunteer_id);

  perform public.coord_queue(v_push.project_id, 'person', 'push.changed', 'push:' || gen_random_uuid(),
    jsonb_build_object('push_id', v_push.id, 'state', 'ended'));
end;
$$;
revoke execute on function public.coord_end_push(uuid) from public;

create function public.coord_push_follows_seat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_push uuid;
begin
  for v_push in
    select id from public.coord_pushes
     where project_id = new.id and state <> 'ended' and volunteer_id is distinct from new.assigned_volunteer_id
  loop
    perform public.coord_end_push(v_push);
  end loop;
  if old.assigned_volunteer_id is not null then
    perform public.coord_release(new.id, old.assigned_volunteer_id);
  end if;
  return new;
end;
$$;
revoke execute on function public.coord_push_follows_seat() from public;

create trigger projects_coord_push_follows_seat
after update of assigned_volunteer_id on public.projects
for each row
when (old.assigned_volunteer_id is distinct from new.assigned_volunteer_id)
execute function public.coord_push_follows_seat();

create function public.coord_assigned_volunteer(p_account_id uuid, p_project_id uuid)
returns void
language plpgsql
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.projects
     where id = p_project_id and deleted_at is null and assigned_volunteer_id = p_account_id
  ) then
    raise exception 'only the volunteer assigned to project % works with its coordinator', p_project_id
      using errcode = '42501', detail = 'not-the-assigned-volunteer';
  end if;
end;
$$;
revoke execute on function public.coord_assigned_volunteer(uuid, uuid) from public;

create function public.coord_queue(p_project_id uuid, p_source text, p_kind text, p_dedupe_key text, p_payload jsonb)
returns boolean
language plpgsql
set search_path = ''
as $$
declare
  v_id uuid;
begin
  insert into public.coord_events (project_id, source, kind, dedupe_key, payload)
  values (p_project_id, p_source, p_kind, p_dedupe_key, coalesce(p_payload, '{}'::jsonb))
  on conflict (source, dedupe_key) do nothing
  returning id into v_id;
  return v_id is not null;
end;
$$;
revoke execute on function public.coord_queue(uuid, text, text, text, jsonb) from public;

create function public.coord_set_push(p_account_id uuid, p_project_id uuid, p_action text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_push public.coord_pushes%rowtype;
  v_next text;
begin
  perform public.assert_account_active(p_account_id);
  if p_action is null or p_action not in ('on', 'pause', 'resume') then
    raise exception 'a push action is on, pause or resume' using errcode = '22023', detail = 'invalid-request';
  end if;
  perform 1 from public.projects where id = p_project_id for update;
  perform public.coord_assigned_volunteer(p_account_id, p_project_id);

  select * into v_push from public.coord_pushes where project_id = p_project_id and state <> 'ended' for update;
  if found and v_push.volunteer_id <> p_account_id then
    perform public.coord_end_push(v_push.id);
    v_push := null;
  end if;

  if v_push.id is null then
    if p_action <> 'on' then
      raise exception 'project % has no push to %', p_project_id, p_action using errcode = '55000', detail = 'no-push';
    end if;
    insert into public.coord_pushes (project_id, volunteer_id, state)
    values (p_project_id, p_account_id, 'on') returning * into v_push;
  else
    v_next := case p_action when 'pause' then 'paused' else 'on' end;
    if v_push.state = v_next then
      return jsonb_build_object('push_id', v_push.id, 'state', v_push.state, 'changed', false);
    end if;
    update public.coord_pushes set state = v_next, updated_at = clock_timestamp()
     where id = v_push.id returning * into v_push;
  end if;

  perform public.coord_queue(p_project_id, 'person', 'push.changed', 'push:' || gen_random_uuid(),
    jsonb_build_object('push_id', v_push.id, 'state', v_push.state));
  return jsonb_build_object('push_id', v_push.id, 'state', v_push.state, 'changed', true);
end;
$$;
revoke execute on function public.coord_set_push(uuid, uuid, text) from public;
grant execute on function public.coord_set_push(uuid, uuid, text) to service_role;

create function public.coord_post_message(p_account_id uuid, p_project_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  perform public.assert_account_active(p_account_id);
  perform public.coord_assigned_volunteer(p_account_id, p_project_id);
  if p_body is null or p_body !~ '[^[:space:]]' or char_length(p_body) > 8000 then
    raise exception 'a message to the coordinator holds text, at most 8000 characters' using errcode = '22023', detail = 'invalid-request';
  end if;
  insert into public.coord_messages (project_id, author, author_id, body)
  values (p_project_id, 'volunteer', p_account_id, p_body) returning id into v_id;
  perform public.coord_queue(p_project_id, 'person', 'message.posted', 'message:' || v_id, jsonb_build_object('message_id', v_id));
  return jsonb_build_object('message_id', v_id);
end;
$$;
revoke execute on function public.coord_post_message(uuid, uuid, text) from public;
grant execute on function public.coord_post_message(uuid, uuid, text) to service_role;

create function public.coord_asks_of(p_project_id uuid)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', a.id, 'kind', a.kind, 'question', a.question, 'options', a.options,
    'recommended', a.recommended_option, 'blocks', a.blocks, 'since', a.since,
    'remind_at', a.remind_at, 'reminders_sent', a.reminders_sent, 'status', a.status, 'answer', a.answer
  ) order by a.since), '[]'::jsonb)
  from public.open_asks a
  where a.project_id = p_project_id and a.status = 'open';
$$;
revoke execute on function public.coord_asks_of(uuid) from public;

create function public.coord_chat(p_account_id uuid, p_project_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.coord_assigned_volunteer(p_account_id, p_project_id);
  return jsonb_build_object(
    'push', (select jsonb_build_object('id', p.id, 'state', p.state) from public.coord_pushes p
              where p.project_id = p_project_id order by (p.state = 'ended'), p.created_at desc limit 1),
    'messages', (select coalesce(jsonb_agg(jsonb_build_object(
                   'id', m.id, 'author', m.author, 'body', m.body, 'actions', m.actions, 'created_at', m.created_at
                 ) order by m.created_at, m.id), '[]'::jsonb)
                 from public.coord_messages m where m.project_id = p_project_id),
    'asks', public.coord_asks_of(p_project_id)
  );
end;
$$;
revoke execute on function public.coord_chat(uuid, uuid) from public;
grant execute on function public.coord_chat(uuid, uuid) to service_role;

create function public.coord_answer_ask(p_account_id uuid, p_ask_id uuid, p_answer text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_ask public.open_asks%rowtype;
begin
  perform public.assert_account_active(p_account_id);
  select * into v_ask from public.open_asks where id = p_ask_id for update;
  if not found then
    raise exception 'no ask %', p_ask_id using errcode = 'P0002', detail = 'no-such-ask';
  end if;
  perform public.coord_assigned_volunteer(p_account_id, v_ask.project_id);
  if v_ask.waiting_on <> p_account_id then
    raise exception 'ask % waits on another account', p_ask_id using errcode = '42501', detail = 'not-the-asked-volunteer';
  end if;
  if v_ask.status = 'answered' and v_ask.answer = p_answer then
    return jsonb_build_object('ask_id', v_ask.id, 'project_id', v_ask.project_id, 'answer', v_ask.answer, 'changed', false);
  end if;
  if v_ask.status <> 'open' then
    raise exception 'ask % is %', p_ask_id, v_ask.status using errcode = '55000', detail = 'ask-closed';
  end if;
  if p_answer is null or not (v_ask.options @> jsonb_build_array(p_answer)) then
    raise exception 'the answer is one of the ask options' using errcode = '22023', detail = 'not-an-option';
  end if;
  update public.open_asks set status = 'answered', answer = p_answer, answered_at = clock_timestamp() where id = p_ask_id;
  perform public.coord_queue(v_ask.project_id, 'ask', 'ask.answered', 'ask:' || v_ask.id || ':answered',
    jsonb_build_object('ask_id', v_ask.id, 'answer', p_answer));
  return jsonb_build_object('ask_id', v_ask.id, 'project_id', v_ask.project_id, 'answer', p_answer, 'changed', true);
end;
$$;
revoke execute on function public.coord_answer_ask(uuid, uuid, text) from public;
grant execute on function public.coord_answer_ask(uuid, uuid, text) to service_role;

create function public.coord_raise_ask(
  p_project_id uuid,
  p_kind text,
  p_question text,
  p_options jsonb,
  p_recommended text,
  p_blocks jsonb,
  p_dedupe_key text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_waiting uuid;
  v_id uuid;
begin
  select assigned_volunteer_id into v_waiting from public.projects where id = p_project_id and deleted_at is null;
  if v_waiting is null then
    raise exception 'project % has no volunteer to ask', p_project_id using errcode = '55000', detail = 'no-volunteer';
  end if;
  insert into public.open_asks (project_id, waiting_on, kind, question, options, recommended_option, blocks, dedupe_key, remind_at)
  values (p_project_id, v_waiting, p_kind, p_question, p_options, p_recommended, coalesce(p_blocks, '[]'::jsonb), p_dedupe_key,
          clock_timestamp() + interval '1 day')
  on conflict (project_id, dedupe_key) where status = 'open' do nothing
  returning id into v_id;
  return jsonb_build_object('ask_id', v_id, 'raised', v_id is not null);
end;
$$;
revoke execute on function public.coord_raise_ask(uuid, text, text, jsonb, text, jsonb, text) from public;
grant execute on function public.coord_raise_ask(uuid, text, text, jsonb, text, jsonb, text) to service_role;

create function public.coord_push_step(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_push public.coord_pushes%rowtype;
  v_assigned uuid;
  v_actions jsonb := '[]'::jsonb;
  v_item record;
  v_thread uuid;
  v_pull uuid;
  v_raised jsonb;
begin
  select assigned_volunteer_id into v_assigned from public.projects where id = p_project_id and deleted_at is null for update;
  select * into v_push from public.coord_pushes where project_id = p_project_id and state <> 'ended' for update;
  if not found then return v_actions; end if;
  if v_assigned is distinct from v_push.volunteer_id then
    perform public.coord_end_push(v_push.id);
    return v_actions;
  end if;
  if v_push.state <> 'on' then return v_actions; end if;
  if not exists (select 1 from public.accounts where id = v_push.volunteer_id and lifecycle = 'active') then
    return v_actions;
  end if;

  for v_item in
    select i.* from public.board_items i
     where i.project_id = p_project_id and i.tree = 'pm' and i.state in ('backlog', 'todo')
       and public.coord_unblocked(i)
       and not exists (
         select 1 from public.pm_pulls l
          where l.requirement_id = i.id and (l.voided_at is null or l.push_id = v_push.id))
     order by i.created_at, i.external_id
     for update of i
  loop
    insert into public.coord_threads (project_id, requirement_id, push_id, brief)
    values (p_project_id, v_item.id, v_push.id,
      'Requirement ' || v_item.identifier || ' (' || v_item.title || ') was pulled under the push of the assigned volunteer. '
      || 'This thread is its worktree: start its unblocked dev items here, one at a time, and ask before any merge, deploy, spend, delete or product decision.')
    returning id into v_thread;
    insert into public.pm_pulls (project_id, requirement_id, volunteer_id, authority, push_id, coord_thread_id)
    values (p_project_id, v_item.id, v_push.volunteer_id, 'push', v_push.id, v_thread);
    update public.board_items set state = 'in_progress', coord_thread_id = v_thread, updated_at = clock_timestamp()
     where id = v_item.id;
    v_actions := v_actions || public.coord_record(p_project_id,
      jsonb_build_object('action', 'pulled', 'tree', 'pm', 'item', v_item.identifier, 'title', v_item.title, 'thread', v_thread),
      'Pulled requirement ' || v_item.identifier || ' (' || v_item.title || ') for you and opened its coordinator thread.');
  end loop;

  for v_item in
    select d.*, l.id as pull_id, l.coord_thread_id as pull_thread, r.identifier as requirement_identifier
      from public.coord_dev_requirements(p_project_id) q
      join public.board_items d on d.id = q.item_id
      join public.board_items r on r.id = q.requirement_id
      join public.pm_pulls l on l.requirement_id = q.requirement_id and l.voided_at is null
     where d.state in ('backlog', 'todo')
       and r.state not in ('done', 'cancelled')
       and public.coord_unblocked(d)
       and not exists (select 1 from public.coord_dev_starts s where s.item_id = d.id and s.pull_id = l.id)
     order by d.created_at, d.external_id
     for update of d
  loop
    insert into public.coord_dev_starts (item_id, pull_id) values (v_item.id, v_item.pull_id);
    update public.board_items set state = 'in_progress', coord_thread_id = v_item.pull_thread, updated_at = clock_timestamp()
     where id = v_item.id;
    v_actions := v_actions || public.coord_record(p_project_id,
      jsonb_build_object('action', 'started', 'tree', 'dev', 'item', v_item.identifier, 'title', v_item.title,
        'requirement', v_item.requirement_identifier, 'thread', v_item.pull_thread),
      'Started dev item ' || v_item.identifier || ' (' || v_item.title || ') in the thread of requirement ' || v_item.requirement_identifier || '.');
  end loop;

  for v_item in
    select d.*, 'merge:' || d.external_id || ':' || d.review_entries as merge_key
      from public.coord_dev_requirements(p_project_id) q
      join public.board_items d on d.id = q.item_id
      join public.board_items r on r.id = q.requirement_id
      join public.pm_pulls l on l.requirement_id = q.requirement_id and l.voided_at is null
     where d.state = 'in_review'
       and r.state not in ('done', 'cancelled')
       and not exists (
         select 1 from public.open_asks a
          where a.project_id = p_project_id and a.dedupe_key = 'merge:' || d.external_id || ':' || d.review_entries
            and (a.status = 'open' or (a.status = 'answered' and a.waiting_on = v_push.volunteer_id)))
     order by d.created_at, d.external_id
  loop
    v_raised := public.coord_raise_ask(p_project_id, 'merge',
      'Dev item ' || v_item.identifier || ' (' || v_item.title || ') is in review. I do not merge. Will you merge it once its checks are green?',
      '["I will merge it", "Hold it"]'::jsonb, 'I will merge it',
      jsonb_build_array(v_item.identifier), v_item.merge_key);
    if (v_raised->>'raised')::boolean then
      v_actions := v_actions || public.coord_record(p_project_id,
        jsonb_build_object('action', 'asked', 'kind', 'merge', 'tree', 'dev', 'item', v_item.identifier, 'title', v_item.title, 'ask', v_raised->'ask_id'),
        'Stopped at a merge: ' || v_item.identifier || ' (' || v_item.title || ') waits on your answer.');
    end if;
  end loop;

  return v_actions;
end;
$$;
revoke execute on function public.coord_push_step(uuid) from public;
grant execute on function public.coord_push_step(uuid) to service_role;

create function public.coord_board_apply(p_project_id uuid, p_delivery text, p_change jsonb)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_stamp timestamptz;
  v_old public.board_items%rowtype;
  v_new public.board_items%rowtype;
  v_removed boolean := coalesce((p_change->>'removed')::boolean, false);
  v_state text;
begin
  if not exists (select 1 from public.projects where id = p_project_id and deleted_at is null) then
    raise exception 'no project %', p_project_id using errcode = 'P0002', detail = 'no-such-project';
  end if;
  v_stamp := (p_change->>'updatedAt')::timestamptz;
  if v_stamp is null or p_change->>'kind' is null or p_change->>'kind' not in ('issue', 'relation') then
    raise exception 'a board change is an issue or a relation with its Linear updatedAt' using errcode = '22023', detail = 'invalid-request';
  end if;
  if not public.coord_queue(p_project_id, 'linear', 'board.changed', p_delivery, jsonb_build_object('change', p_change->>'kind')) then
    return jsonb_build_object('queued', false);
  end if;

  if p_change->>'kind' = 'issue' then
    select * into v_old from public.board_items
     where project_id = p_project_id and external_id = p_change->>'externalId' for update;
    if not found then
      v_state := case when v_removed then 'cancelled' else p_change->>'state' end;
      insert into public.board_items (project_id, external_id, identifier, tree, title, state, parent_external_id, linear_updated_at, review_entries)
      values (p_project_id, p_change->>'externalId', p_change->>'identifier', p_change->>'tree', p_change->>'title', v_state,
              p_change->>'parentExternalId', v_stamp, case when v_state = 'in_review' then 1 else 0 end)
      on conflict (project_id, external_id) do nothing;
      if found then return jsonb_build_object('queued', true); end if;
      select * into v_old from public.board_items
       where project_id = p_project_id and external_id = p_change->>'externalId' for update;
    end if;
    if v_removed then
      update public.board_items
         set state = 'cancelled', linear_updated_at = greatest(linear_updated_at, v_stamp), updated_at = clock_timestamp()
       where id = v_old.id returning * into v_new;
    elsif v_stamp > v_old.linear_updated_at then
      v_state := p_change->>'state';
      if v_state in ('backlog', 'todo') and (
           exists (select 1 from public.pm_pulls l where l.requirement_id = v_old.id and l.voided_at is null)
           or exists (select 1 from public.coord_dev_starts s join public.pm_pulls l on l.id = s.pull_id
                       where s.item_id = v_old.id and l.voided_at is null)) then
        v_state := v_old.state;
      end if;
      update public.board_items
         set identifier = p_change->>'identifier', title = p_change->>'title', state = v_state,
             parent_external_id = p_change->>'parentExternalId', linear_updated_at = v_stamp,
             review_entries = review_entries + case when v_state = 'in_review' and state <> 'in_review' then 1 else 0 end,
             updated_at = clock_timestamp()
       where id = v_old.id returning * into v_new;
    else
      return jsonb_build_object('queued', true);
    end if;
    if v_old.state = 'in_review' and v_new.state <> 'in_review' then
      update public.open_asks set status = 'withdrawn'
       where project_id = p_project_id and status = 'open' and dedupe_key = 'merge:' || v_old.external_id || ':' || v_old.review_entries;
    end if;
  elsif p_change->>'blockerExternalId' is distinct from p_change->>'blockedExternalId' then
    insert into public.board_item_blockers (project_id, blocked_external_id, blocker_external_id, removed, linear_updated_at)
    values (p_project_id, p_change->>'blockedExternalId', p_change->>'blockerExternalId', v_removed, v_stamp)
    on conflict (project_id, blocked_external_id, blocker_external_id) do update
      set removed = excluded.removed, linear_updated_at = excluded.linear_updated_at
      where excluded.linear_updated_at > board_item_blockers.linear_updated_at
         or (excluded.removed and excluded.linear_updated_at = board_item_blockers.linear_updated_at);
  end if;
  return jsonb_build_object('queued', true);
end;
$$;
revoke execute on function public.coord_board_apply(uuid, text, jsonb) from public;
grant execute on function public.coord_board_apply(uuid, text, jsonb) to service_role;

create function public.coord_board_read(p_project_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'push', (select jsonb_build_object('state', p.state, 'volunteer_id', p.volunteer_id)
               from public.coord_pushes p where p.project_id = p_project_id and p.state <> 'ended'),
    'items', coalesce((select jsonb_agg(jsonb_build_object(
        'item', i.identifier, 'tree', i.tree, 'title', i.title, 'state', i.state,
        'requirement', r.identifier,
        'blocked_by', (select coalesce(jsonb_agg(coalesce(x.identifier, b.blocker_external_id) order by coalesce(x.identifier, b.blocker_external_id)), '[]'::jsonb)
                         from public.board_item_blockers b
                         left join public.board_items x on x.project_id = b.project_id and x.external_id = b.blocker_external_id
                        where b.project_id = i.project_id and b.blocked_external_id = i.external_id and not b.removed
                          and (x.id is null or (x.tree = i.tree and x.state <> 'done')))
      ) order by i.tree desc, i.created_at)
      from public.board_items i
      left join public.coord_dev_requirements(p_project_id) q on q.item_id = i.id
      left join public.board_items r on r.id = q.requirement_id
     where i.project_id = p_project_id), '[]'::jsonb)
  );
$$;
revoke execute on function public.coord_board_read(uuid) from public;
grant execute on function public.coord_board_read(uuid) to service_role;

create function public.coord_turn_context(p_project_id uuid)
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
                    and a.answered_at > clock_timestamp() - interval '1 day')
  );
$$;
revoke execute on function public.coord_turn_context(uuid) from public;
grant execute on function public.coord_turn_context(uuid) to service_role;

create function public.coord_turn_claim(p_project_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_turn uuid;
  v_events jsonb;
begin
  begin
    insert into public.coord_turns (project_id, state, lease_expires_at)
    values (p_project_id, 'running', clock_timestamp() + interval '15 minutes')
    returning id into v_turn;
  exception when unique_violation then
    return jsonb_build_object('turn_id', null, 'events', '[]'::jsonb);
  end;
  with claimed as (
    update public.coord_events
       set status = 'claimed', turn_id = v_turn
     where project_id = p_project_id and status = 'pending' and available_at <= clock_timestamp()
    returning id, source, kind, payload, received_at
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'source', source, 'kind', kind, 'payload', payload) order by received_at), '[]'::jsonb)
    into v_events from claimed;
  return jsonb_build_object('turn_id', v_turn, 'events', v_events);
end;
$$;
revoke execute on function public.coord_turn_claim(uuid) from public;
grant execute on function public.coord_turn_claim(uuid) to service_role;

create function public.coord_requeue(p_turn_id uuid, p_state text)
returns void
language plpgsql
set search_path = ''
as $$
begin
  update public.coord_turns set state = p_state, finished_at = clock_timestamp()
   where id = p_turn_id and state = 'running';
  update public.coord_events
     set attempts = attempts + 1,
         status = case when attempts + 1 >= 3 then 'dead' else 'pending' end,
         turn_id = case when attempts + 1 >= 3 then turn_id end,
         available_at = clock_timestamp() + interval '1 minute' * power(2, attempts + 1)
   where turn_id = p_turn_id and status = 'claimed';
end;
$$;
revoke execute on function public.coord_requeue(uuid, text) from public;

create function public.coord_turn_fail(p_turn_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.coord_requeue(p_turn_id, 'failed');
end;
$$;
revoke execute on function public.coord_turn_fail(uuid) from public;
grant execute on function public.coord_turn_fail(uuid) to service_role;

create function public.coord_report(p_project_id uuid)
returns jsonb
language plpgsql
set search_path = ''
as $$
declare
  v_row record;
  v_line text;
  v_body text;
  v_ids bigint[] := '{}';
  v_batch jsonb := '[]'::jsonb;
  v_all jsonb := '[]'::jsonb;
  v_message uuid;
begin
  for v_row in
    select id, action, line from public.coord_actions
     where project_id = p_project_id and reported_at is null
     order by id
     for update
  loop
    v_line := '- ' || left(v_row.line, 7000);
    if v_body is not null and char_length(v_body) + 1 + char_length(v_line) > 8000 then
      insert into public.coord_messages (project_id, author, body, actions)
      values (p_project_id, 'coordinator', v_body, v_batch) returning id into v_message;
      update public.coord_actions set reported_at = clock_timestamp(), message_id = v_message where id = any (v_ids);
      v_body := null;
      v_ids := '{}';
      v_batch := '[]'::jsonb;
    end if;
    v_body := coalesce(v_body, 'What I did on your boards:') || E'\n' || v_line;
    v_ids := v_ids || v_row.id;
    v_batch := v_batch || jsonb_build_array(v_row.action);
    v_all := v_all || jsonb_build_array(v_row.action);
  end loop;
  if v_body is not null then
    insert into public.coord_messages (project_id, author, body, actions)
    values (p_project_id, 'coordinator', v_body, v_batch) returning id into v_message;
    update public.coord_actions set reported_at = clock_timestamp(), message_id = v_message where id = any (v_ids);
  end if;
  return v_all;
end;
$$;
revoke execute on function public.coord_report(uuid) from public;

create function public.coord_turn_finish(p_turn_id uuid, p_reply text, p_model_requests integer)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_turn public.coord_turns%rowtype;
  v_reported jsonb;
begin
  select * into v_turn from public.coord_turns where id = p_turn_id for update;
  if not found then
    return jsonb_build_object('finished', false, 'more', false);
  end if;
  v_reported := public.coord_report(v_turn.project_id);
  if v_turn.state <> 'running' then
    return jsonb_build_object('finished', false, 'more', false);
  end if;
  if p_reply is not null and p_reply ~ '[^[:space:]]' then
    insert into public.coord_messages (project_id, author, body) values (v_turn.project_id, 'coordinator', left(p_reply, 8000));
  end if;
  update public.coord_events set status = 'done' where turn_id = p_turn_id and status = 'claimed';
  update public.coord_turns
     set state = 'done', finished_at = clock_timestamp(), actions = v_reported,
         model_requests = coalesce(p_model_requests, 0)
   where id = p_turn_id;
  return jsonb_build_object('finished', true, 'more', exists (
    select 1 from public.coord_events
     where project_id = v_turn.project_id and status = 'pending' and available_at <= clock_timestamp()));
end;
$$;
revoke execute on function public.coord_turn_finish(uuid, text, integer) from public;
grant execute on function public.coord_turn_finish(uuid, text, integer) to service_role;

create function public.coord_sweep()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_turn uuid;
  v_ask public.open_asks%rowtype;
  v_url text;
  v_key text;
  v_project uuid;
begin
  for v_turn in select id from public.coord_turns where state = 'running' and lease_expires_at < clock_timestamp() loop
    perform public.coord_requeue(v_turn, 'abandoned');
  end loop;

  for v_ask in select * from public.open_asks where status = 'open' and remind_at <= clock_timestamp() for update loop
    if public.coord_queue(v_ask.project_id, 'clock', 'ask.remind', 'remind:' || v_ask.id || ':' || (v_ask.reminders_sent + 1),
         jsonb_build_object('ask_id', v_ask.id)) then
      perform public.coord_record(v_ask.project_id,
        jsonb_build_object('action', 'reminded', 'kind', v_ask.kind, 'ask', v_ask.id),
        'Still waiting on you: ' || v_ask.question);
    end if;
    update public.open_asks
       set reminders_sent = reminders_sent + 1,
           remind_at = clock_timestamp() + interval '1 day' * power(3, reminders_sent + 1)
     where id = v_ask.id;
  end loop;

  insert into public.coord_events (project_id, source, kind, dedupe_key)
  select p.project_id, 'clock', 'board.read', 'board-read:' || p.project_id || ':' || to_char(clock_timestamp() at time zone 'UTC', 'YYYY-MM-DD"T"HH24')
    from public.coord_pushes p where p.state = 'on'
  on conflict (source, dedupe_key) do nothing;

  select decrypted_secret into v_url from vault.decrypted_secrets where name = 'coordinator_turn_url';
  select decrypted_secret into v_key from vault.decrypted_secrets where name = 'coordinator_service_key';
  if v_url is null or v_key is null then return; end if;
  for v_project in
    select distinct e.project_id from public.coord_events e
     where e.status = 'pending' and e.available_at <= clock_timestamp()
       and not exists (select 1 from public.coord_turns t where t.project_id = e.project_id and t.state = 'running')
  loop
    perform net.http_post(
      url := v_url,
      body := jsonb_build_object('projectId', v_project),
      headers := jsonb_build_object('content-type', 'application/json', 'authorization', 'Bearer ' || v_key, 'apikey', v_key)
    );
  end loop;
end;
$$;
revoke execute on function public.coord_sweep() from public;

select cron.schedule('coordinator-sweep', '* * * * *', 'select public.coord_sweep()');

notify pgrst, 'reload schema';
