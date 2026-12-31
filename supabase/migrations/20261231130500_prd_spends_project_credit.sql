create function public.prd_project_spend(p_project uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(sum(amount), 0)
    from public.prd_ledger_entries
   where project_id = p_project
     and (component in ('provider', 'fee')
        or (component = 'adjustment' and source_key like 'estimate:%'));
$$;

revoke execute on function public.prd_project_spend(uuid)
  from public, anon, authenticated, service_role;

create or replace function public.project_fuel_available_micros(p_project_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select (
    coalesce((
      select sum(e.amount_micros)
        from public.fuel_ledger_entries e
       where e.project_id = p_project_id and e.kind in ('project_allocation', 'reply_spend')
    ), 0)
    - public.prd_micros(public.prd_project_spend(p_project_id))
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
  v_settled := public.prd_project_spend(p_project);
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
  select coalesce(sum(reserved_micros), 0) into v_held from public.discovery_turns
    where project_id = p_project_id and billing = 'fuel' and status = 'open';
  v_held := v_held + (public.prd_funds(p_project_id)->>'pendingMicros')::bigint;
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

drop function public.prd_fund_credit(uuid, numeric, text);
drop table public.prd_fund_credits;

update public.prd_money_config
   set value = 0,
       placeholder = false,
       note = 'No platform fee on AI work in the pilot: the platform subsidises the AI use that runs the project.'
 where key = 'fee-basis-points';
