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

create or replace function public.match_volunteer(
  p_account_id uuid,
  p_project_id uuid,
  p_volunteer_id uuid,
  p_reason text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_caller_type public.account_type;
  v_assigned uuid;
  v_volunteer public.accounts%rowtype;
  v_latest bigint;
  v_existing public.volunteer_matches%rowtype;
  v_match_id uuid;
begin
  perform public.assert_account_active(p_account_id);

  select account_type into v_caller_type from public.accounts where id = p_account_id;
  if v_caller_type is null then
    raise exception 'match_volunteer refuses %: no account has completed signup for this user', p_account_id
      using errcode = '42501', detail = 'no-account';
  end if;
  if v_caller_type <> 'platform_admin' then
    raise exception 'match_volunteer refuses account type %: only a platform administrator matches a volunteer to a project', v_caller_type
      using errcode = '42501', detail = 'not-a-platform-admin';
  end if;

  if p_reason is null or p_reason !~ '[^[:space:]]' then
    raise exception 'match_volunteer refuses a match with no reason'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  select assigned_volunteer_id into v_assigned
    from public.projects
   where id = p_project_id and deleted_at is null
     for update;
  if not found then
    raise exception 'match_volunteer refuses %: no such project', p_project_id
      using errcode = 'P0002', detail = 'no-such-project';
  end if;
  if v_assigned is not null then
    raise exception 'match_volunteer refuses %: the project already has an assigned volunteer', p_project_id
      using errcode = '55000', detail = 'already-assigned';
  end if;

  select * into v_volunteer from public.accounts where id = p_volunteer_id for share;
  if not found or v_volunteer.account_type <> 'volunteer' then
    raise exception 'match_volunteer refuses %: the account is not a volunteer', p_volunteer_id
      using errcode = '22023', detail = 'not-a-volunteer';
  end if;
  if v_volunteer.lifecycle <> 'active' then
    raise exception 'match_volunteer refuses %: the volunteer account is deactivated', p_volunteer_id
      using errcode = '55000', detail = 'volunteer-deactivated';
  end if;
  if not exists (
    select 1 from public.volunteer_profiles
     where account_id = p_volunteer_id and github_handle ~ '[^[:space:]]'
  ) then
    raise exception 'match_volunteer refuses %: the volunteer has no linked GitHub account', p_volunteer_id
      using errcode = '55000', detail = 'volunteer-not-linked';
  end if;

  select max(revision) into v_latest from public.brief_revisions where project_id = p_project_id;
  if v_latest is null or not exists (
    select 1 from public.discovery_confirmations
     where project_id = p_project_id and revision = v_latest
  ) then
    raise exception 'match_volunteer refuses %: the Discovery brief is not confirmed', p_project_id
      using errcode = '55000', detail = 'not-confirmed';
  end if;

  select * into v_existing from public.volunteer_matches
   where project_id = p_project_id and state = 'invited';
  if found then
    if v_existing.volunteer_id = p_volunteer_id then
      return jsonb_build_object(
        'match_id', v_existing.id, 'project_id', v_existing.project_id,
        'volunteer_id', v_existing.volunteer_id, 'state', v_existing.state, 'changed', false
      );
    end if;
    raise exception 'match_volunteer refuses %: another volunteer already holds the invited match', p_project_id
      using errcode = '55000', detail = 'already-matched';
  end if;

  insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
  values (p_project_id, p_volunteer_id, 'invited', p_account_id, btrim(p_reason, E' \t\r\n\f'))
  returning id into v_match_id;

  insert into public.volunteer_match_events (match_id, kind, reason, actor_id, occurred_at)
  select id, 'invited', reason, matched_by, created_at from public.volunteer_matches where id = v_match_id;

  return jsonb_build_object(
    'match_id', v_match_id, 'project_id', p_project_id,
    'volunteer_id', p_volunteer_id, 'state', 'invited', 'changed', true
  );
end;
$$;
revoke execute on function public.match_volunteer(uuid, uuid, uuid, text) from public;
grant execute on function public.match_volunteer(uuid, uuid, uuid, text) to service_role;

insert into public.volunteer_match_events (match_id, kind, reason, actor_id, occurred_at)
select id, 'invited', reason, matched_by, created_at from public.volunteer_matches where state = 'invited'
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
