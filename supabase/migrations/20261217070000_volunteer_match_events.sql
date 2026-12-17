create table public.volunteer_match_events (
  id uuid primary key default gen_random_uuid(),
  match_id uuid not null references public.volunteer_matches (id) on delete cascade,
  kind text not null check (kind in ('invited', 'consented', 'declined', 'expired', 'released')),
  reason text not null check (reason ~ '[^[:space:]]' and reason = btrim(reason, E' \t\r\n\f')),
  actor_id uuid references public.accounts (id),
  occurred_at timestamptz not null default clock_timestamp(),
  unique (match_id, kind)
);

revoke all on table public.volunteer_match_events from anon, authenticated, service_role;
alter table public.volunteer_match_events enable row level security;

create function public.log_volunteer_match_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.volunteer_match_events (match_id, kind, reason, actor_id, occurred_at)
  values (
    new.id,
    new.state,
    case new.state
      when 'invited' then new.reason
      when 'consented' then 'the volunteer accepted the invitation'
      when 'declined' then new.decline_reason || coalesce(': ' || new.decline_note, '')
    end,
    case new.state when 'invited' then new.matched_by else new.volunteer_id end,
    coalesce(new.answered_at, new.created_at)
  )
  on conflict (match_id, kind) do nothing;
  return null;
end;
$$;
revoke execute on function public.log_volunteer_match_event() from public, anon, authenticated, service_role;

create trigger volunteer_matches_log_event
  after insert or update of state on public.volunteer_matches
  for each row
  execute function public.log_volunteer_match_event();

insert into public.volunteer_match_events (match_id, kind, reason, actor_id, occurred_at)
select id, 'invited', reason, matched_by, created_at from public.volunteer_matches
on conflict (match_id, kind) do nothing;

insert into public.volunteer_match_events (match_id, kind, reason, actor_id, occurred_at)
select id, state,
       case state when 'consented' then 'the volunteer accepted the invitation'
                  else decline_reason || coalesce(': ' || decline_note, '') end,
       volunteer_id, answered_at
  from public.volunteer_matches where state in ('consented', 'declined')
on conflict (match_id, kind) do nothing;

create function public.match_log(p_account_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_account_active(p_account_id);

  if not exists (select 1 from public.accounts where id = p_account_id and account_type = 'platform_admin') then
    raise exception 'match_log refuses %: only a platform administrator reads the match log', p_account_id
      using errcode = '42501', detail = 'not-a-platform-admin';
  end if;

  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'match_id', e.match_id, 'project_id', m.project_id, 'volunteer_id', m.volunteer_id,
      'kind', e.kind, 'reason', e.reason, 'actor_id', e.actor_id, 'occurred_at', e.occurred_at
    ) order by e.occurred_at desc, e.id)
      from public.volunteer_match_events e
      join public.volunteer_matches m on m.id = e.match_id
  ), '[]'::jsonb);
end;
$$;
revoke execute on function public.match_log(uuid) from public, anon, authenticated, service_role;
grant execute on function public.match_log(uuid) to service_role;

notify pgrst, 'reload schema';
