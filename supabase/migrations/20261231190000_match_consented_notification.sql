drop function public.answer_volunteer_match(uuid, uuid, text, text, text, text, text, inet);

create function public.answer_volunteer_match(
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
  v_filled text;
  v_slot text;
  v_value text;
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
    v_filled := v_notice::text;
    for v_slot, v_value in
      select slot, to_jsonb(value)::text
        from (values
          ('{volunteer}', v_name),
          ('{firstName}', coalesce(substring(v_name from '\S+'), v_name)),
          ('{project}', v_title)
        ) as filled(slot, value)
    loop
      v_filled := replace(v_filled, v_slot, substr(v_value, 2, length(v_value) - 2));
    end loop;
    v_notice := v_filled::jsonb;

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

notify pgrst, 'reload schema';
