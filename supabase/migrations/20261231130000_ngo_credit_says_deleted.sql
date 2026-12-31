create or replace function public.ngo_credit(p_account_id uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'donatedMicros', public.org_donation_credit_micros(mine.org_id),
    'boughtMicros', 0,
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
               'id', p.id, 'title', p.name, 'leftMicros', c.left_micros, 'heldMicros', h.held_micros,
               'deleted', p.deleted_at is not null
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
