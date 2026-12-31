create or replace function public.answer_volunteer_match(
  p_account_id uuid,
  p_match_id uuid,
  p_answer text,
  p_terms_version text,
  p_agreed_terms_version text,
  p_decline_reason text,
  p_decline_note text,
  p_ip inet,
  p_notice jsonb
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
  v_org uuid;
  v_title text;
  v_admin uuid;
  v_email text;
  v_name text;
  v_notice jsonb;
begin
  if p_answer is null or p_answer not in ('accept', 'decline') then
    raise exception 'answer_volunteer_match refuses answer %: a match is accepted or declined', coalesce(p_answer, '<null>')
      using errcode = '22023', detail = 'invalid-request';
  end if;
  v_state := case p_answer when 'accept' then 'consented' else 'declined' end;

  perform public.expire_volunteer_matches();

  select project_id into v_project from public.volunteer_matches where id = p_match_id;
  select assigned_volunteer_id, org_id, name into v_assigned, v_org, v_title from public.projects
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
    if exists (select 1 from public.discovery_declines d where d.project_id = v_match.project_id) then
      raise exception 'answer_volunteer_match refuses %: the project is not going ahead', p_match_id
        using errcode = '55000', detail = 'project-stopped';
    end if;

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

    select m.account_id, u.email into v_admin, v_email
      from public.org_memberships m join auth.users u on u.id = m.account_id
     where m.org_id = v_org and m.role = 'admin';
    if v_email is null or btrim(v_email, E' \t\r\n\f' || chr(160)) = '' then
      raise exception 'answer_volunteer_match refuses %: the organisation has no admin with an email address', p_match_id
        using errcode = '42501', detail = 'refused';
    end if;

    v_name := public.person_display_name(p_account_id);
    v_notice := p_notice->case when exists (
      select 1 from public.discovery_confirmations c
       where c.project_id = v_match.project_id
         and c.revision = (select max(r.revision) from public.brief_revisions r where r.project_id = v_match.project_id)
    ) then 'briefFinished' else 'briefChanged' end;
    select format(v_notice::text, variadic array_agg(substr(quoted, 2, length(quoted) - 2) order by n))::jsonb
      into v_notice
      from (
        select n, to_jsonb(value)::text as quoted
          from unnest(array[v_name, coalesce(substring(v_name from '\S+'), v_name), v_title]) with ordinality as names(value, n)
      ) as filled;
    v_notice := jsonb_set(v_notice, '{payload}',
      (v_notice->'payload') || jsonb_build_object('organizationId', v_org, 'projectId', v_match.project_id));

    perform public.emit_notification(jsonb_build_object(
      'event', jsonb_build_object(
        'event', 'match.consented',
        'actor', p_account_id,
        'payload', v_notice->'payload',
        'recipients', jsonb_build_array(jsonb_build_object(
          'role', 'ngo',
          'recipientId', v_admin,
          'address', v_email,
          'channels', p_notice->'channels'
        ))
      ),
      'deliveries', (
        select jsonb_agg(jsonb_build_object(
          'role', 'ngo',
          'recipientId', v_admin,
          'address', v_email,
          'channel', channel,
          'emittedBy', 'notifications.emitter',
          'payload', v_notice->'payload',
          'subject', v_notice->'copy'->>'subject',
          'body', v_notice->'copy'->>'body'
        ))
        from jsonb_array_elements_text(p_notice->'channels') as channel
      ),
      'opsItem', null
    ));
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
revoke execute on function public.answer_volunteer_match(uuid, uuid, text, text, text, text, text, inet, jsonb) from public, anon, authenticated;
grant execute on function public.answer_volunteer_match(uuid, uuid, text, text, text, text, text, inet, jsonb) to service_role;

create or replace function public.volunteer_invitation(p_account_id uuid, p_match_id uuid, p_time_zone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_facts jsonb;
begin
  perform public.assert_account_active(p_account_id);
  if exists (select 1 from public.volunteer_matches where id = p_match_id and volunteer_id = p_account_id) then
    perform public.set_answer_by_at_first_read(p_match_id, public.note_volunteer_time_zone(p_account_id, p_time_zone));
  end if;
  v_facts := public.volunteer_invitation_facts(p_account_id, p_match_id);
  v_facts := jsonb_set(v_facts, '{match,answer_by_date}', to_jsonb((
    select to_char(m.answer_by_date, 'YYYY-MM-DD') from public.volunteer_matches m where m.id = p_match_id)));
  return jsonb_set(v_facts, '{project,stopped}', to_jsonb(exists (
    select 1 from public.discovery_declines d join public.volunteer_matches m on m.project_id = d.project_id
     where m.id = p_match_id)));
end;
$$;
revoke execute on function public.volunteer_invitation(uuid, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.volunteer_invitation(uuid, uuid, text) to service_role;

create or replace function public.volunteer_home(p_account_id uuid, p_time_zone text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.volunteer_profiles%rowtype;
  v_zone text;
  v_match public.volunteer_matches%rowtype;
  v_project public.projects%rowtype;
  v_prd public.prd_records%rowtype;
  v_closed_at timestamptz;
  v_invitation jsonb;
  v_assigned jsonb;
  v_notice text;
begin
  perform public.assert_account_active(p_account_id);
  if not exists (select 1 from public.accounts where id = p_account_id and account_type = 'volunteer') then
    return null;
  end if;
  select * into v_profile from public.volunteer_profiles where account_id = p_account_id for update;
  if not found then return null; end if;

  v_zone := public.note_volunteer_time_zone(p_account_id, p_time_zone);

  select m.* into v_match from public.volunteer_matches m
    join public.projects p on p.id = m.project_id and p.deleted_at is null
   where m.volunteer_id = p_account_id and m.state = 'invited'
   order by m.created_at desc limit 1;
  if found then
    perform public.set_answer_by_at_first_read(v_match.id, v_zone);
    select * into v_match from public.volunteer_matches where id = v_match.id and state = 'invited';
  end if;
  if found then
    select jsonb_build_object(
      'projectId', p.id,
      'title', p.name,
      'projectStopped', exists (select 1 from public.discovery_declines d where d.project_id = p.id),
      'ngoName', o.name,
      'cause', coalesce(initcap(left(s.cause_labels[1], 1)) || substr(s.cause_labels[1], 2), ''),
      'summary', coalesce(s.contract->>'summary', ''),
      'skills', coalesce(s.contract->'suggestedStack', '[]'::jsonb),
      'matchedOn', to_char(v_match.created_at at time zone v_zone, 'YYYY-MM-DD'),
      'answerBy', to_char(v_match.answer_by_date, 'YYYY-MM-DD'),
      'matchId', v_match.id,
      'organizationId', o.id
    ) into v_invitation
      from public.projects p
      join public.organizations o on o.id = p.org_id
      left join public.discovery_scopes s on s.project_id = p.id and s.status = 'current'
     where p.id = v_match.project_id and p.deleted_at is null;
  end if;

  select * into v_project from public.projects
   where assigned_volunteer_id = p_account_id and deleted_at is null
   order by created_at desc limit 1;
  if found then
    select * into v_prd from public.prd_records where project_id = v_project.id;
    if v_prd.state = 'closed' then
      select created_at into v_closed_at from public.prd_closes
       where project_id = v_project.id;
    end if;
    select jsonb_build_object(
      'id', v_project.id,
      'title', v_project.name,
      'ngoName', (select name from public.organizations where id = v_project.org_id),
      'repoUrl', v_prd.repo_url,
      'step', case when v_prd.state = 'closed' then 'design' else 'prd' end,
      'prdStarted', exists (
        select 1 from public.prd_messages m where m.project_id = v_project.id and m.actor_kind = 'dev'
      ),
      'questions', jsonb_build_object(
        'answered', (select count(*) from public.prd_questions q
                      where q.project_id = v_project.id and q.audience = 'ngo' and q.status in ('complete', 'used')),
        'unread', (select count(*) from public.prd_questions q
                    where q.project_id = v_project.id and q.audience = 'ngo' and q.status in ('complete', 'used')
                      and exists (
                        select 1 from public.prd_answers a
                         where a.project_id = q.project_id and a.question_id = q.id and a.read_at is null
                           and a.version = (select max(b.version) from public.prd_answers b
                                             where b.project_id = q.project_id and b.question_id = q.id))),
        'waiting', coalesce((
          select jsonb_agg(jsonb_build_object(
                   'text', q.body,
                   'askedOn', to_char(m.created_at at time zone v_zone, 'YYYY-MM-DD')
                 ) order by m.created_at)
            from public.prd_questions q
            join public.prd_messages m on m.id = q.intro_message
           where q.project_id = v_project.id and q.audience = 'ngo' and q.status in ('posted', 'answering')
        ), '[]'::jsonb)
      ),
      'organizationId', v_project.org_id
    ) into v_assigned;
  end if;

  v_notice := case
    when v_closed_at is not null and v_closed_at > now() - interval '24 hours' then 'prd-closed'
    when v_assigned is not null and v_prd.repo_url is null then 'accepted'
    when v_assigned is null and v_invitation is null and exists (
      select 1 from public.volunteer_matches m
       where m.volunteer_id = p_account_id
         and m.id = (select n.id from public.volunteer_matches n where n.volunteer_id = p_account_id
                      order by n.created_at desc limit 1)
         and m.state = 'declined' and m.answered_at > now() - interval '7 days'
    ) then 'declined'
  end;

  return jsonb_build_object(
    'volunteer', (
      select jsonb_build_object(
        'name', coalesce(
          (select nullif(btrim(a.signer_name), '') from public.acknowledgments a
            where a.account_id = p_account_id and a.kind = 'platform_tos_and_promise'
            order by a.acknowledged_at desc limit 1),
          nullif(btrim(u.raw_user_meta_data->>'full_name'), ''),
          split_part(coalesce(u.email, ''), '@', 1)
        ),
        'email', coalesce(u.email, ''),
        'github', jsonb_build_object(
          'login', v_profile.github_handle,
          'url', 'https://github.com/' || v_profile.github_handle
        )
      )
        from auth.users u where u.id = p_account_id
    ),
    'invitation', v_invitation,
    'project', v_assigned,
    'profile', jsonb_build_object(
      'github', jsonb_build_object(
        'publicRepos', v_profile.repository_count,
        'recentActivity', v_profile.contribution_summary,
        'topLanguages', to_jsonb(v_profile.top_languages)
      ),
      'skills', to_jsonb(v_profile.skills),
      'causes', coalesce((
        select jsonb_agg(c.label order by c.label)
          from public.volunteer_profile_causes c where c.account_id = p_account_id
      ), '[]'::jsonb),
      'hours', coalesce(v_profile.availability_hours_per_week, 0),
      'bio', coalesce(v_profile.bio, '')
    ),
    'notice', v_notice
  );
end;
$$;
revoke execute on function public.volunteer_home(uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.volunteer_home(uuid, text) to service_role;

notify pgrst, 'reload schema';
