create unique index projects_id_org_id_key on public.projects (id, org_id);

create type public.fuel_entry_kind as enum ('platform_credit', 'reply_spend');

create table public.fuel_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id),
  project_id uuid references public.projects (id),
  turn_id uuid unique references public.discovery_turns (id),
  kind public.fuel_entry_kind not null,
  amount_micros bigint not null,
  reason text,
  created_by uuid references public.accounts (id),
  created_at timestamptz not null default clock_timestamp(),
  constraint fuel_ledger_entries_project_of_org foreign key (project_id, org_id) references public.projects (id, org_id),
  constraint fuel_ledger_entries_kind_shape check (
    (kind = 'platform_credit' and amount_micros > 0 and project_id is null and turn_id is null
      and coalesce(reason, '') ~ ('[^[:space:]' || chr(160) || ']') and created_by is not null)
    or (kind = 'reply_spend' and amount_micros < 0 and project_id is not null)
  )
);

create index fuel_ledger_entries_org_id_idx on public.fuel_ledger_entries (org_id);

create function public.fuel_ledger_row_immutable()
returns trigger language plpgsql set search_path = '' as $$
begin
  raise exception 'a fuel ledger row cannot be changed' using errcode = '42501';
end;
$$;
revoke execute on function public.fuel_ledger_row_immutable() from public, anon, authenticated, service_role;

create trigger fuel_ledger_entries_immutable
  before update or delete on public.fuel_ledger_entries
  for each row execute function public.fuel_ledger_row_immutable();

create trigger fuel_ledger_entries_no_truncate
  before truncate on public.fuel_ledger_entries
  for each statement execute function public.fuel_ledger_row_immutable();

revoke all on table public.fuel_ledger_entries from public, anon, authenticated, service_role;
alter table public.fuel_ledger_entries enable row level security;

create or replace function public.project_fuel_available_micros(p_project_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum(e.amount_micros), 0)::bigint
    from public.projects p
    join public.fuel_ledger_entries e on e.org_id = p.org_id
   where p.id = p_project_id
$$;
revoke execute on function public.project_fuel_available_micros(uuid) from public, anon, authenticated, service_role;

create or replace function public.discovery_usage(p_account_id uuid, p_organization_id uuid, p_project_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_vetted boolean := false;
  v_utc_day date;
  v_spent integer := 0;
  v_granted integer;
  v_remaining integer;
  v_fuel bigint;
  v_reserved bigint;
  v_available bigint;
  v_spent_today bigint;
  v_next text;
begin
  perform public.assert_account_active(p_account_id);
  v_utc_day := (clock_timestamp() at time zone 'utc')::date;
  select vetted into v_vetted from public.org_vetting where org_id = p_organization_id;
  if not found then
    v_vetted := false;
  end if;
  select spent, granted into v_spent, v_granted
    from public.discovery_spend
   where org_id = p_organization_id and utc_day = v_utc_day;
  if not found then
    v_spent := 0;
    v_granted := public.discovery_daily_grant(v_vetted);
  else
    v_granted := greatest(v_granted, public.discovery_daily_grant(v_vetted));
  end if;
  v_remaining := v_granted - v_spent;
  v_fuel := public.project_fuel_available_micros(p_project_id);
  select coalesce(sum(reserved_micros), 0) into v_reserved
    from public.discovery_turns
   where org_id = p_organization_id and billing = 'fuel' and status = 'open';
  v_available := v_fuel - v_reserved;
  select coalesce(sum(actual_micros), 0) into v_spent_today
    from public.discovery_turns
   where project_id = p_project_id and billing = 'fuel' and status = 'settled' and (settled_at at time zone 'utc')::date = v_utc_day;
  if v_remaining >= 1 then
    v_next := 'free';
  elsif v_available >= 100000 then
    v_next := 'paid';
  else
    v_next := 'unavailable';
  end if;
  return jsonb_build_object(
    'daily_left', v_remaining,
    'daily_grant', v_granted,
    'available_micros', v_available,
    'reserved_micros', v_reserved,
    'allocation_micros', 0,
    'settled_micros', 0,
    'hold_micros', 100000,
    'spent_today_micros', v_spent_today,
    'next_reply', v_next,
    'next_reset_at', ((v_utc_day + 1)::timestamp at time zone 'utc')
  );
end;
$$;
revoke execute on function public.discovery_usage(uuid, uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.discovery_usage(uuid, uuid, uuid) to service_role;

create function public.grant_platform_credit(
  p_admin_id uuid, p_org_id uuid, p_amount_micros bigint, p_reason text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_entry_id uuid;
  v_balance bigint;
begin
  perform public.assert_account_active(p_admin_id);
  perform 1 from public.accounts where id = p_admin_id and account_type = 'platform_admin';
  if not found then
    raise exception 'only a platform admin grants credit' using errcode = '42501';
  end if;
  if p_amount_micros is null or p_amount_micros <= 0 then
    raise exception 'a credit amount must be more than zero' using errcode = '22023';
  end if;
  if coalesce(p_reason, '') !~ ('[^[:space:]' || chr(160) || ']') then
    raise exception 'a credit needs a reason' using errcode = '22023';
  end if;
  perform 1 from public.organizations where id = p_org_id for share;
  if not found then
    raise exception 'no such organisation' using errcode = '23503', detail = 'no-such-organisation';
  end if;
  insert into public.fuel_ledger_entries (org_id, kind, amount_micros, reason, created_by)
    values (p_org_id, 'platform_credit', p_amount_micros, btrim(p_reason), p_admin_id)
    returning id into v_entry_id;
  select coalesce(sum(amount_micros), 0)::bigint into v_balance
    from public.fuel_ledger_entries where org_id = p_org_id;
  return jsonb_build_object(
    'entry_id', v_entry_id,
    'org_id', p_org_id,
    'amount_micros', p_amount_micros,
    'balance_micros', v_balance
  );
end;
$$;
revoke execute on function public.grant_platform_credit(uuid, uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.grant_platform_credit(uuid, uuid, bigint, text) to service_role;
