create table public.volunteer_terms_versions (
  version text primary key check (version ~ '^[1-9][0-9]*$'),
  ordinal bigint generated always as identity unique,
  published_on date not null,
  points jsonb not null check (jsonb_typeof(points) = 'array' and jsonb_array_length(points) > 0),
  change text check (change ~ '[^[:space:]]'),
  changed_point_ids text[] not null default '{}'
);

revoke all on table public.volunteer_terms_versions from anon, authenticated, service_role;
alter table public.volunteer_terms_versions enable row level security;

insert into public.volunteer_terms_versions (version, published_on, points) values ('1', date '2026-12-18', jsonb_build_array(
  jsonb_build_object('id', 'coordination', 'text', 'ai4good coordinates projects. It promises no result, to you or to the NGO.'),
  jsonb_build_object('id', 'volunteering', 'text', 'This is volunteering, not a job. You are not paid.'),
  jsonb_build_object('id', 'open-source', 'text', 'All your work on ai4good projects is public and open source under the MIT license.'),
  jsonb_build_object('id', 'project-key', 'text', 'Your project AI key is for this project only. Do not share it or use it for anything else.'),
  jsonb_build_object('id', 'sample-data', 'text', 'Use sample data only, never real records. Keep confidential what you learn about the NGO and the people it serves, including the photos and files it uploads.'),
  jsonb_build_object('id', 'deactivation', 'text', 'If you break these terms, ai4good can close your account and remove your completion credit (the record that you finished a project).')
));

create function public.current_volunteer_terms_version()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select version from public.volunteer_terms_versions order by ordinal desc limit 1;
$$;
revoke execute on function public.current_volunteer_terms_version() from public, anon, authenticated, service_role;

alter table public.volunteer_matches
  add column answer_by timestamptz,
  add column signed_terms_version text;
update public.volunteer_matches set answer_by = created_at + interval '7 days';
alter table public.volunteer_matches
  alter column answer_by set not null,
  drop constraint volunteer_matches_state_check,
  add constraint volunteer_matches_state_check check (state in ('invited', 'consented', 'declined', 'expired'));

create function public.set_volunteer_match_answer_by()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.answer_by := new.created_at + interval '7 days';
  return new;
end;
$$;
revoke execute on function public.set_volunteer_match_answer_by() from public, anon, authenticated, service_role;

create trigger volunteer_matches_answer_by
  before insert on public.volunteer_matches
  for each row
  execute function public.set_volunteer_match_answer_by();

create or replace function public.log_volunteer_match_event()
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
      when 'expired' then 'no answer by ' || to_char(new.answer_by at time zone 'UTC', 'YYYY-MM-DD')
    end,
    case new.state when 'invited' then new.matched_by when 'expired' then null else new.volunteer_id end,
    coalesce(new.answered_at, new.created_at)
  )
  on conflict (match_id, kind) do nothing;
  return null;
end;
$$;
revoke execute on function public.log_volunteer_match_event() from public, anon, authenticated, service_role;

create function public.expire_volunteer_matches()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  update public.volunteer_matches
     set state = 'expired', answered_at = answer_by
   where state = 'invited' and answer_by <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;
revoke execute on function public.expire_volunteer_matches() from public, anon, authenticated, service_role;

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

  insert into public.volunteer_matches (project_id, volunteer_id, state, matched_by, reason)
  values (p_project_id, p_volunteer_id, 'invited', p_account_id, btrim(p_reason, E' \t\r\n\f'))
  returning id into v_match_id;

  return jsonb_build_object(
    'match_id', v_match_id, 'project_id', p_project_id,
    'volunteer_id', p_volunteer_id, 'state', 'invited', 'changed', true
  );
end;
$$;
revoke execute on function public.match_volunteer(uuid, uuid, uuid, text) from public;
grant execute on function public.match_volunteer(uuid, uuid, uuid, text) to service_role;

create or replace function public.match_log(p_account_id uuid)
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

  perform public.expire_volunteer_matches();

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

