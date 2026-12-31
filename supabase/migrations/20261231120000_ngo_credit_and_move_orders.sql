create table public.project_credit_orders (
  account_id uuid not null references public.accounts (id),
  order_id uuid not null,
  entry_id uuid references public.fuel_ledger_entries (id),
  created_at timestamptz not null default clock_timestamp(),
  primary key (account_id, order_id)
);

revoke all on table public.project_credit_orders from public, anon, authenticated, service_role;
alter table public.project_credit_orders enable row level security;

create function public.ngo_credit(p_account_id uuid)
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
        cross join lateral (
          select coalesce(sum(t.reserved_micros), 0)::bigint as held_micros from public.discovery_turns t
           where t.project_id = p.id and t.billing = 'fuel' and t.status = 'open'
        ) h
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

create function public.move_project_credit(
  p_account_id uuid, p_order_id uuid, p_project_id uuid, p_amount_micros bigint
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_entry_id uuid;
  v_detail text;
begin
  perform public.assert_account_active(p_account_id);
  insert into public.project_credit_orders (account_id, order_id)
    values (p_account_id, p_order_id)
    on conflict do nothing;
  if found and p_project_id is not null then
    begin
      v_entry_id := (public.allocate_project_credit(p_account_id, p_project_id, p_amount_micros)->>'entry_id')::uuid;
      update public.project_credit_orders set entry_id = v_entry_id
        where account_id = p_account_id and order_id = p_order_id;
    exception when sqlstate '22023' then
      get stacked diagnostics v_detail = pg_exception_detail;
      if v_detail not in ('insufficient-donation-credit', 'insufficient-project-credit', 'project-not-posted') then
        raise;
      end if;
    end;
  end if;
  select entry_id into v_entry_id from public.project_credit_orders
    where account_id = p_account_id and order_id = p_order_id;
  return jsonb_build_object('moved', v_entry_id is not null, 'credit', public.ngo_credit(p_account_id));
end;
$$;
revoke execute on function public.move_project_credit(uuid, uuid, uuid, bigint) from public, anon, authenticated, service_role;
grant execute on function public.move_project_credit(uuid, uuid, uuid, bigint) to service_role;
