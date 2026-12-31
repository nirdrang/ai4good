create table public.screen_work (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.prd_records (project_id) on delete cascade,
  kind text not null check (kind in ('first-draft', 'volunteer-chat', 'ngo-chat')),
  request_id text not null check (length(btrim(request_id)) > 0),
  model text not null check (length(btrim(model)) > 0),
  rate_version integer not null check (rate_version >= 1),
  fee_basis_points numeric(20,6) not null check (fee_basis_points >= 0),
  hold_usd numeric(20,6) not null check (hold_usd >= 0),
  created_at timestamptz not null default clock_timestamp(),
  ended_at timestamptz,
  estimated_usd numeric(20,6) check (estimated_usd >= 0),
  constraint screen_work_once unique (project_id, request_id),
  constraint screen_work_end_whole check (num_nonnulls(ended_at, estimated_usd) in (0, 2))
);

create table public.screen_work_requests (
  event_id text primary key check (length(btrim(event_id)) > 0),
  work_id uuid not null references public.screen_work (id) on delete cascade,
  created_at timestamptz not null default clock_timestamp(),
  provider_usd numeric(20,6) check (provider_usd >= 0),
  fee_usd numeric(20,6) check (fee_usd >= 0),
  rate_card text check (rate_card in ('up-to-100k', 'over-100k')),
  input_tokens bigint check (input_tokens >= 0),
  output_tokens bigint check (output_tokens >= 0),
  cache_read_tokens bigint check (cache_read_tokens >= 0),
  cache_write_tokens bigint check (cache_write_tokens >= 0),
  settled_at timestamptz,
  constraint screen_work_requests_settle_whole check (
    num_nonnulls(provider_usd, fee_usd, rate_card, input_tokens, output_tokens,
      cache_read_tokens, cache_write_tokens, settled_at) in (0, 8)
  )
);

create index screen_work_requests_work_idx on public.screen_work_requests (work_id);

revoke all on table public.screen_work from public, anon, authenticated, service_role;
revoke all on table public.screen_work_requests from public, anon, authenticated, service_role;

alter table public.screen_work enable row level security;
alter table public.screen_work_requests enable row level security;

