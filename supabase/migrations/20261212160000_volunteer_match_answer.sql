alter table public.volunteer_matches
  drop constraint volunteer_matches_state_check,
  add constraint volunteer_matches_state_check check (state in ('invited', 'consented', 'declined')),
  add column answered_at timestamptz,
  add column decline_reason text check (decline_reason in ('no-time', 'skills', 'not-interested', 'other')),
  add column decline_note text check (char_length(decline_note) <= 300 and decline_note ~ '[^[:space:]]'),
  add constraint volunteer_matches_answered_check check ((state = 'invited') = (answered_at is null)),
  add constraint volunteer_matches_declined_reason_check check ((state = 'declined') = (decline_reason is not null)),
  add constraint volunteer_matches_declined_note_check check (decline_note is null or state = 'declined'),
  add constraint volunteer_matches_other_note_check check (decline_reason is distinct from 'other' or decline_note is not null);

create function public.answer_volunteer_match(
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
  v_terms_signed boolean := false;
begin
  if p_answer is null or p_answer not in ('accept', 'decline') then
    raise exception 'answer_volunteer_match refuses answer %: a match is accepted or declined', coalesce(p_answer, '<null>')
      using errcode = '22023', detail = 'invalid-request';
  end if;
  v_state := case p_answer when 'accept' then 'consented' else 'declined' end;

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
    if not exists (
      select 1 from public.acknowledgments
       where account_id = p_account_id and kind = 'volunteer_terms' and text_version = p_terms_version
    ) then
      if p_agreed_terms_version is distinct from p_terms_version then
        raise exception 'answer_volunteer_match refuses %: agree to the volunteer terms version % before accepting', p_match_id, p_terms_version
          using errcode = '55000', detail = 'terms-required';
      end if;
      select github_handle into v_handle from public.volunteer_profiles
       where account_id = p_account_id and github_handle ~ '[^[:space:]]';
      if v_handle is null then
        raise exception 'answer_volunteer_match refuses %: the volunteer has no linked GitHub account', p_account_id
          using errcode = '55000', detail = 'volunteer-not-linked';
      end if;
      insert into public.acknowledgments (account_id, kind, ip, text_version, signer_name)
      values (p_account_id, 'volunteer_terms', p_ip, p_terms_version, v_handle);
      v_terms_signed := true;
    end if;

    if v_assigned is not null and v_assigned <> p_account_id then
      raise exception 'answer_volunteer_match refuses %: the project already has an assigned volunteer', p_match_id
        using errcode = '55000', detail = 'already-assigned';
    end if;

    update public.volunteer_matches set state = 'consented', answered_at = clock_timestamp() where id = p_match_id;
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

notify pgrst, 'reload schema';
