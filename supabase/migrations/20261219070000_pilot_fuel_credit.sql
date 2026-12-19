create unique index projects_id_org_id_key on public.projects (id, org_id);
create unique index discovery_turns_id_project_id_key on public.discovery_turns (id, project_id);

create type public.fuel_entry_kind as enum ('platform_credit', 'project_allocation', 'reply_spend');

create table public.fuel_ledger_entries (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id),
  project_id uuid references public.projects (id),
  turn_id uuid unique,
  kind public.fuel_entry_kind not null,
  amount_micros bigint not null,
  reason text,
  created_by uuid references public.accounts (id),
  created_at timestamptz not null default clock_timestamp(),
  constraint fuel_ledger_entries_project_of_org foreign key (project_id, org_id) references public.projects (id, org_id),
  constraint fuel_ledger_entries_turn_of_project foreign key (turn_id, project_id) references public.discovery_turns (id, project_id),
  constraint fuel_ledger_entries_kind_shape check (
    (kind = 'platform_credit' and amount_micros > 0 and project_id is null and turn_id is null
      and coalesce(reason, '') ~ ('[^[:space:]' || chr(160) || ']') and created_by is not null)
    or (kind = 'project_allocation' and amount_micros <> 0 and project_id is not null and turn_id is null
      and created_by is not null)
    or (kind = 'reply_spend' and amount_micros < 0 and project_id is not null and turn_id is not null)
  )
);

create index fuel_ledger_entries_org_id_idx on public.fuel_ledger_entries (org_id);
create index fuel_ledger_entries_project_id_idx on public.fuel_ledger_entries (project_id);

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
    from public.fuel_ledger_entries e
   where e.project_id = p_project_id and e.kind in ('project_allocation', 'reply_spend')
$$;
revoke execute on function public.project_fuel_available_micros(uuid) from public, anon, authenticated, service_role;

create function public.org_donation_credit_micros(p_org_id uuid)
returns bigint language sql stable security definer set search_path = '' as $$
  select coalesce(sum(case e.kind when 'platform_credit' then e.amount_micros else -e.amount_micros end), 0)::bigint
    from public.fuel_ledger_entries e
   where e.org_id = p_org_id and e.kind in ('platform_credit', 'project_allocation')
$$;
revoke execute on function public.org_donation_credit_micros(uuid) from public, anon, authenticated, service_role;

create function public.grant_platform_credit(
  p_admin_id uuid, p_org_id uuid, p_amount_micros bigint, p_reason text
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_entry_id uuid;
  v_donation bigint;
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
  v_donation := public.org_donation_credit_micros(p_org_id);
  return jsonb_build_object(
    'entry_id', v_entry_id,
    'org_id', p_org_id,
    'amount_micros', p_amount_micros,
    'donation_credit_micros', v_donation
  );
end;
$$;
revoke execute on function public.grant_platform_credit(uuid, uuid, bigint, text) from public, anon, authenticated;
grant execute on function public.grant_platform_credit(uuid, uuid, bigint, text) to service_role;

create function public.allocate_project_credit(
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
  v_donation := public.org_donation_credit_micros(v_org_id);
  v_project_credit := public.project_fuel_available_micros(p_project_id);
  if p_amount_micros > 0 and p_amount_micros > v_donation then
    raise exception 'the donation credit holds less than the amount to move' using errcode = '22023', detail = 'insufficient-donation-credit';
  end if;
  select coalesce(sum(reserved_micros), 0) into v_held from public.discovery_turns
    where project_id = p_project_id and billing = 'fuel' and status = 'open';
  if p_amount_micros < 0 and p_amount_micros < v_held - v_project_credit then
    raise exception 'the project credit holds less than the amount to move back' using errcode = '22023', detail = 'insufficient-project-credit';
  end if;
  insert into public.fuel_ledger_entries (org_id, project_id, kind, amount_micros, created_by)
    values (v_org_id, p_project_id, 'project_allocation', p_amount_micros, p_account_id)
    returning id into v_entry_id;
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