create function public.prd_request_price(
  p_model text,
  p_version integer,
  p_fee_basis_points numeric,
  p_input bigint,
  p_output bigint,
  p_read bigint,
  p_write bigint,
  out rate_card text,
  out provider_usd numeric,
  out fee_usd numeric
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  rate_card := case when p_input + p_read + p_write <= 100000 then 'up-to-100k' else 'over-100k' end;
  provider_usd := round(
    (
      p_input * public.prd_rate(p_model, p_version, rate_card, 'input')
      + p_output * public.prd_rate(p_model, p_version, rate_card, 'output')
      + p_read * public.prd_rate(p_model, p_version, rate_card, 'cache-read')
      + p_write * public.prd_rate(p_model, p_version, rate_card, 'cache-write')
    ) / 1000000,
    6
  );
  fee_usd := round(provider_usd * p_fee_basis_points / 10000, 6);
end;
$$;

revoke execute on function public.prd_request_price(text, integer, numeric, bigint, bigint, bigint, bigint)
  from public, anon, authenticated, service_role;

create or replace function public.prd_settle_event(
  p_event uuid,
  p_input bigint,
  p_output bigint,
  p_read bigint,
  p_write bigint
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_event public.prd_provider_events%rowtype;
  v_res public.prd_reservations%rowtype;
  v_card text;
  v_cost numeric;
  v_fee numeric;
  v_key text;
  v_before numeric;
begin
  select * into v_event from public.prd_provider_events where id = p_event for update;
  select * into v_res from public.prd_reservations where turn_id = v_event.turn_id;
  select rate_card, provider_usd, fee_usd into v_card, v_cost, v_fee
    from public.prd_request_price(
      v_res.model, v_res.rate_version, v_res.fee_basis_points, p_input, p_output, p_read, p_write
    );
  v_key := 'event:' || v_event.event_id;
  v_before := public.prd_turn_spend(v_event.turn_id);
  insert into public.prd_ledger_entries (
    project_id, turn_id, component, source_key, amount, rate_card,
    input_tokens, output_tokens, cache_read_tokens, cache_write_tokens
  ) values (
    v_event.project_id, v_event.turn_id, 'provider', v_key, v_cost, v_card,
    p_input, p_output, p_read, p_write
  );
  insert into public.prd_ledger_entries (project_id, turn_id, component, source_key, amount)
  values (v_event.project_id, v_event.turn_id, 'fee', v_key, v_fee);
  perform public.prd_adjust(v_event.turn_id, v_key, v_before, v_before + v_cost + v_fee);
  update public.prd_provider_events
     set state = 'settled',
         input_tokens = p_input,
         output_tokens = p_output,
         cache_read_tokens = p_read,
         cache_write_tokens = p_write,
         settled_at = clock_timestamp()
   where id = p_event;
end;
$$;

revoke execute on function public.prd_settle_event(uuid, bigint, bigint, bigint, bigint)
  from public, anon, authenticated, service_role;

create function public.screen_work_spend(p_work uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select sum(provider_usd + fee_usd) from public.screen_work_requests where work_id = p_work), 0)
    + coalesce((select estimated_usd from public.screen_work where id = p_work), 0);
$$;

create function public.screen_project_spend(p_project uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(public.screen_work_spend(id)), 0)
    from public.screen_work
   where project_id = p_project;
$$;

create function public.screen_project_held(p_project uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(greatest(hold_usd - public.screen_work_spend(id), 0)), 0)
    from public.screen_work
   where project_id = p_project
     and ended_at is null;
$$;

create function public.project_credit_held_micros(p_project uuid)
returns bigint
language sql
stable
security definer
set search_path = ''
as $$
  select (
    coalesce((
      select sum(reserved_micros)
        from public.discovery_turns
       where project_id = p_project and billing = 'fuel' and status = 'open'
    ), 0)
    + public.prd_micros((
      select sum(greatest(r.amount - public.prd_turn_spend(r.turn_id), 0))
        from public.prd_reservations r
       where r.project_id = p_project and r.released_at is null
    ))
    + public.prd_micros(public.screen_project_held(p_project))
  )::bigint;
$$;

revoke execute on function public.screen_work_spend(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_project_spend(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_project_held(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.project_credit_held_micros(uuid) from public, anon, authenticated, service_role;

create or replace function public.project_fuel_available_micros(p_project_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select (
    coalesce((
      select sum(e.amount_micros)
        from public.fuel_ledger_entries e
       where e.project_id = p_project_id and e.kind in ('project_allocation', 'reply_spend')
    ), 0)
    - public.prd_micros(public.prd_project_spend(p_project_id))
    - public.prd_micros(public.screen_project_spend(p_project_id))
  )::bigint
$$;
revoke execute on function public.project_fuel_available_micros(uuid) from public, anon, authenticated, service_role;

create or replace function public.prd_funds(p_project uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_credited numeric;
  v_settled numeric;
  v_held numeric;
  v_overrun numeric;
  v_hold numeric;
  v_available numeric;
begin
  v_settled := public.prd_project_spend(p_project) + public.screen_project_spend(p_project);
  v_credited := public.project_fuel_available_micros(p_project)::numeric / 1000000 + v_settled;
  select coalesce(sum(amount), 0) into v_overrun
    from public.prd_ledger_entries
   where project_id = p_project
     and component = 'adjustment'
     and source_key not like 'estimate:%';
  select coalesce(sum(greatest(r.amount - public.prd_turn_spend(r.turn_id), 0)), 0) into v_held
    from public.prd_reservations r
   where r.project_id = p_project
     and r.released_at is null;
  v_held := v_held + public.screen_project_held(p_project);
  v_hold := public.prd_money_value('turn-reservation-usd');
  v_available := v_credited - v_settled - v_held;
  return jsonb_build_object(
    'allocationMicros', public.prd_micros(v_credited),
    'settledMicros', public.prd_micros(v_settled),
    'pendingMicros', public.prd_micros(v_held),
    'replyHoldMicros', public.prd_micros(v_hold),
    'availableMicros', public.prd_micros(v_available),
    'overrunMicros', public.prd_micros(v_overrun),
    'band', case
      when v_credited = 0 then 'red'
      when v_settled * 100 < v_credited * 80 then 'green'
      when v_settled * 100 <= v_credited * 95 then 'yellow'
      else 'red'
    end,
    'replyFunded', v_available >= v_hold
  );
end;
$$;

revoke execute on function public.prd_funds(uuid)
  from public, anon, authenticated, service_role;

create or replace function public.allocate_project_credit(
  p_account_id uuid, p_project_id uuid, p_amount_micros bigint
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_org_id uuid;
  v_role public.org_role;
  v_donation bigint;
  v_project_credit bigint;
  v_held bigint;
  v_entry_id uuid;
begin
  perform public.assert_account_active(p_account_id);
  select org_id into v_org_id from public.projects where id = p_project_id;
  if not found then
    raise exception 'no such project' using errcode = '23503', detail = 'no-such-project';
  end if;
  perform 1 from public.organizations where id = v_org_id for update;
  select role into v_role from public.org_memberships
    where org_id = v_org_id and account_id = p_account_id for share;
  if v_role is distinct from 'admin'
    and not exists (select 1 from public.accounts where id = p_account_id and account_type = 'platform_admin') then
    raise exception 'only the organisation admin or a platform admin moves project credit' using errcode = '42501', detail = 'not-an-admin';
  end if;
  if p_amount_micros is null or p_amount_micros = 0 then
    raise exception 'an amount to move must not be zero' using errcode = '22023';
  end if;
  if p_amount_micros > 0 and (
    exists (select 1 from public.projects where id = p_project_id and deleted_at is not null)
    or exists (select 1 from public.need_intakes where project_id = p_project_id and stage = 'draft')
  ) then
    raise exception 'credit moves only into a posted project that is not deleted' using errcode = '22023', detail = 'project-not-posted';
  end if;
  perform 1 from public.prd_records where project_id = p_project_id for update;
  v_donation := public.org_donation_credit_micros(v_org_id);
  v_project_credit := public.project_fuel_available_micros(p_project_id);
  if p_amount_micros > 0 and p_amount_micros > v_donation then
    raise exception 'the donation credit holds less than the amount to move' using errcode = '22023', detail = 'insufficient-donation-credit';
  end if;
  v_held := public.project_credit_held_micros(p_project_id);
  if p_amount_micros < 0 and p_amount_micros < v_held - v_project_credit then
    raise exception 'the project credit holds less than the amount to move back' using errcode = '22023', detail = 'insufficient-project-credit';
  end if;
  insert into public.fuel_ledger_entries (org_id, project_id, kind, amount_micros, created_by)
    values (v_org_id, p_project_id, 'project_allocation', p_amount_micros, p_account_id)
    returning id into v_entry_id;
  update public.prd_records
     set snapshot_sequence = snapshot_sequence + 1
   where project_id = p_project_id;
  return jsonb_build_object(
    'entry_id', v_entry_id,
    'project_id', p_project_id,
    'amount_micros', p_amount_micros,
    'donation_credit_micros', v_donation - p_amount_micros,
    'project_credit_micros', v_project_credit + p_amount_micros
  );
end;
$$;
revoke execute on function public.allocate_project_credit(uuid, uuid, bigint) from public, anon, authenticated, service_role;
grant execute on function public.allocate_project_credit(uuid, uuid, bigint) to service_role;

create or replace function public.ngo_credit(p_account_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'donatedMicros', public.org_donation_credit_micros(mine.org_id),
    'boughtMicros', 0,
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'title', p.name, 'leftMicros', c.left_micros, 'heldMicros', h.held_micros
             ) order by p.created_at, p.id)
        from public.projects p
        cross join lateral (select public.project_fuel_available_micros(p.id) as left_micros) c
        cross join lateral (select public.project_credit_held_micros(p.id) as held_micros) h
       where p.org_id = mine.org_id
         and not exists (select 1 from public.need_intakes n where n.project_id = p.id and n.stage = 'draft')
         and (
           c.left_micros >= 10000
           or (p.deleted_at is null
             and not exists (select 1 from public.discovery_declines d where d.project_id = p.id))
         )
    ), '[]'::jsonb),
    'drafts', coalesce((
      select jsonb_agg(coalesce(nullif(btrim(p.name), ''), 'Untitled draft') order by p.created_at, p.id)
        from public.need_intakes n
        join public.projects p on p.id = n.project_id
       where p.org_id = mine.org_id and n.stage = 'draft' and p.deleted_at is null
    ), '[]'::jsonb)
  )
  from (
    select m.org_id from public.org_memberships m
     where m.account_id = p_account_id and m.role = 'admin'
     order by m.created_at, m.org_id limit 1
  ) mine
$$;
revoke execute on function public.ngo_credit(uuid) from public, anon, authenticated, service_role;
grant execute on function public.ngo_credit(uuid) to service_role;

create function public.screen_work_result(p_work uuid)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'workId', id,
    'kind', kind,
    'state', case when ended_at is null then 'open' else 'ended' end,
    'holdMicros', public.prd_micros(hold_usd),
    'spentMicros', public.prd_micros(public.screen_work_spend(id))
  )
    from public.screen_work
   where id = p_work;
$$;

create function public.screen_work_locked(p_work uuid)
returns public.screen_work
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_work public.screen_work%rowtype;
begin
  perform 1
    from public.prd_records
   where project_id = (select project_id from public.screen_work where id = p_work)
     for update;
  select * into v_work from public.screen_work where id = p_work;
  if not found then
    raise exception 'that screen work does not exist' using errcode = '22023', detail = 'invalid-request';
  end if;
  return v_work;
end;
$$;

revoke execute on function public.screen_work_result(uuid) from public, anon, authenticated, service_role;
revoke execute on function public.screen_work_locked(uuid) from public, anon, authenticated, service_role;

create function public.screen_work_start(p_project uuid, p_kind text, p_request_id text, p_model text)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_request text := btrim(coalesce(p_request_id, ''));
  v_model text := btrim(coalesce(p_model, ''));
  v_closed_revision bigint;
  v_work public.screen_work%rowtype;
  v_version integer;
  v_hold numeric := public.prd_money_value('turn-reservation-usd');
begin
  if p_kind is null or p_kind not in ('first-draft', 'volunteer-chat', 'ngo-chat') then
    raise exception 'screen work names its kind' using errcode = '22023', detail = 'invalid-request';
  end if;
  if v_request = '' or v_model = '' then
    raise exception 'screen work names its request and its model' using errcode = '22023', detail = 'invalid-request';
  end if;
  select closed_revision into v_closed_revision
    from public.prd_records
   where project_id = p_project
     for update;
  if not exists (select 1 from public.projects where id = p_project and deleted_at is null) then
    raise exception 'the project does not exist' using errcode = '22023', detail = 'invalid-request';
  end if;
  if v_closed_revision is null then
    raise exception 'screen work starts after the PRD closes' using errcode = '22023', detail = 'prd-open';
  end if;
  select * into v_work from public.screen_work where project_id = p_project and request_id = v_request;
  if found then
    if v_work.kind <> p_kind or v_work.model <> v_model then
      raise exception 'that request id belongs to other screen work'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    return public.screen_work_result(v_work.id);
  end if;
  select max(version) into v_version
    from public.prd_rate_versions
   where model = v_model
     and effective_from <= clock_timestamp();
  if v_version is null then
    raise exception 'no rate version is in effect for %', v_model
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if public.project_fuel_available_micros(p_project) - public.project_credit_held_micros(p_project)
    < public.prd_micros(v_hold) then
    raise exception 'there is not enough project credit left for screen work'
      using errcode = '22023', detail = 'funds';
  end if;
  insert into public.screen_work (project_id, kind, request_id, model, rate_version, fee_basis_points, hold_usd)
  values (p_project, p_kind, v_request, v_model, v_version, public.prd_money_value('fee-basis-points'), v_hold)
  returning * into v_work;
  return public.screen_work_result(v_work.id);
end;
$$;

create function public.screen_work_call(p_work uuid, p_event_id text)
returns boolean
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_event text := btrim(coalesce(p_event_id, ''));
  v_work public.screen_work%rowtype;
begin
  if v_event = '' then
    raise exception 'a model request names its event' using errcode = '22023', detail = 'invalid-request';
  end if;
  v_work := public.screen_work_locked(p_work);
  if v_work.ended_at is null
    and public.screen_work_spend(p_work) < v_work.hold_usd
    and public.project_fuel_available_micros(v_work.project_id) > 0
    and not exists (select 1 from public.screen_work_requests where work_id = p_work and settled_at is null) then
    insert into public.screen_work_requests (event_id, work_id)
    values (v_event, p_work)
    on conflict (event_id) do nothing;
    if found then
      return true;
    end if;
  end if;
  if exists (select 1 from public.screen_work_requests where event_id = v_event and work_id <> p_work) then
    raise exception 'that event belongs to other screen work' using errcode = '22023', detail = 'invalid-request';
  end if;
  return false;
end;
$$;

create function public.screen_work_settle(p_work uuid, p_event_id text, p_usage jsonb)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_event text := btrim(coalesce(p_event_id, ''));
  v_input bigint := public.prd_usage_count(p_usage, 'input');
  v_output bigint := public.prd_usage_count(p_usage, 'output');
  v_read bigint := public.prd_usage_count(p_usage, 'cacheRead');
  v_write bigint := public.prd_usage_count(p_usage, 'cacheWrite');
  v_work public.screen_work%rowtype;
begin
  v_work := public.screen_work_locked(p_work);
  if not exists (select 1 from public.screen_work_requests where event_id = v_event and work_id = p_work) then
    raise exception 'that event is not a request of this screen work'
      using errcode = '22023', detail = 'invalid-request';
  end if;
  if v_work.ended_at is null then
    update public.screen_work_requests r
       set provider_usd = price.provider_usd,
           fee_usd = price.fee_usd,
           rate_card = price.rate_card,
           input_tokens = v_input,
           output_tokens = v_output,
           cache_read_tokens = v_read,
           cache_write_tokens = v_write,
           settled_at = clock_timestamp()
      from public.prd_request_price(
        v_work.model, v_work.rate_version, v_work.fee_basis_points, v_input, v_output, v_read, v_write
      ) price
     where r.event_id = v_event
       and r.settled_at is null;
  end if;
  return public.screen_work_result(p_work);
end;
$$;

create function public.screen_work_end(p_work uuid)
returns jsonb
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_work public.screen_work%rowtype;
begin
  v_work := public.screen_work_locked(p_work);
  if v_work.ended_at is null then
    update public.screen_work
       set ended_at = clock_timestamp(),
           estimated_usd = case
             when exists (select 1 from public.screen_work_requests where work_id = p_work and settled_at is null)
               then greatest(hold_usd - public.screen_work_spend(p_work), 0)
             else 0
           end
     where id = p_work;
  end if;
  return public.screen_work_result(p_work);
end;
$$;

revoke execute on function public.screen_work_start(uuid, text, text, text) from public, anon, authenticated, service_role;
grant execute on function public.screen_work_start(uuid, text, text, text) to service_role;
revoke execute on function public.screen_work_call(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.screen_work_call(uuid, text) to service_role;
revoke execute on function public.screen_work_settle(uuid, text, jsonb) from public, anon, authenticated, service_role;
grant execute on function public.screen_work_settle(uuid, text, jsonb) to service_role;
revoke execute on function public.screen_work_end(uuid) from public, anon, authenticated, service_role;
grant execute on function public.screen_work_end(uuid) to service_role;

notify pgrst, 'reload schema';