create or replace function public.answer_volunteer_match(
  p_account_id uuid,
  p_match_id uuid,
  p_answer text,
  p_terms_version text,
  p_agreed_terms_version text,
  p_decline_reason text,
  p_decline_note text,
  p_ip inet
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.volunteer_matches%rowtype;
  v_project uuid;
  v_assigned uuid;
  v_state text;
  v_handle text;
  v_note text;
  v_terms text;
  v_terms_signed boolean := false;
begin
  if p_answer is null or p_answer not in ('accept', 'decline') then
    raise exception 'answer_volunteer_match refuses answer %: a match is accepted or declined', coalesce(p_answer, '<null>')
      using errcode = '22023', detail = 'invalid-request';
  end if;
  v_state := case p_answer when 'accept' then 'consented' else 'declined' end;

  perform public.expire_volunteer_matches();

  select project_id into v_project from public.volunteer_matches where id = p_match_id;
  select assigned_volunteer_id into v_assigned from public.projects
   where id = v_project and deleted_at is null
     for update;
  if not found then
    raise exception 'answer_volunteer_match refuses %: no such match', p_match_id
      using errcode = 'P0002', detail = 'no-such-match';
  end if;

  perform 1 from public.accounts where id = p_account_id for update;
  perform public.assert_account_active(p_account_id);

  select * into v_match from public.volunteer_matches where id = p_match_id for update;
  if not found or v_match.volunteer_id is distinct from p_account_id then
    raise exception 'answer_volunteer_match refuses %: no such match', p_match_id
      using errcode = 'P0002', detail = 'no-such-match';
  end if;

  if v_match.state = 'expired' then
    raise exception 'answer_volunteer_match refuses %: the invitation expired on %', p_match_id, v_match.answer_by
      using errcode = '55000', detail = 'expired';
  end if;

  if v_match.state <> 'invited' then
    if v_match.state = v_state then
      return jsonb_build_object(
        'match_id', v_match.id, 'project_id', v_match.project_id,
        'state', v_match.state, 'terms_signed', false, 'changed', false
      );
    end if;
    raise exception 'answer_volunteer_match refuses %: the match was already answered (%)', p_match_id, v_match.state
      using errcode = '55000', detail = 'already-answered';
  end if;

  if p_answer = 'accept' then
    v_terms := public.current_volunteer_terms_version();
    if not exists (
      select 1 from public.acknowledgments
       where account_id = p_account_id and kind = 'volunteer_terms' and text_version = v_terms
    ) then
      if p_agreed_terms_version is distinct from v_terms then
        raise exception 'answer_volunteer_match refuses %: agree to the volunteer terms version % before accepting', p_match_id, v_terms
          using errcode = '55000', detail = 'terms-required';
      end if;
      select github_handle into v_handle from public.volunteer_profiles
       where account_id = p_account_id and github_handle ~ '[^[:space:]]';
      if v_handle is null then
        raise exception 'answer_volunteer_match refuses %: the volunteer has no linked GitHub account', p_account_id
          using errcode = '55000', detail = 'volunteer-not-linked';
      end if;
      insert into public.acknowledgments (account_id, kind, ip, text_version, signer_name)
      values (p_account_id, 'volunteer_terms', p_ip, v_terms, v_handle);
      v_terms_signed := true;
    end if;

    if v_assigned is not null and v_assigned <> p_account_id then
      raise exception 'answer_volunteer_match refuses %: the project already has an assigned volunteer', p_match_id
        using errcode = '55000', detail = 'already-assigned';
    end if;

    update public.volunteer_matches
       set state = 'consented', answered_at = clock_timestamp(),
           signed_terms_version = case when v_terms_signed then v_terms end
     where id = p_match_id;
    update public.projects set assigned_volunteer_id = p_account_id where id = v_match.project_id;
  else
    if p_decline_reason is null or p_decline_reason not in ('no-time', 'skills', 'not-interested', 'other') then
      raise exception 'answer_volunteer_match refuses decline reason %', coalesce(p_decline_reason, '<null>')
        using errcode = '22023', detail = 'invalid-request';
    end if;
    v_note := nullif(btrim(p_decline_note, E' \t\r\n\f'), '');
    if v_note is not null and (char_length(v_note) > 300 or v_note !~ '[^[:space:]]') then
      raise exception 'answer_volunteer_match refuses a decline note that is blank or over 300 characters'
        using errcode = '22023', detail = 'invalid-request';
    end if;
    if p_decline_reason = 'other' and v_note is null then
      raise exception 'answer_volunteer_match refuses a decline for another reason without a note'
        using errcode = '22023', detail = 'invalid-request';
    end if;

    update public.volunteer_matches
       set state = 'declined', answered_at = clock_timestamp(), decline_reason = p_decline_reason, decline_note = v_note
     where id = p_match_id;
  end if;

  return jsonb_build_object(
    'match_id', v_match.id, 'project_id', v_match.project_id,
    'state', v_state, 'terms_signed', v_terms_signed, 'changed', true
  );
end;
$$;
revoke execute on function public.answer_volunteer_match(uuid, uuid, text, text, text, text, text, inet) from public;
grant execute on function public.answer_volunteer_match(uuid, uuid, text, text, text, text, text, inet) to service_role;

create function public.volunteer_invitation(p_account_id uuid, p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_match public.volunteer_matches%rowtype;
  v_project public.projects%rowtype;
  v_org public.organizations%rowtype;
  v_revision bigint;
  v_consented boolean;
begin
  perform public.assert_account_active(p_account_id);
  perform public.expire_volunteer_matches();

  select * into v_match from public.volunteer_matches where id = p_match_id;
  if found then
    select * into v_project from public.projects where id = v_match.project_id and deleted_at is null;
  end if;
  if v_match.id is null or v_match.volunteer_id is distinct from p_account_id or v_project.id is null then
    raise exception 'volunteer_invitation refuses %: no such invitation', p_match_id
      using errcode = 'P0002', detail = 'no-such-match';
  end if;

  select * into v_org from public.organizations where id = v_project.org_id;
  select max(revision) into v_revision from public.discovery_confirmations where project_id = v_project.id;
  v_consented := v_match.state = 'consented';

  return jsonb_build_object(
    'viewer', (
      select jsonb_build_object(
        'name', coalesce(
          (select nullif(btrim(a.signer_name), '') from public.acknowledgments a
            where a.account_id = p_account_id and a.kind = 'platform_tos_and_promise'
            order by a.acknowledged_at desc limit 1),
          nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
          split_part(coalesce(u.email, ''), '@', 1)
        ),
        'email', coalesce(u.email, ''),
        'github', coalesce((select vp.github_handle from public.volunteer_profiles vp where vp.account_id = p_account_id), '')
      )
        from auth.users u where u.id = p_account_id
    ),
    'match', jsonb_build_object(
      'state', v_match.state, 'answer_by', v_match.answer_by,
      'answered_at', v_match.answered_at, 'decline_reason', v_match.decline_reason, 'decline_note', v_match.decline_note,
      'signed_terms_version', v_match.signed_terms_version
    ),
    'project', jsonb_build_object('title', v_project.name),
    'organization', jsonb_build_object('name', v_org.name, 'country', v_org.country,
      'vetted', coalesce((select vetted from public.org_vetting where org_id = v_org.id), false)),
    'brief', (
      select jsonb_build_object('document', b.document, 'confirmed_at', c.confirmed_at)
        from public.brief_revisions b
        join public.discovery_confirmations c on c.project_id = b.project_id and c.revision = b.revision
       where b.project_id = v_project.id and b.revision = v_revision
    ),
    'scope', (
      select jsonb_build_object('contract', s.contract, 'cause_labels', to_jsonb(s.cause_labels))
        from public.discovery_scopes s
       where s.project_id = v_project.id and s.status = 'current'
    ),
    'file_count', (
      select count(*) from public.discovery_files f where f.project_id = v_project.id and f.removed_at is null
    ),
    'terms', (
      select jsonb_agg(jsonb_build_object(
               'version', t.version, 'published_on', t.published_on, 'points', t.points,
               'change', t.change, 'changed_point_ids', to_jsonb(t.changed_point_ids)
             ) order by t.ordinal)
        from public.volunteer_terms_versions t
    ),
    'agreements', coalesce((
      select jsonb_agg(jsonb_build_object('version', a.text_version, 'agreed_at', a.acknowledged_at) order by a.acknowledged_at)
        from public.acknowledgments a
       where a.account_id = p_account_id and a.kind = 'volunteer_terms'
    ), '[]'::jsonb),
    'coordinator', case when v_consented then (
      select jsonb_build_object('name', a.signer_name, 'title', a.signer_title)
        from public.org_memberships m
        join public.acknowledgments a on a.account_id = m.account_id and a.kind = 'platform_tos_and_promise'
       where m.org_id = v_org.id and m.role = 'admin' and a.signer_title is not null
       order by a.acknowledged_at desc
       limit 1
    ) end,
    'files', case when v_consented and v_project.assigned_volunteer_id = p_account_id then coalesce((
      select jsonb_agg(jsonb_build_object('id', f.id, 'name', f.name, 'media_type', f.media_type, 'size_bytes', f.size_bytes)
               order by f.created_at, f.id)
        from public.discovery_files f
       where f.project_id = v_project.id and f.removed_at is null
    ), '[]'::jsonb) end
  );
end;
$$;
revoke execute on function public.volunteer_invitation(uuid, uuid) from public, anon, authenticated, service_role;
grant execute on function public.volunteer_invitation(uuid, uuid) to service_role;

notify pgrst, 'reload schema';
