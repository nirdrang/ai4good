drop function public.match_volunteer(uuid, uuid, uuid, text);

create function public.match_volunteer(
  p_account_id uuid,
  p_project_id uuid,
  p_volunteer_id uuid,
  p_reason text,
  p_notice jsonb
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
  v_email text;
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

  perform public.expire_volunteer_matches();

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

  if public.project_fuel_available_micros(p_project_id) <= 0 then
    raise exception 'match_volunteer refuses %: the project holds no project credit; move credit to it before the invitation goes out', p_project_id
      using errcode = '55000', detail = 'no-project-credit';
  end if;

  insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
  values (p_project_id, p_volunteer_id, 'invited', p_account_id, btrim(p_reason, E' \t\r\n\f'))
  returning id into v_match_id;

  select email into v_email from auth.users where id = p_volunteer_id;
  if v_email is null or btrim(v_email, E' \t\r\n\f' || chr(160)) = '' then
    raise exception 'match_volunteer refuses %: the volunteer has no email address', p_volunteer_id
      using errcode = '42501', detail = 'refused';
  end if;

  perform public.emit_notification(jsonb_build_object(
    'event', jsonb_build_object(
      'event', 'match.created',
      'actor', p_account_id,
      'payload', p_notice->'payload',
      'recipients', jsonb_build_array(jsonb_build_object(
        'role', 'volunteer',
        'recipientId', p_volunteer_id,
        'address', v_email,
        'channels', p_notice->'channels'
      ))
    ),
    'deliveries', (
      select jsonb_agg(jsonb_build_object(
        'role', 'volunteer',
        'recipientId', p_volunteer_id,
        'address', v_email,
        'channel', channel,
        'emittedBy', 'notifications.emitter',
        'payload', p_notice->'payload',
        'subject', p_notice->'copy'->>'subject',
        'body', p_notice->'copy'->>'body'
      ))
      from jsonb_array_elements_text(p_notice->'channels') as channel
    ),
    'opsItem', null
  ));

  return jsonb_build_object(
    'match_id', v_match_id, 'project_id', p_project_id,
    'volunteer_id', p_volunteer_id, 'state', 'invited', 'changed', true
  );
end;
$$;
revoke execute on function public.match_volunteer(uuid, uuid, uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.match_volunteer(uuid, uuid, uuid, text, jsonb) to service_role;

notify pgrst, 'reload schema';
