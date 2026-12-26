alter table public.volunteer_matches add column answer_by_set_at timestamptz;
update public.volunteer_matches set answer_by_set_at = created_at;

create function public.note_volunteer_time_zone(p_account_id uuid, p_time_zone text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone text;
begin
  select time_zone into v_zone from public.volunteer_profiles where account_id = p_account_id for update;
  v_zone := coalesce(v_zone, 'UTC');
  perform public.expire_volunteer_matches();
  if public.is_time_zone(p_time_zone) and p_time_zone <> v_zone then
    update public.volunteer_profiles set time_zone = p_time_zone where account_id = p_account_id;
    update public.volunteer_matches set answer_by = (answer_by_date + time '23:59:59') at time zone p_time_zone
     where volunteer_id = p_account_id and state = 'invited';
    v_zone := p_time_zone;
    perform public.expire_volunteer_matches();
  end if;
  return v_zone;
end;
$$;
revoke execute on function public.note_volunteer_time_zone(uuid, text) from public, anon, authenticated, service_role;

create function public.set_answer_by_at_first_read(p_match_id uuid, p_zone text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.volunteer_matches
     set answer_by_date = (created_at at time zone p_zone)::date + 7,
         answer_by = (((created_at at time zone p_zone)::date + 7) + time '23:59:59') at time zone p_zone,
         answer_by_set_at = now()
   where id = p_match_id and state = 'invited' and answer_by_set_at is null;
  perform public.expire_volunteer_matches();
end;
$$;
revoke execute on function public.set_answer_by_at_first_read(uuid, text) from public, anon, authenticated, service_role;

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

drop function public.volunteer_invitation(uuid, uuid);

create function public.volunteer_invitation(p_account_id uuid, p_match_id uuid, p_time_zone text)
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
  return jsonb_set(v_facts, '{match,answer_by_date}', to_jsonb((
    select to_char(m.answer_by_date, 'YYYY-MM-DD') from public.volunteer_matches m where m.id = p_match_id)));
end;
$$;
revoke execute on function public.volunteer_invitation(uuid, uuid, text) from public, anon, authenticated, service_role;
grant execute on function public.volunteer_invitation(uuid, uuid, text) to service_role;

update public.volunteer_profiles set availability_hours_per_week = 40 where availability_hours_per_week > 40;
alter table public.volunteer_profiles drop constraint volunteer_profiles_availability_sane;
alter table public.volunteer_profiles add constraint volunteer_profiles_availability_sane check (availability_hours_per_week between 1 and 40);

create or replace function public.set_volunteer_profile(
  p_account_id uuid,
  p_skills text[],
  p_causes text[],
  p_availability_hours_per_week integer,
  p_bio text
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_type public.account_type;
  v_skills text[];
  v_causes text[];
  v_unknown text;
begin
  perform public.assert_account_active(p_account_id);

  select account_type into v_type from public.accounts where id = p_account_id;
  if v_type is null then
    raise exception 'set_volunteer_profile refuses %: no account has completed signup for this user', p_account_id
      using errcode = '42501', detail = 'no-account';
  end if;
  if v_type <> 'volunteer' then
    raise exception 'set_volunteer_profile refuses account type %: only a volunteer edits a volunteer profile', v_type
      using errcode = '42501', detail = 'not-a-volunteer';
  end if;
  perform 1 from public.volunteer_profiles where account_id = p_account_id for update;
  if not found then
    raise exception 'set_volunteer_profile refuses %: the volunteer has no linked GitHub profile', p_account_id
      using errcode = '55000', detail = 'volunteer-not-linked';
  end if;

  select array_agg(regexp_replace(s, '^[[:space:]]+|[[:space:]]+$', '', 'g') order by n) into v_skills
    from unnest(p_skills) with ordinality as u(s, n);
  if v_skills is null or cardinality(v_skills) > 20
     or exists (select 1 from unnest(v_skills) s where s is null or s = '' or char_length(s) > 40)
     or (select count(distinct lower(s)) from unnest(v_skills) s) <> cardinality(v_skills) then
    raise exception 'set_volunteer_profile refuses the skills: between 1 and 20 distinct entries of at most 40 characters'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  if p_availability_hours_per_week is null or p_availability_hours_per_week not between 1 and 40 then
    raise exception 'set_volunteer_profile refuses the availability: a whole number of hours a week from 1 to 40'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  if p_bio is not null and (p_bio !~ '[^[:space:]]' or char_length(p_bio) > 500) then
    raise exception 'set_volunteer_profile refuses the bio: blank or longer than 500 characters'
      using errcode = '22023', detail = 'invalid-request';
  end if;

  select coalesce(array_agg(distinct c), '{}') into v_causes from unnest(coalesce(p_causes, '{}')) c;
  if exists (select 1 from unnest(v_causes) c where c is null) then
    raise exception 'set_volunteer_profile refuses an empty cause'
      using errcode = '22023', detail = 'unknown-cause';
  end if;
  select c into v_unknown from unnest(v_causes) c
   where not exists (select 1 from public.cause_labels l where l.label = c)
   order by c limit 1;
  if v_unknown is not null then
    raise exception 'set_volunteer_profile refuses the cause %: causes are chosen from the existing labels only', v_unknown
      using errcode = '22023', detail = 'unknown-cause';
  end if;

  update public.volunteer_profiles
     set skills = v_skills,
         availability_hours_per_week = p_availability_hours_per_week,
         bio = p_bio,
         profile_updated_at = clock_timestamp()
   where account_id = p_account_id;

  delete from public.volunteer_profile_causes where account_id = p_account_id;
  insert into public.volunteer_profile_causes (account_id, label)
  select p_account_id, c from unnest(v_causes) c;

  return public.volunteer_profile_answer(p_account_id);
end;
$$;
revoke execute on function public.set_volunteer_profile(uuid, text[], text[], integer, text) from public, anon, authenticated, service_role;
grant execute on function public.set_volunteer_profile(uuid, text[], text[], integer, text) to service_role;

notify pgrst, 'reload schema';
